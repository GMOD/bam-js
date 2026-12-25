import { LocalFile, RemoteFile } from 'generic-filehandle2'

import Chunk from './chunk.ts'
import { VirtualOffset, compareOffsets } from './virtualOffset.ts'

import type { Offset, OffsetCoords } from './virtualOffset.ts'
import type { ChunkSegments } from '@gmod/bgzf-filehandle'
import type { GenericFilehandle } from 'generic-filehandle2'

/** 'BAM\1' read as a little-endian int32 */
export const BAM_MAGIC = 21840194

/**
 * The `block_size` of the record at `offset`, rejecting one too small to hold a
 * record's 32 bytes of fixed fields, as htslib's `bam_read1` does. A negative
 * one would otherwise leave the loops that advance by it standing still,
 * pushing a record per turn until the process runs out of memory.
 */
export function readBlockSize(dataView: DataView, offset: number) {
  const blockSize = dataView.getInt32(offset, true)
  if (blockSize < 32) {
    throw new Error(
      `corrupt BAM record: block_size ${blockSize} at byte ${offset}`,
    )
  }
  return blockSize
}

/**
 * A 53-bit hash of `bytes[start, end)`: cyrb53 (public domain), taken over
 * bytes. The id of a record read with no file positions, which has to be the
 * same for the same record in every query, so it hashes content. It is 53 bits
 * rather than crc32's 32 because ids are deduplicated: at 32 bits a fetch of
 * 150,000 records expects about 2.6 distinct pairs to collide, each silently
 * dropping a read, where 53 bits expect about 1e-6.
 */
export function contentHash53(bytes: Uint8Array, start: number, end: number) {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = start; i < end; i++) {
    const b = bytes[i]!
    h1 = Math.imul(h1 ^ b, 2654435761)
    h2 = Math.imul(h2 ^ b, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

export function resolveFilehandle(
  filehandle?: GenericFilehandle,
  path?: string,
  url?: string,
) {
  return (
    filehandle ??
    (path ? new LocalFile(path) : url ? new RemoteFile(url) : undefined)
  )
}

export interface BamOpts {
  viewAsPairs?: boolean
  pairAcrossChr?: boolean
  maxInsertSize?: number
  signal?: AbortSignal
  /**
   * Called as the BGZF blocks covering the query are fetched, with cumulative
   * downloaded bytes and the total to fetch. Reported at block granularity (one
   * tick per chunk, including instant ticks for cache hits) since chunk byte
   * sizes are known up front from the index. Lets callers render a determinate
   * download progress bar.
   */
  onProgress?: (bytesDownloaded: number, totalBytes?: number) => void
}

export interface BaseOpts {
  signal?: AbortSignal
  /**
   * Called as the index (.bai/.csi) is downloaded, with cumulative downloaded
   * bytes and the total. The index is a whole-file read, so this streams real
   * byte progress. Lets callers show a determinate "downloading index" bar.
   * (total is optional to match generic-filehandle2's streaming callback.)
   */
  onProgress?: (bytesDownloaded: number, totalBytes?: number) => void
}

// Re-exported so the internal import path stays './util.ts'. The
// implementation moved to @gmod/shared-read-cache, which needs it anyway --
// every consumer of that package was carrying an identical copy.
export { throwIfAborted } from '@gmod/shared-read-cache'

// How many of a query's chunks to read at once. Six is the HTTP/1.1 per-host
// connection cap browsers enforce, so going much above it buys nothing on the
// transport that matters and only widens peak memory.
//
// It is also the SMALLEST number of chunks any query reads, because
// `_fetchChunkFeatures` checks its early stop once, after this first batch
// (ADR 0010) — which is what `chunksLikelyRead` below is built on.
export const MAX_CONCURRENT_CHUNK_READS = 6

/**
 * unzipChunkSegments ends `cpositions` and `dpositions` with the end of the
 * block at the chunk's maxv. In a file without the empty BGZF block that marks
 * EOF, the last maxv is the file's size, where no block starts, so add the end
 * of the last block read, taken from the BSIZE field of its header.
 */
export function closePositions(
  read: ChunkSegments,
  chunk: Chunk,
  compressed: Uint8Array,
): ChunkSegments {
  const { segments, cpositions, dpositions } = read
  const last = cpositions.at(-1)
  if (last === undefined || last >= chunk.maxv.blockPosition) {
    return read
  }
  const header = last - chunk.minv.blockPosition
  const blockSize =
    (compressed[header + 16]! | (compressed[header + 17]! << 8)) + 1
  let length = 0
  for (const segment of segments) {
    length += segment.length
  }
  return {
    segments,
    cpositions: Float64Array.from([...cpositions, last + blockSize]),
    dpositions: Float64Array.from([...dpositions, dpositions[0]! + length]),
  }
}

/** Runs at most `max` of the tasks it is given at once, the rest in order. */
export type Limiter = <R>(task: () => Promise<R>) => Promise<R>

export function limitConcurrency(max: number): Limiter {
  let running = 0
  const waiting: (() => void)[] = []
  return async task => {
    if (running < max) {
      running++
    } else {
      // whoever finishes hands over its slot, so `running` does not change
      await new Promise<void>(resolve => {
        waiting.push(resolve)
      })
    }
    try {
      return await task()
    } finally {
      const next = waiting.shift()
      if (next) {
        next()
      } else {
        running--
      }
    }
  }
}

/**
 * The prefix of `chunks` a query is expected to actually read, for callers that
 * want to forecast a query's cost without running it.
 *
 * `blocksForRange` returns every chunk of every bin overlapping the query, at
 * every level of the binning scheme, minus the ones the linear index puts
 * entirely before it. Until `max_off` (ADR 0023) also dropped the ones past it,
 * that was wildly more than a long-read query reads: a coarse bin's chunks run
 * to the end of the bin's span, so a 380bp window on a deep ONT BAM resolved to
 * 90 chunks / 43.5MB, of which `getRecordsForRange` read 6 / 7.8MB before the
 * early stop fired. Since then this changes the forecast in 4 of 320 fixture
 * windows, undershooting in all 4; ADR 0023 says what to check before
 * removing it.
 *
 * Two bounds, and the answer is the larger:
 *
 * - `upperBoundBlockPosition` — the file offset past which a chunk holds no
 *   record the query wants, from the linear index one window beyond the query
 *   end. Chunks come back sorted by `minv`, so the ones under it are a prefix.
 * - `MAX_CONCURRENT_CHUNK_READS` — the first batch is read unconditionally, so
 *   no query ever costs less than that however tight the upper bound is.
 *
 * **This is a forecast, not a bound the reader obeys**, and it is deliberately
 * only used to describe a query rather than to answer one. The upper bound is
 * an approximation: a record starting before the query end can sit at a higher
 * offset than the linear-index entry past it (a long read reaching into the
 * next window pins that entry low), so pruning a fetch this way would drop
 * records. A forecast that is occasionally 20% under warns slightly early;
 * a fetch that is occasionally short returns wrong data.
 *
 * An EMPTY prefix is that pin at its worst — the bound has landed at or before
 * the query's own first chunk, so it orders nothing — and the answer there is
 * every chunk rather than the batch floor. Without it this returns the floor on
 * a file whose features are long against the linear-index interval, which is
 * where the same forecast really does go wrong: ported to tabix-js and measured
 * on the 1000 Genomes SV callset, whose 1.4Mb deletions pin the entry at the
 * data start, it forecast 0.04MB against the 0.22MB the query read. On this
 * corpus the fallback costs one fixture's win (chr22_nanopore, whose 10kb
 * window keeps summing all 22 chunks) and no accuracy anywhere else.
 */
export function chunksLikelyRead(
  chunks: Chunk[],
  upperBoundBlockPosition?: number,
) {
  if (
    upperBoundBlockPosition === undefined ||
    chunks.length <= MAX_CONCURRENT_CHUNK_READS
  ) {
    return chunks
  }
  let n = 0
  while (
    n < chunks.length &&
    chunks[n]!.minv.blockPosition < upperBoundBlockPosition
  ) {
    n++
  }
  return n === 0 || n >= chunks.length
    ? chunks
    : chunks.slice(0, Math.max(n, MAX_CONCURRENT_CHUNK_READS))
}

// Whether `chunk` joins the span minBlock..maxBlock before it: a small gap
// between them, and a bounded combined size.
function isMergeable(minBlock: number, maxBlock: number, chunk: Chunk) {
  return (
    chunk.minv.blockPosition - maxBlock < 65000 &&
    chunk.maxv.blockPosition - minBlock < 5000000
  )
}

/**
 * Merge and order the chunks a query resolved to.
 *
 * Takes ownership of `chunks`: with no `lowest` to pre-filter against it sorts
 * the array IN PLACE rather than copying. Every caller builds a fresh array to
 * hand over, which is what makes that safe — passing something you still hold,
 * or anything reachable from the index's per-refId cache, would reorder it
 * underneath you. (The Chunk objects themselves are never mutated; a merged
 * span produces a new instance.)
 */
export function optimizeChunks(chunks: Chunk[], lowest?: OffsetCoords) {
  const n = chunks.length
  if (n === 0) {
    return chunks
  }

  // Pre-filter chunks below lowest threshold before sorting
  let filtered: Chunk[]
  if (lowest) {
    const lowestBlock = lowest.blockPosition
    const lowestData = lowest.dataPosition
    filtered = []
    for (let i = 0; i < n; i++) {
      const chunk = chunks[i]!
      const maxv = chunk.maxv
      const cmp =
        maxv.blockPosition - lowestBlock || maxv.dataPosition - lowestData
      if (cmp > 0) {
        filtered.push(chunk)
      }
    }
    if (filtered.length === 0) {
      return filtered
    }
  } else {
    filtered = chunks
  }

  filtered.sort((c0, c1) => {
    const dif = c0.minv.blockPosition - c1.minv.blockPosition
    return dif !== 0 ? dif : c0.minv.dataPosition - c1.minv.dataPosition
  })

  // Source chunks are shared with the index's per-refId cache, so we never
  // mutate them — extending a merged span produces a new Chunk instance.
  const mergedChunks: Chunk[] = [filtered[0]!]
  let lastMinBlock = filtered[0]!.minv.blockPosition
  let lastMaxBlock = filtered[0]!.maxv.blockPosition

  for (let i = 1; i < filtered.length; i++) {
    const chunk = filtered[i]!
    const chunkMinBlock = chunk.minv.blockPosition
    const chunkMaxBlock = chunk.maxv.blockPosition
    // Merge if chunks are close enough: small gap between them, and the
    // combined span is bounded so we don't grow a single chunk indefinitely.
    //
    // Both constants were swept before being left alone — see ADR 0011.
    // Dropping merging entirely, on the theory that a caller with a coalescing
    // range cache makes it redundant, is much worse: a bare consumer goes from
    // 6 reads to 95-378 on the same queries AND downloads MORE, because every
    // small chunk pays its own tail padding where a merged one amortizes it.
    // Raising the gap is worse too, partly because it blunts the early stop in
    // _fetchChunkFeatures. Records are identical either way; only the I/O moves.
    if (isMergeable(lastMinBlock, lastMaxBlock, chunk)) {
      const lastChunk = mergedChunks[mergedChunks.length - 1]!
      const cmp =
        chunkMaxBlock - lastMaxBlock ||
        chunk.maxv.dataPosition - lastChunk.maxv.dataPosition
      if (cmp > 0) {
        mergedChunks[mergedChunks.length - 1] = new Chunk(
          lastChunk.minv,
          chunk.maxv,
          lastChunk.bin,
          chunk.endPosition,
        )
        lastMaxBlock = chunkMaxBlock
      }
    } else {
      mergedChunks.push(chunk)
      lastMinBlock = chunkMinBlock
      lastMaxBlock = chunkMaxBlock
    }
  }

  return makeDisjoint(mergedChunks)
}

/**
 * Trim any chunk that starts before its predecessor ends, so the spans a query
 * reads never overlap.
 *
 * Merging alone does not guarantee this. Two chunks from different bins can
 * overlap inside a single BGZF block while the merge above still declines to
 * join them, because the combined span would exceed its 5MB cap — on
 * test/data/out.bam that leaves `3804:0-4977599:16404` next to
 * `4977599:5843-9719917:27612`, whose 10561 shared bytes of block 4977599 get
 * fetched, decompressed and decoded by both. Every record in the overlap is
 * then returned TWICE from getRecordsForRange (5 of out.bam's 6551), which a
 * consumer sees as a duplicated read: rendered twice, counted twice in
 * coverage, and colliding on any id derived from fileOffset.
 *
 * Safe because a BAI chunk's `maxv` is the virtual offset just past its last
 * record — a record boundary — so no record begins inside the trimmed span and
 * the union of the chunks is unchanged. Verified by record counts: the
 * duplicates disappear and the number of DISTINCT records is identical.
 */
function makeDisjoint(chunks: Chunk[]) {
  const out: Chunk[] = [chunks[0]!]
  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i]!
    const prevMax = out[out.length - 1]!.maxv
    const cmp =
      chunk.minv.blockPosition - prevMax.blockPosition ||
      chunk.minv.dataPosition - prevMax.dataPosition
    if (cmp >= 0) {
      out.push(chunk)
      continue
    }
    // starts inside the previous chunk: begin where that one ended, and drop it
    // entirely if that leaves nothing
    const stillHasData =
      chunk.maxv.blockPosition - prevMax.blockPosition ||
      chunk.maxv.dataPosition - prevMax.dataPosition
    if (stillHasData > 0) {
      out.push(new Chunk(prevMax, chunk.maxv, chunk.bin, chunk.endPosition))
    }
  }
  return out
}

/**
 * How far a cell grows, in compressed bytes, before the partition starts the
 * next. Small, because a query reads every cell it touches whole: at 1MB a cold
 * 5kb window on a 30x BAM read 3.4x the bytes it does at this size (ADR 0024).
 */
export const MAX_CELL_BYTES = 125_000

/**
 * Partition everything a reference's bins hold into cells: disjoint spans, in
 * file order, that depend on the index alone. They are what the chunk cache is
 * keyed on, so two queries over the same bytes agree on the key.
 *
 * Every chunk's start and end is a cut, and neighbouring pieces then join up to
 * {@link MAX_CELL_BYTES}. Cutting at both matters because chunks of different
 * bins overlap: trimming one of the pair to the other's end instead makes a
 * query for a small chunk read the multi-megabyte one it overlaps.
 *
 * Both ends of a chunk are record boundaries, so no record straddles a cut.
 * `extraBoundaries` is `clampChunkEnds`'s.
 */
export function partitionCells(
  chunks: Chunk[],
  extraBoundaries: ArrayLike<number> = [],
) {
  const sorted = [...chunks].sort((a, b) => compareOffsets(a.minv, b.minv))
  const cuts = chunks.flatMap(c => [c.minv, c.maxv]).sort(compareOffsets)
  const cells: Chunk[] = []
  let next = 0
  let reach: Offset | undefined
  for (let i = 1; i < cuts.length; i++) {
    const minv = cuts[i - 1]!
    const maxv = cuts[i]!
    if (compareOffsets(minv, maxv) === 0) {
      continue
    }
    while (
      next < sorted.length &&
      compareOffsets(sorted[next]!.minv, minv) <= 0
    ) {
      const end = sorted[next]!.maxv
      if (!reach || compareOffsets(end, reach) > 0) {
        reach = end
      }
      next++
    }
    // between two chunks, where the index says there is nothing to read
    if (!reach || compareOffsets(reach, maxv) < 0) {
      continue
    }
    const last = cells.at(-1)
    if (
      last &&
      compareOffsets(last.maxv, minv) === 0 &&
      maxv.blockPosition - last.minv.blockPosition < MAX_CELL_BYTES
    ) {
      last.maxv = maxv
      last.endPosition = maxv.blockPosition + (1 << 16)
    } else {
      cells.push(new Chunk(minv, maxv, 0))
    }
  }
  const boundaries = Array.from(extraBoundaries)
  for (const cut of cuts) {
    boundaries.push(cut.blockPosition)
  }
  clampChunkEnds(cells, boundaries)
  return cells
}

/**
 * The cells overlapping any of `spans`. Both are disjoint and in file order,
 * and so is the result.
 */
export function selectCells(cells: Chunk[], spans: Chunk[]) {
  const out: Chunk[] = []
  let i = 0
  for (const { minv, maxv } of spans) {
    let hi = cells.length
    while (i < hi) {
      const mid = (i + hi) >>> 1
      if (compareOffsets(cells[mid]!.maxv, minv) > 0) {
        hi = mid
      } else {
        i = mid + 1
      }
    }
    while (i < cells.length && compareOffsets(cells[i]!.minv, maxv) < 0) {
      out.push(cells[i]!)
      i++
    }
  }
  return out
}

/**
 * Join cells into the spans to fetch, under `optimizeChunks`'s limits: one
 * request per span however many cells it holds. `cells` must be disjoint and in
 * file order.
 */
export function coalesceCells(cells: Chunk[]) {
  const spans: Chunk[] = []
  let members: Chunk[] = []
  const flush = () => {
    const first = members[0]
    if (first) {
      const last = members[members.length - 1]!
      const span = new Chunk(first.minv, last.maxv, first.bin, last.endPosition)
      span.cells = members
      spans.push(span)
    }
  }
  for (const cell of cells) {
    const first = members[0]
    if (
      first &&
      isMergeable(
        first.minv.blockPosition,
        members[members.length - 1]!.maxv.blockPosition,
        cell,
      )
    ) {
      members.push(cell)
    } else {
      flush()
      members = [cell]
    }
  }
  flush()
  return spans
}

/** The bin numbers `binIndex` holds, ascending. */
export function sortedBins(binIndex: Record<number, Chunk[]>) {
  return Object.keys(binIndex)
    .map(Number)
    .sort((a, b) => a - b)
}

/** The index of the first entry of `sorted` that is at least `value`. */
export function firstAtLeast(sorted: number[], value: number) {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sorted[mid]! < value) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  return lo
}

// The pseudo-bin's mapped-record count, a little-endian uint64. Read as two
// 32-bit halves rather than via BigInt: exact up to Number.MAX_SAFE_INTEGER,
// which is far past any real record count, and allocates nothing.
export function parsePseudoBin(bytes: Uint8Array, offset: number) {
  const low =
    bytes[offset]! |
    (bytes[offset + 1]! << 8) |
    (bytes[offset + 2]! << 16) |
    (bytes[offset + 3]! << 24)
  const high =
    bytes[offset + 4]! |
    (bytes[offset + 5]! << 8) |
    (bytes[offset + 6]! << 16) |
    (bytes[offset + 7]! << 24)
  return {
    lineCount: (high >>> 0) * 2 ** 32 + (low >>> 0),
  }
}

// Tighten each chunk's endPosition (default: a full max-size BGZF block past
// maxv) down to the next known block boundary. Every chunk min/maxv blockPosition
// and every extraBoundary (e.g. linear-index entries) is a real BGZF block start;
// since blocks don't overlap, the first boundary strictly greater than a chunk's
// maxv.blockPosition is an upper bound on where that final block ends — always at
// least the true block end, so the clamped fetch still contains the whole block.
// Shrinks both the byte estimate and the actual fetch with no extra I/O.
export function clampChunkEnds(
  chunks: Chunk[],
  extraBoundaries: ArrayLike<number> = [],
) {
  if (chunks.length === 0) {
    return
  }
  // A plain array, pre-sized and filled by index. Measured against both
  // alternatives on five real .bai shapes (min of 21, interleaved, sign-stable
  // over 3 runs): building with push instead is 5-8% slower, and a
  // Float64Array is faster to sort but allocates per reference, which costs
  // 1.7x on an assembly with tens of thousands of unplaced scaffolds
  // (cho.bam.bai has 28751 references, each with a handful of boundaries).
  // Filling by index also avoids the intermediate array that mapping the
  // linear index to block positions used to build.
  const boundaries = new Array<number>(
    extraBoundaries.length + chunks.length * 2,
  )
  let n = 0
  for (let i = 0, l = extraBoundaries.length; i < l; i++) {
    boundaries[n++] = extraBoundaries[i]!
  }
  for (const c of chunks) {
    boundaries[n++] = c.minv.blockPosition
    boundaries[n++] = c.maxv.blockPosition
  }
  boundaries.sort((a, b) => a - b)

  for (const c of chunks) {
    const max = c.maxv.blockPosition
    // first boundary strictly greater than max
    let lo = 0
    let hi = boundaries.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (boundaries[mid]! > max) {
        hi = mid
      } else {
        lo = mid + 1
      }
    }
    if (lo < boundaries.length) {
      c.endPosition = Math.min(c.endPosition, boundaries[lo]!)
    }
  }
}

/**
 * How many bytes of `next` finish the record whose first bytes are `carry`, or
 * Infinity while the two together still stop short of its block_size.
 */
export function bytesToFinishRecord(carry: Uint8Array, next: Uint8Array) {
  const sizeBytes = concatUint8Array([
    carry.subarray(0, 4),
    next.subarray(0, Math.max(0, 4 - carry.length)),
  ])
  return sizeBytes.length < 4
    ? Number.POSITIVE_INFINITY
    : 4 +
        readBlockSize(
          new DataView(sizeBytes.buffer, sizeBytes.byteOffset, 4),
          0,
        ) -
        carry.length
}

// SAMv1 §4.2 counts NUL padding in l_text, and htslib reads the text as a C
// string, so the header ends at the first NUL.
function decodeHeaderText(bytes: Uint8Array, lText: number) {
  const text = bytes.subarray(8, 8 + lText)
  const nul = text.indexOf(0)
  return new TextDecoder('utf8').decode(
    nul === -1 ? text : text.subarray(0, nul),
  )
}

// Parse the BAM reference-sequence table (SAMv1.pdf §4.2). Returns undefined
// if `uncba` doesn't yet contain the full table — caller fetches more bytes
// and retries.
export function parseRefSeqs(
  uncba: Uint8Array,
  start: number,
  renameRefSeq: (s: string) => string,
) {
  if (start + 4 > uncba.length) {
    return undefined
  }
  const dataView = new DataView(
    uncba.buffer,
    uncba.byteOffset,
    uncba.byteLength,
  )
  const nRef = dataView.getInt32(start, true)
  // null prototype: ref names come from the file, so a contig named
  // "constructor" must not resolve to Object.prototype's
  const chrToIndex: Record<string, number> = Object.create(null)
  const indexToChr: { refName: string; length: number }[] = []
  const decoder = new TextDecoder('utf8')

  let p = start + 4
  for (let i = 0; i < nRef; i++) {
    if (p + 8 > uncba.length) {
      return undefined
    }
    const lName = dataView.getInt32(p, true)
    if (p + 8 + lName > uncba.length) {
      return undefined
    }
    const refName = renameRefSeq(
      decoder.decode(uncba.subarray(p + 4, p + 4 + lName - 1)),
    )
    const lRef = dataView.getInt32(p + lName + 4, true)
    chrToIndex[refName] = i
    indexToChr.push({ refName, length: lRef })
    p += 8 + lName
  }
  // end is the offset just past the header, i.e. where alignment records start
  return { chrToIndex, indexToChr, end: p }
}

/**
 * The header at the start of a decompressed BAM stream, and `end`, the offset
 * where its records begin. Undefined while `bytes` stops partway through the
 * ref-seq table, so the caller can retry with more of the stream.
 */
export function parseBamHeader(
  bytes: Uint8Array,
  renameRefSeq: (s: string) => string,
) {
  const dataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  )
  if (bytes.length < 8 || dataView.getInt32(0, true) !== BAM_MAGIC) {
    throw new Error('Not a BAM file')
  }
  const lText = dataView.getInt32(4, true)
  const refs = parseRefSeqs(bytes, 8 + lText, renameRefSeq)
  return refs
    ? { ...refs, headerText: decodeHeaderText(bytes, lText) }
    : undefined
}

// SYNC: ~/src/gmod/tabix-js/src/util.ts minVirtualOffset — but NOT the 0:0
// skip below, which is only sound for BAM. A tabix'd file with no header lines
// really does have its first record at 0:0.
/**
 * The smallest of `current` and the `count` packed virtual offsets starting at
 * `offset`, allocating at most one VirtualOffset rather than one per entry.
 *
 * 0:0 is skipped rather than treated as the minimum. No BAM record can live
 * there — the magic and header occupy the start of the file — so it is the
 * "unset" placeholder htslib leaves in linear-index windows ahead of a
 * reference's first read (see test/data/HG00096_illumina_lowcov.bam.bai, whose
 * first three windows are 0). Counting it collapses firstDataLine to 0:0 and
 * makes callers size a header read from nothing.
 *
 * The index first pass exists only to find this minimum, and it visits every
 * linear-index entry in the file to do it. Building a VirtualOffset per entry
 * to compare and discard it is the bulk of that pass.
 */
export function minVirtualOffset(
  bytes: Uint8Array,
  offset: number,
  count: number,
  current: VirtualOffset | undefined,
) {
  let minBlock = current ? current.blockPosition : Infinity
  let minData = current ? current.dataPosition : 0
  let found = false
  for (let i = 0; i < count; i++) {
    const p = offset + i * 8
    const block =
      bytes[p + 7]! * 0x10000000000 +
      bytes[p + 6]! * 0x100000000 +
      bytes[p + 5]! * 0x1000000 +
      bytes[p + 4]! * 0x10000 +
      bytes[p + 3]! * 0x100 +
      bytes[p + 2]!
    const data = (bytes[p + 1]! << 8) | bytes[p]!
    if (
      (block !== 0 || data !== 0) &&
      (block < minBlock || (block === minBlock && data < minData))
    ) {
      minBlock = block
      minData = data
      found = true
    }
  }
  return found ? new VirtualOffset(minBlock, minData) : current
}

// SYNC: ~/src/gmod/tabix-js/src/util.ts parseNameBytes uses indexOf(0) instead of byte scan
export function parseNameBytes(
  namesBytes: Uint8Array,
  renameRefSeq: (arg: string) => string = s => s,
) {
  const decoder = new TextDecoder()
  let currRefId = 0
  let currNameStart = 0
  const refIdToName: string[] = []
  const refNameToId: Record<string, number> = Object.create(null)
  for (let i = 0; i < namesBytes.length; i++) {
    if (!namesBytes[i]) {
      if (currNameStart < i) {
        const refName = renameRefSeq(
          decoder.decode(namesBytes.subarray(currNameStart, i)),
        )
        refIdToName[currRefId] = refName
        refNameToId[refName] = currRefId
      }
      currNameStart = i + 1
      currRefId++
    }
  }
  return { refNameToId, refIdToName }
}

export function concatUint8Array(args: Uint8Array[]) {
  let totalLength = 0
  for (const entry of args) {
    totalLength += entry.length
  }
  const mergedArray = new Uint8Array(totalLength)
  let offset = 0
  for (const entry of args) {
    mergedArray.set(entry, offset)
    offset += entry.length
  }
  return mergedArray
}

interface Positioned {
  ref_id: number
  start: number
  end: number
}

// The end htslib's bam_endpos() reports: a record consuming no reference —
// an unmapped mate placed at its mate's coordinate, or an empty CIGAR — still
// covers one base rather than none, so it can be found by a query on the base
// it sits at.
function endpos(r: Positioned) {
  return r.end > r.start ? r.end : r.start + 1
}

// Append records overlapping [min, max) on `chrId` into `out` (or a fresh
// array if omitted). Records are assumed coordinate-sorted (by ref_id, then
// start), so we stop scanning once we pass `max` within `chrId` or move past
// `chrId` entirely. Returns the populated array.
//
// `end` is exclusive, so overlap is `end > min`, not `end >= min`: a read
// finishing exactly where the query begins shares no base with it. samtools
// agrees — `samtools view f.bam chr:124001-124300` omits a 150M read at
// 1-based POS 123851, which ends at 124000.
export function appendInRange<T extends Positioned>(
  records: T[],
  chrId: number,
  min: number,
  max: number,
  out: T[] = [],
): T[] {
  for (let i = 0, l = records.length; i < l; i++) {
    const r = records[i]!
    if (r.ref_id === chrId) {
      if (r.start >= max) {
        break
      } else if (endpos(r) > min) {
        out.push(r)
      }
    } else if (r.ref_id > chrId) {
      break
    }
  }
  return out
}
