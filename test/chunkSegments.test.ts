// readBamFeatures over segments has to give the records a single buffer gives,
// wherever the seams fall: on a record boundary, inside a record, inside its
// 4-byte size field, and with one record spanning several segments.
import { readFileSync } from 'node:fs'

import { scanBgzfBlocks, unzip, unzipChunkSlice } from '@gmod/bgzf-filehandle'
import { describe, expect, test } from 'vitest'

import Chunk from '../src/chunk.ts'
import { BamFile } from '../src/index.ts'
import { VirtualOffset } from '../src/virtualOffset.ts'

import type BAMFeature from '../src/record.ts'
import type { BgzfBlockInfo, BgzfWorkerPool } from '@gmod/bgzf-filehandle'

const FIXTURES = [
  'test/data/volvox-sorted.bam',
  'test/data/shortreads_300x.bam',
  'test/data/ultra-long-ont_hs37d5_phased.subsel.bam',
]

/** every record in the file, as one chunk starting after the header */
async function wholeFileChunk(file: string) {
  const input = new Uint8Array(readFileSync(file))
  const bytes = await unzip(input)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let headerEnd = 8 + view.getInt32(4, true)
  const nRef = view.getInt32(headerEnd, true)
  headerEnd += 4
  for (let i = 0; i < nRef; i++) {
    headerEnd += 8 + view.getInt32(headerEnd, true)
  }
  const blocks = scanBgzfBlocks(input, 0, input.length)
  let first = 0
  let offset = 0
  while (offset + blocks[first]!.decompressedSize <= headerEnd) {
    offset += blocks[first]!.decompressedSize
    first++
  }
  const last = blocks.at(-1)!
  const chunk = new Chunk(
    new VirtualOffset(blocks[first]!.filePosition, headerEnd - offset),
    new VirtualOffset(last.filePosition, last.decompressedSize),
    0,
  )
  const slice = await unzipChunkSlice(
    input.subarray(chunk.minv.blockPosition),
    chunk,
  )
  return { input, chunk, slice }
}

function split(buffer: Uint8Array, cuts: number[]) {
  const sorted = [...new Set(cuts)]
    .filter(c => c > 0 && c < buffer.length)
    .sort((a, b) => a - b)
  const segments: Uint8Array[] = []
  let at = 0
  for (const cut of [...sorted, buffer.length]) {
    // a copy, as each worker's range is its own buffer
    segments.push(buffer.slice(at, cut))
    at = cut
  }
  return segments
}

function identity(r: BAMFeature) {
  return `${r.fileOffset}|${r.name}|${r.start}`
}

function decoded(r: BAMFeature) {
  return JSON.stringify(r.toJSON())
}

/** in place of comparing whole lists, whose diff takes minutes to print */
function firstDifference(got: string[], want: string[]) {
  const length = Math.max(got.length, want.length)
  for (let i = 0; i < length; i++) {
    if (got[i] !== want[i]) {
      return { record: i, got: got[i], want: want[i] }
    }
  }
  return undefined
}

function recordStarts(buffer: Uint8Array) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const starts: number[] = []
  for (let at = 0; at + 4 < buffer.length; at += 4 + view.getInt32(at, true)) {
    starts.push(at)
  }
  return starts
}

const CUTS: [string, (starts: number[], length: number) => number[]][] = [
  ['at record boundaries', starts => starts.filter((_, i) => i % 3 === 0)],
  ['inside a record', starts => starts.map(s => s + 37)],
  ['inside the size field', starts => starts.map((s, i) => s + 1 + (i % 3))],
  [
    'at every 1000 bytes',
    (_, length) =>
      Array.from(
        { length: Math.floor(length / 1000) },
        (_, i) => (i + 1) * 1000,
      ),
  ],
]

async function readJoined(file: string) {
  const bam = new BamFile({ bamPath: file })
  await bam.getHeader()
  const { chunk, slice } = await wholeFileChunk(file)
  const { buffer, cpositions, dpositions } = slice
  const read = (data: Uint8Array | Uint8Array[]) =>
    bam.readBamFeatures(data, cpositions, dpositions, chunk)
  const joined = read(buffer)
  return {
    buffer,
    read,
    starts: recordStarts(buffer),
    identities: joined.map(identity),
    decodedRecords: joined.map(decoded),
  }
}

describe.each(FIXTURES)(
  'segments give the same records as one buffer: %s',
  file => {
    // read by whichever test runs first: decoding a file's records whole takes
    // seconds, and a test per kind of cut keeps each inside the timeout
    let joined: ReturnType<typeof readJoined> | undefined

    test.each(CUTS)('cut %s', async (_, cutsOf) => {
      joined ??= readJoined(file)
      const { buffer, read, starts, identities, decodedRecords } = await joined
      expect(identities.length).toBeGreaterThan(10)

      const records = read(split(buffer, cutsOf(starts, buffer.length)))
      expect(firstDifference(records.map(identity), identities)).toBeUndefined()
      // every decoded field, so a record cut short or misaligned shows
      expect(
        firstDifference(records.map(decoded), decodedRecords),
      ).toBeUndefined()
    })
  },
)

test('a query through a pool that returns many segments matches one without', async () => {
  // every block in a buffer of its own, so unzipChunkSegments hands back a
  // segment per block and nearly every record boundary is near a seam
  let pooledCalls = 0
  const pool: BgzfWorkerPool = {
    async decompressBlocks(input: Uint8Array, blocks: BgzfBlockInfo[]) {
      pooledCalls++
      return {
        blocks: await Promise.all(
          blocks.map(b =>
            unzip(
              input.subarray(b.inputOffset, b.inputOffset + b.compressedSize),
            ),
          ),
        ),
      }
    },
    destroy: () => undefined,
  }
  const file = 'test/data/shortreads_300x.bam'
  const plain = new BamFile({ bamPath: file })
  const pooled = new BamFile({ bamPath: file, bgzfWorkerPool: pool })
  const [a, b] = await Promise.all([
    plain.getRecordsForRange('1', 197_700_000, 197_800_000),
    pooled.getRecordsForRange('1', 197_700_000, 197_800_000),
  ])
  expect(a.length).toBe(53_596)
  expect(pooledCalls).toBeGreaterThan(0)
  expect(b.map(identity)).toStrictEqual(a.map(identity))
})
