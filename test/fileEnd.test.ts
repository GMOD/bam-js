import { readFileSync } from 'node:fs'

import { BlobFile } from 'generic-filehandle2'
import { expect, test } from 'vitest'

import { BamFile } from '../src/index.ts'

const EOF_BLOCK_LENGTH = 28

async function fileOffsets(bam: Uint8Array<ArrayBuffer>, baiPath: string) {
  const file = new BamFile({
    bamFilehandle: new BlobFile(new Blob([bam])),
    baiPath,
  })
  await file.getHeader()
  const offsets: number[] = []
  for (const { refName, length } of file.indexToChr!) {
    for (const r of await file.getRecordsForRange(refName, 0, length)) {
      offsets.push(r.fileOffset)
    }
  }
  return offsets
}

// The last chunk of each index ends at the EOF block, so with the block gone it
// ends at the file's size
test.each(['paired.bam', 'ecoli_nanopore.bam', 'exact_duplicate.bam'])(
  '%s has the same fileOffsets without its EOF block',
  async name => {
    const path = `test/data/${name}`
    const bam = new Uint8Array(readFileSync(path))
    const expected = await fileOffsets(bam, `${path}.bai`)
    expect(new Set(expected).size).toBe(expected.length)
    expect(
      await fileOffsets(bam.subarray(0, -EOF_BLOCK_LENGTH), `${path}.bai`),
    ).toEqual(expected)
  },
)
