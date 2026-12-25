import { unzip, unzipChunkSegments } from '@gmod/bgzf-filehandle'
import { SharedReadCache } from '@gmod/shared-read-cache'

import BAI from './bai.ts'
import Constants from './constants.ts'
import CSI from './csi.ts'
import NullFilehandle from './nullFilehandle.ts'
import BAMFeature from './record.ts'
import { packReference, referenceCovers } from './reference.ts'
import { parseHeaderText } from './sam.ts'
import {
  MAX_CONCURRENT_CHUNK_READS,
  appendInRange,
  bytesToFinishRecord,
  closePositions,
  coalesceCells,
  concatUint8Array,
  contentHash53,
  limitConcurrency,
  parseBamHeader,
  readBlockSize,
  resolveFilehandle,
  throwIfAborted,
} from './util.ts'

import { compareOffsets } from './virtualOffset.ts'

import type Chunk from './chunk.ts'
import type { PackedReference } from './reference.ts'
import type { BamOpts, BaseOpts, Limiter } from './util.ts'
import type { OffsetCoords } from './virtualOffset.ts'
import type { BgzfWorkerPool } from '@gmod/bgzf-filehandle'
import type { Budget } from '@gmod/shared-read-cache'
import type { GenericFilehandle } from 'generic-filehandle2'

export interface BamRecordLike {
  ref_id: number
  start: number
  end: number
  name: string
  fileOffset: number
  next_pos: number
  next_refid: number
  flags: number
  tags: Record<string, unknown>
  /**
   * Optional, and read only to decide whether a read needs reference bases at
   * all — a read with an MD tag carries its own. A `recordClass` without it is
   * treated as having no MD, i.e. as always wanting the reference.
   */
  NUMERIC_MD?: Uint8Array | undefined
  /**
   * Optional; see {@link BamRecord.setReference}. A `recordClass` that does not
   * implement it simply never gets a reference bound, whatever
   * `fetchReferenceSequence` returns.
   */
  setReference?: (ref: PackedReference) => void
}

/**
 * Supplies reference bases for a region, so reads with no MD tag can still
 * report their substitutions. See {@link BamFile}'s option of the same name.
 *
 * `refName` is the name the query used, unchanged — `renameRefSeqs` maps the
 * FILE's names into the caller's namespace, and this callback is on the
 * caller's side of that. `start`/`end` are 0-based half-open.
 *
 * **The bases returned must begin at `start`.** Returning fewer than asked for
 * is fine and is taken as `[start, start + seq.length)` — the end of a contig,
 * or a source declining to hand over a huge span — and reads the shorter region
 * does not cover are then left unresolved. Returning bases from somewhere else,
 * e.g. clipping the LEFT of the requested range, cannot be detected and
 * resolves every read against the wrong position.
 *
 * Return `undefined` when the source cannot resolve `refName`, such as a name
 * its FASTA lacks: the reads are then left without reference bases.
 */
export type ReferenceSequenceFetcher = (
  refName: string,
  start: number,
  end: number,
  opts?: BaseOpts,
) => Promise<string | undefined>

export type BamRecordClass<T extends BamRecordLike = BAMFeature> = new (
  byteArray: Uint8Array,
  start: number,
  end: number,
  fileOffset: number,
  dataView: DataView,
) => T

const blockLen = 1 << 16

// Ceiling on GROWING the header read. A million contigs is roughly 10MB of
// compressed @SQ lines and ref-seq table, so a read that has doubled past this
// is chasing a corrupt header claiming a huge n_ref rather than a real one, and
// growing further just downloads the file. It does not cap the FIRST read: that
// length comes from the index's firstDataLine, which is a real offset rather
// than a guess, so a header that genuinely runs past this still gets its one
// exact read. See getHeaderPre.
const maxHeaderReadLen = 32 * 1024 * 1024

const ENDS = Constants.BAM_FREAD1 | Constants.BAM_FREAD2
const NOT_PRIMARY = Constants.BAM_FSECONDARY | Constants.BAM_FSUPPLEMENTARY

// Which end of a pair an alignment is and where it starts, as one number
function endAt(end: number, start: number) {
  return start * 256 + end
}

function addToSet(sets: Map<string, Set<number>>, name: string, value: number) {
  const set = sets.get(name)
  if (set) {
    set.add(value)
  } else {
    sets.set(name, new Set([value]))
  }
}

interface ChunkEntry<T> {
  // decompressed size of the chunk these features are views into
  bytes: number
  features: T[]
}

/**
 * Whether a chunk's first record already lies past `chrId:..-max`, which means
 * every later chunk does too and none of them need to be read.
 *
 * Sound because of two orderings that already hold. `optimizeChunks` returns
 * chunks sorted by `minv.blockPosition`, and a coordinate-sorted BAM stores
 * records in (ref_id, start) order — so chunk i's first record is at or before
 * chunk i+1's, and a chunk whose first record is past the query has only
 * past-the-query records behind it.
 *
 * That coordinate-sorted assumption is not new: `appendInRange` already breaks
 * out of a chunk on exactly it. This applies the same rule one level up, so a
 * BAM that violates it was already returning short results before this existed.
 *
 * `first.ref_id > chrId` matters as much as the position: `optimizeChunks`
 * merges spans up to 5MB, which can carry a chunk across a reference boundary.
 *
 * An empty chunk says nothing about position, so it never stops the walk.
 */
function isPastQuery(
  cells: { ref_id: number; start: number }[][] | undefined,
  chrId: number,
  max: number,
) {
  const first = cells?.find(features => features.length > 0)?.[0]
  return (
    !!first &&
    (first.ref_id > chrId || (first.ref_id === chrId && first.start >= max))
  )
}

/**
 * Where a virtual offset falls in a span's joined decompressed bytes. The first
 * block is trimmed to the span's start, so its `dpositions` entry is that start
 * rather than 0.
 */
function joinedOffset(
  { blockPosition, dataPosition }: OffsetCoords,
  span: Chunk,
  cpositions: ArrayLike<number>,
  dpositions: ArrayLike<number>,
) {
  const minData = span.minv.dataPosition
  if (blockPosition <= span.minv.blockPosition) {
    return dataPosition - minData
  }
  let lo = 1
  let hi = cpositions.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (cpositions[mid]! >= blockPosition) {
      hi = mid
    } else {
      lo = mid + 1
    }
  }
  return lo < cpositions.length
    ? dpositions[lo]! + dataPosition - minData
    : Number.POSITIVE_INFINITY
}

function chunkCacheKey(chunk: Chunk) {
  const { minv, maxv } = chunk
  return `${minv.blockPosition}:${minv.dataPosition}-${maxv.blockPosition}:${maxv.dataPosition}`
}

// Every record in an entry is a view into its chunk's decompressed buffer, so
// caching one entry pins that whole buffer. A count-based LRU therefore gives no
// bound on memory at all, which is why this budgets by decompressed bytes.
//
// Sized to hold SEVERAL of the largest query a consumer will issue, not one. A
// budget below a single query's working set does not merely cache less — it
// evicts each chunk before the next pan can reuse it, so the hit rate is zero
// and the re-decompress is paid every time (ADR 0014).
//
// What sets that scale is the caller's own byte gate, not how deep data can get.
// jbrowse compares `estimatedBytesForRegions` — COMPRESSED bytes, from the index
// — against its `fetchSizeLimit` and refuses to query above it. Default 5MB
// compressed; its own SV demo raises that to 30MB for PacBio HiFi. At the 2.1-7.3x
// BGZF ratios measured across the jb2bench corpus, that is 10-37MB decompressed
// per query at the stock gate and 63-219MB at the raised one, so six pan windows
// want ~219MB and ~378MB respectively.
//
// 1GB clears both with room for the deepest data measured — a six-window pan on
// 1000x long-read peaks at 569MB — and is affordable only because of
// DEFAULT_CACHE_IDLE_TIMEOUT_MS below. It is a ceiling under active panning, not
// a resting level, and it costs a consumer on ordinary data nothing either way:
// 20x short-read holds 7MB here whatever this is set to.
export const DEFAULT_MAX_CACHE_BYTES = 1024 * 1024 * 1024

// Drop a chunk nothing has looked at for three minutes.
//
// This is what makes the ceiling above affordable rather than alarming. jbrowse
// memoizes one BamFile per adapter for the life of the track and passes no
// budget, so without this a tab parked on a deep region holds its whole last
// view until the track is closed, times every track open. The budget alone
// cannot lower that: it is enforced when a read settles, so an idle cache stays
// wherever it got to.
//
// Three minutes rather than seconds because the point is to catch a user who has
// gone away, not one who is reading the screen in front of them. A pan back to a
// region a minute later should still hit (ADR 0015).
export const DEFAULT_CACHE_IDLE_TIMEOUT_MS = 3 * 60 * 1000

export default class BamFile<T extends BamRecordLike = BAMFeature> {
  public renameRefSeq: (a: string) => string
  public bam: GenericFilehandle
  public header?: string
  public chrToIndex?: Record<string, number>
  public indexToChr?: { refName: string; length: number }[]
  public index?: BAI | CSI
  public htsget = false

  /**
   * The parsed header, as a shared read — see {@link getHeader}. One entry,
   * never evicted, which is what a memo is.
   */
  private headerCache = new SharedReadCache<
    string,
    ReturnType<typeof parseHeaderText>
  >({})

  // Parsed features by chunk, bounded by decompressed bytes. Also the
  // in-flight map: concurrent queries for the same chunk share one read rather
  // than racing to decompress it twice.
  public chunkFeatureCache: SharedReadCache<Chunk, ChunkEntry<T>>

  private RecordClass: BamRecordClass<T>

  /** see the constructor option of the same name */
  private bgzfWorkerPool?:
    BgzfWorkerPool | Promise<BgzfWorkerPool | undefined> | undefined

  /** see the constructor option of the same name */
  public fetchReferenceSequence?: ReferenceSequenceFetcher

  constructor({
    bamFilehandle,
    bamPath,
    bamUrl,
    baiPath,
    baiFilehandle,
    baiUrl,
    csiPath,
    csiFilehandle,
    csiUrl,
    htsget,
    renameRefSeqs = n => n,
    recordClass,
    maxCacheBytes = DEFAULT_MAX_CACHE_BYTES,
    cacheIdleTimeoutMs = DEFAULT_CACHE_IDLE_TIMEOUT_MS,
    cacheBudget,
    bgzfWorkerPool,
    fetchReferenceSequence,
  }: {
    bamFilehandle?: GenericFilehandle
    bamPath?: string
    bamUrl?: string
    baiPath?: string
    baiFilehandle?: GenericFilehandle
    baiUrl?: string
    csiPath?: string
    csiFilehandle?: GenericFilehandle
    csiUrl?: string
    renameRefSeqs?: (a: string) => string
    htsget?: boolean
    recordClass?: BamRecordClass<T>
    /**
     * Budget for the parsed-chunk cache, in decompressed bytes. Defaults to
     * {@link DEFAULT_MAX_CACHE_BYTES}.
     *
     * A **retention** bound, not a bound on peak memory, and the difference is
     * not small on deep data. Four things sit outside it. A read still in
     * flight is never evicted, and up to `MAX_CONCURRENT_CHUNK_READS` of those
     * run at once; the last settled entry is kept whatever the budget; and a
     * query holds every chunk it parsed until it returns, whether or not the
     * cache still does. On 1000x long-read data a single chunk decompresses to
     * 180MB and six in flight is 476MB, neither of which this number can bound.
     *
     * The fourth is that an entry is weighed ONCE, when its read settles, and
     * records grow after that: `end`, `tags` and `NUMERIC_CIGAR` each memoize onto the
     * record the first time they are read, which is what a renderer does to
     * every visible read. Measured on `chr22_nanopore_subset.bam`, a chunk
     * weighed at 20.4MB retained a further 7.8MB — +38% — once its 383 records
     * had been consumed. So a budget of N bytes can hold appreciably more than
     * N; the number is a bound on decompressed bytes, not on the heap.
     *
     * Set it too low and the cache does not degrade gracefully — it inverts. A
     * budget under one query's working set evicts each chunk before the next pan
     * reuses it, so the hit rate is zero, the full re-decompress is paid on every
     * pan, and the memory is retained anyway. Size it to hold several queries or
     * pass `Infinity` and bound memory some other way; do not pick a number
     * between the two (ADR 0014).
     */
    maxCacheBytes?: number
    /**
     * Drop a cached chunk once nothing has asked for it for this many
     * milliseconds. Defaults to {@link DEFAULT_CACHE_IDLE_TIMEOUT_MS}; pass
     * `0` to keep chunks until `maxCacheBytes` evicts them.
     *
     * This is the only thing that lowers the cache while a consumer sits still,
     * and the reason `maxCacheBytes` can afford to be generous — it makes the
     * budget a peak under panning rather than a resting level. The clock runs
     * from the last read of a chunk, or from its parse landing if nothing has
     * read it since, so panning back and forth over the same region never
     * expires it and a slow chunk still gets the full timeout to be reused in
     * (ADR 0015).
     */
    cacheIdleTimeoutMs?: number
    /**
     * A budget shared with other `BamFile`s — and with any other
     * `@gmod/shared-read-cache` consumer — so that the ceiling applies to
     * their sum rather than to each of them.
     *
     * {@link maxCacheBytes} is per file, which is not a bound on a consumer
     * that opens one file per track. Three moderately deep alignments tracks
     * browsing eight windows measured 1109MB retained with no cache anywhere
     * near its own 1GB ceiling, so the ceiling was not doing anything at all;
     * the sum is what a tab runs out of memory on.
     *
     * Pass one budget per worker and hand it to every file. Dividing
     * `maxCacheBytes` by the track count instead reintroduces the cliff it
     * exists to avoid — at 128MB a track re-reads every chunk on every pan —
     * whereas a shared budget lets tracks nobody is looking at yield their
     * space to the one being panned.
     */
    cacheBudget?: Budget
    /**
     * A `@gmod/bgzf-filehandle` worker pool to inflate this file's chunks on,
     * instead of inflating them on the calling thread.
     *
     * Inflating the BGZF blocks is 70-90% of the wall clock of a query that
     * finds nothing cached (ADR 0003), and BGZF blocks are independently
     * inflatable, so this is the one remaining lever of that size. Measured
     * 2.7-4.1x on the pool's own fixtures.
     *
     * Accepts the promise `getSharedWorkerPool()` returns as well as a pool,
     * so a caller whose own construction is synchronous can hand the pending
     * pool straight over — it is awaited at the point of use, by which time it
     * has long since resolved. `undefined` (which is what that helper gives
     * back under node, or anywhere Workers cannot be created) keeps the
     * in-process path, so this is safe to pass unconditionally.
     *
     * **Holding a pool for the life of this object is fine, and deliberately
     * so.** It is stored here and awaited once per chunk read, which used to
     * mean four workers and their grow-only wasm heaps stayed up from the first
     * query until the page went away. As of `@gmod/bgzf-filehandle` 6.6.0 a
     * pool reaps its own workers after 3 minutes idle and spawns a fresh set on
     * the next call, and that is invisible from here — the pool object stays
     * valid throughout.
     *
     * Which is also why a caller must NOT try to reclaim it by calling
     * `destroySharedWorkerPool()` on an idle timer of its own: a destroyed pool
     * throws out of `decompressBlocks`, so every open `BamFile` still holding
     * one would fail its next read rather than fall back to inflating in
     * process. Reclaiming is the pool's job, not the consumer's.
     */
    bgzfWorkerPool?:
      BgzfWorkerPool | Promise<BgzfWorkerPool | undefined> | undefined
    /**
     * Reference bases for a region, as `(refName, start, end, opts) =>
     * Promise<string>`. Only reads that carry no `MD` tag need it, and it is
     * only what {@link BamRecord.forEachMismatch} uses — nothing else in a
     * query touches the reference.
     *
     * Without it, a read lacking MD still reports its indels and clips but no
     * substitutions at all: neither the CIGAR nor SEQ says where they are.
     * That is most aligners' output — minimap2 and bwa both leave MD off unless
     * asked — so this is the difference between mismatches rendering and not.
     *
     * `getRecordsForRange` calls it at most ONCE per query, for the span of the
     * reads that need it, and binds the result to each of them (see
     * {@link BamRecord.setReference}). A query whose reads all carry MD does
     * not call it at all.
     *
     * **The span asked for is the reads' union, not the query's**: the query's
     * range plus however far its edge reads overhang it. Usually that is a few
     * hundred bases more for Illumina and a couple of Mb for ultra-long ONT,
     * but a BAM holding whole chromosomes as reads can make it a chromosome.
     * Nothing here clamps that for you, because only you know what your
     * sequence source can afford — clamp inside the callback and return the
     * shorter region; reads it does not cover are then simply left unresolved,
     * and {@link BamRecord.forEachMismatch}'s `opts.ref` is the windowed way to
     * handle one of those reads.
     */
    fetchReferenceSequence?: ReferenceSequenceFetcher
  }) {
    this.renameRefSeq = renameRefSeqs
    this.bgzfWorkerPool = bgzfWorkerPool
    this.fetchReferenceSequence = fetchReferenceSequence
    this.RecordClass = (recordClass ?? BAMFeature) as BamRecordClass<T>
    this.chunkFeatureCache = new SharedReadCache<Chunk, ChunkEntry<T>>({
      maxSize: maxCacheBytes,
      idleTimeoutMs: cacheIdleTimeoutMs,
      budget: cacheBudget,
      // decompressed bytes, not entry count: parsed records are views into
      // their chunk's decompressed buffer, so a cached entry pins that whole
      // buffer and entry count says nothing about memory
      sizeOf: entry => entry.bytes,
      cacheKey: chunkCacheKey,
    })

    const bamFh = resolveFilehandle(bamFilehandle, bamPath, bamUrl)
    if (bamFh) {
      this.bam = bamFh
    } else if (htsget) {
      this.htsget = true
      this.bam = new NullFilehandle()
    } else {
      throw new Error(
        'no bam source: pass bamFilehandle, bamPath, bamUrl, or htsget: true',
      )
    }

    const csiFh = resolveFilehandle(csiFilehandle, csiPath, csiUrl)
    const baiFh =
      resolveFilehandle(baiFilehandle, baiPath, baiUrl) ??
      resolveFilehandle(
        undefined,
        bamPath ? `${bamPath}.bai` : undefined,
        bamUrl ? `${bamUrl}.bai` : undefined,
      )
    if (csiFh) {
      this.index = new CSI({ filehandle: csiFh })
    } else if (baiFh) {
      this.index = new BAI({ filehandle: baiFh })
    } else if (!htsget) {
      throw new Error(
        'no index source: pass csi*/bai* options or a bamPath/bamUrl so the .bai sibling can be inferred',
      )
    }
    // htsget mode operates without a parsed index
  }

  async getHeaderPre(opts: BaseOpts = {}) {
    if (!this.index) {
      // Only reachable via `new BamFile({htsget: true})` used directly rather
      // than through HtsgetFile, which overrides this. Throwing rather than
      // returning undefined keeps `| undefined` off getHeader()'s public type,
      // and makes that misuse loud instead of silently answering every query
      // with zero records (getSeqId would find no chrToIndex).
      throw new Error(
        'no index to read a header from: use HtsgetFile for htsget sources',
      )
    }
    // The first block's worth of bytes holds the header of nearly every BAM,
    // so read it beside the index rather than after it. Both are awaited, so
    // the index parse stays owned by this one and is cancelled with it. A
    // header that runs past the first block is sized from the index: the
    // records start at firstDataLine, so reading up to it plus the bgzf block
    // straddling it covers the header. firstDataLine is undefined when the
    // index records no data at all (header-only BAM), and it undershoots when
    // the index leaves offsets unset, so grow the read until the ref-seq table
    // parses. Never readFile() here: on a remote BAM that is a whole-file
    // download to read a header.
    const [{ firstDataLine }, first] = await Promise.all([
      this.index.parse(opts),
      this.bam.read(blockLen, 0, { signal: opts.signal }),
    ])
    let buffer = first
    let samHeader = this.applyHeader(await unzip(buffer))
    if (samHeader === undefined && buffer.length === blockLen) {
      let readLen = Math.max(
        firstDataLine === undefined
          ? 0
          : firstDataLine.blockPosition + blockLen,
        2 * blockLen,
      )
      // do/while, so the index-derived length is always read once and only
      // the doubling is bounded. Testing readLen before the first read instead
      // meant a BAM whose header genuinely exceeds maxHeaderReadLen — millions
      // of contigs — was rejected without its one exact read, and reported as
      // 'Insufficient data for reference sequences' when the data was there.
      let atEof: boolean
      do {
        buffer = await this.bam.read(readLen, 0, { signal: opts.signal })
        // a short read means readLen ran past the end of the file, so there
        // are no more bytes to grow into
        atEof = buffer.length < readLen
        samHeader = this.applyHeader(await unzip(buffer))
        readLen *= 2
      } while (samHeader === undefined && !atEof && readLen <= maxHeaderReadLen)
    }
    if (samHeader === undefined) {
      throw new Error('Insufficient data for reference sequences')
    }
    return samHeader
  }

  /**
   * Installs the header text and ref name/id maps from the start of a
   * decompressed BAM stream, returning the parsed SAM header lines. Returns
   * undefined if the stream is cut off partway through the ref-seq table, so
   * the caller can retry with more data.
   */
  protected applyHeader(uncba: Uint8Array) {
    const parsed = parseBamHeader(uncba, this.renameRefSeq)
    if (parsed) {
      this.header = parsed.headerText
      this.chrToIndex = parsed.chrToIndex
      this.indexToChr = parsed.indexToChr
    }
    return parsed && parseHeaderText(parsed.headerText)
  }

  /**
   * Parse the header, or join the parse already running.
   *
   * The header is parsed once for the life of this object and every query goes
   * through it — `getSeqId` awaits it before anything else — so it is a read
   * shared between queries, and the third place in this file where a
   * cancellation could leak from the query that asked for it to a query that
   * did not. `getHeaderPre` threads `opts` into both the index parse and the
   * BAM read, so a bare memoized promise makes the first query to arrive the
   * owner of a read every other query depends on: when it pans away, every
   * concurrent query fails with its abort even though its own signal is
   * untouched.
   *
   * The cache is what avoids that, on the same terms as the chunk reads: the
   * parse runs under a signal of its own and is cancelled only once every
   * caller waiting on it has given up, so an owner's abort is reported to the
   * owner alone and the bystanders get the header from the read already in
   * flight. There is no retry here because there is nothing to retry — the
   * parse a bystander joined is not cancelled by someone else's abort.
   *
   * The fill is per call rather than on the cache so that the caller who
   * starts the parse has its `onProgress` reach the index download inside it.
   *
   * SYNC: ~/src/gmod/tabix-js/src/tabixIndexedFile.ts getParsedHeader,
   * ~/src/gmod/bbi-js/src/bbi.ts getHeader — same shape for the same reason.
   */
  getHeader(opts?: BaseOpts) {
    return this.headerCache.get('header', opts?.signal, signal =>
      this.getHeaderPre({ ...opts, signal }),
    )
  }

  async getHeaderText(opts: BaseOpts = {}) {
    await this.getHeader(opts)
    return this.header
  }

  // Resolve a reference name to its numeric id, ensuring the header (which
  // populates chrToIndex) has been parsed first.
  private async getSeqId(seqName: string, opts?: BaseOpts) {
    await this.getHeader(opts)
    return this.chrToIndex?.[seqName]
  }

  /**
   * Records overlapping `chr:min-max`.
   *
   * The returned records are CACHED AND SHARED — two queries resolving to the
   * same chunk span get the same objects back, so treat them as read-only.
   * Anything you want to attach for the duration of one query belongs on a
   * wrapper you own, never on the record; writing a field here silently rebinds
   * it for every other query still holding that read. See ADR 0006.
   */
  async getRecordsForRange(
    chr: string,
    min: number,
    max: number,
    opts?: BamOpts,
  ) {
    throwIfAborted(opts?.signal)
    const chrId = await this.getSeqId(chr, opts)
    if (chrId === undefined || !this.index) {
      return []
    }
    const chunks = await this.index.blocksForRange(chrId, min, max, {
      ...opts,
      cells: true,
    })
    return this._fetchChunkFeatures(chunks, chrId, chr, min, max, opts)
  }

  /**
   * Reference bases for a region, packed for
   * {@link BamRecord.forEachMismatch}'s `opts.ref`, or undefined when no
   * `fetchReferenceSequence` was configured or it returned undefined.
   *
   * The way to resolve a read that is longer than the region you are looking at
   * — a contig or a whole chromosome stored as one BAM read. Those are never
   * bound to a record automatically, since binding a partial region to a
   * record shared between queries is the hazard ADR 0006 is about; walking one
   * with a window and a region of your own choosing has no such problem:
   *
   * ```js
   * const ref = await bam.getReferenceRegion('chr1', start, end)
   * record.forEachMismatch(cb, { ref, start, end })
   * ```
   */
  async getReferenceRegion(
    refName: string,
    start: number,
    end: number,
    opts?: BaseOpts,
  ) {
    const fetchReferenceSequence = this.fetchReferenceSequence
    if (!fetchReferenceSequence) {
      return undefined
    }
    // Packed once for the region rather than per read — the walk compares two
    // bases per byte against the read's own packed SEQ, and this is the only
    // per-base pass in it. Length comes from what came back rather than from
    // what was asked for, so a callback that clips at the end of the contig
    // still leaves the bases it did return usable.
    const seq = await fetchReferenceSequence(refName, start, end, opts)
    return seq === undefined ? undefined : packReference(seq, start)
  }

  /**
   * Fetch reference bases for the reads in `records` that have no MD tag, and
   * bind them to those reads so their substitutions resolve. A no-op unless
   * `fetchReferenceSequence` was configured, and it issues at most one fetch.
   *
   * The span fetched is the union of the reads that need it, NOT the queried
   * range: a read overhanging the range is only bound to a region covering all
   * of it, because the records are shared between queries and a binding that
   * varied by query would make one query's reads answer out of another's region
   * (ADR 0006, ADR 0020). Reads on another reference — `viewAsPairs` mates with
   * `pairAcrossChr` — are left out for the same reason, and unbound.
   *
   * Nothing clamps that union, since only the callback knows what its sequence
   * source can afford; a callback that returns a shorter region than it was
   * asked for leaves the reads it does not cover unbound, which is the same
   * outcome by a route the consumer controls.
   */
  protected async _applyReferenceSequence(
    records: T[],
    chrId: number,
    refName: string,
    opts: BaseOpts = {},
  ) {
    const fetchReferenceSequence = this.fetchReferenceSequence
    if (!fetchReferenceSequence) {
      return
    }
    let start = Infinity
    let end = 0
    for (let i = 0, l = records.length; i < l; i++) {
      const record = records[i]!
      if (
        record.ref_id === chrId &&
        !record.NUMERIC_MD &&
        record.setReference
      ) {
        if (record.start < start) {
          start = record.start
        }
        if (record.end > end) {
          end = record.end
        }
      }
    }
    // every read carries MD, or there are no reads: nothing to fetch
    if (start >= end) {
      return
    }

    const ref = await this.getReferenceRegion(refName, start, end, opts)
    if (!ref) {
      return
    }
    for (let i = 0, l = records.length; i < l; i++) {
      const record = records[i]!
      if (
        record.ref_id === chrId &&
        !record.NUMERIC_MD &&
        record.setReference &&
        referenceCovers(ref, record.start, record.end)
      ) {
        record.setReference(ref)
      }
    }
  }

  // Parsed records for a chunk, one list per cell, reading and decompressing
  // only the cells that miss. The cells are the cache unit and the chunk is the
  // fetch unit: a run of misses is one request, inflated together, since
  // neighbouring cells share a BGZF block. Cells already held split a chunk into
  // several runs, so `limit`, one per query, is what bounds the requests in
  // flight (ADR 0008); the callers' pools only bound chunks.
  // Every path that wants a chunk's features goes through here — mate lookups
  // included, since a viewAsPairs query revisits the same mate chunks each time
  // the view moves.
  //
  // This hands the SAME record objects to every query that hits the key, which
  // is what makes callers' per-query writes onto a record leak across queries
  // (ADR 0006). Caching the inflated buffer and re-scanning per query would give
  // each caller its own objects, but roughly doubles a warm query on dense data
  // — measured, and rejected, in that ADR.
  private async _cachedChunkFeatures(
    chunk: Chunk,
    opts: BaseOpts,
    limit: Limiter,
  ): Promise<T[][]> {
    const cache = this.chunkFeatureCache
    const cells = chunk.cells ?? [chunk]
    const fills = new Map<
      Chunk,
      (signal: AbortSignal) => Promise<ChunkEntry<T>>
    >()
    for (const span of coalesceCells(cells.filter(cell => !cache.has(cell)))) {
      // Used for its one entry: it gives the read the lifetime of the cells
      // waiting on it, so it is cancelled only once all of them are.
      const read = new SharedReadCache<Chunk, ChunkEntry<T>[]>({
        cacheKey: chunkCacheKey,
        fill: (key, signal) =>
          limit(() => {
            // every waiter may have gone while this was queued
            throwIfAborted(signal)
            return this._readChunkFeatures(key, { signal })
          }),
      })
      for (const [i, cell] of span.cells!.entries()) {
        fills.set(cell, async signal => (await read.get(span, signal))[i]!)
      }
    }
    // The cache does the rest: one read per cell shared by every caller that
    // asks for it while it is in flight, cancelled only once every one of them
    // has given up (ADR 0007), and bounded by decompressed bytes. No await
    // between has() above and get() here, or a cell could land in between.
    const entries = await Promise.all(
      cells.map(cell => cache.get(cell, opts.signal, fills.get(cell))),
    )
    return entries.map(entry => entry.features)
  }

  private async _fetchChunkFeatures(
    chunks: Chunk[],
    chrId: number,
    chr: string,
    min: number,
    max: number,
    opts: BamOpts = {},
  ) {
    const { viewAsPairs, onProgress } = opts
    const result: T[] = []
    const limit = limitConcurrency(MAX_CONCURRENT_CHUNK_READS)

    let totalBytes = 0
    for (let ci = 0, cl = chunks.length; ci < cl; ci++) {
      totalBytes += chunks[ci]!.fetchedSize()
    }
    let downloadedBytes = 0
    onProgress?.(0, totalBytes)

    const featureLists = new Array<T[][] | undefined>(chunks.length)
    if (chunks.length === 1) {
      // Very common — most small files, and any query landing inside one bin.
      // Worth its own path: the pool below allocates a closure, a worker array
      // and a Promise.all, all of which is pure overhead for one chunk and
      // measurable on queries that take ~0.2ms.
      featureLists[0] = await this._cachedChunkFeatures(chunks[0]!, opts, limit)
      onProgress?.(totalBytes, totalBytes)
    } else {
      // Fetch the chunks concurrently. A query routinely spans a dozen or more
      // chunks (14.8 on average for a 20kb window on the test 18MB file) and
      // each is its own range request, so reading them one after another costs
      // a network round trip apiece — the dominant cost of a remote query, well
      // ahead of decompression. Bounded because browsers cap concurrent
      // connections per host anyway, and an unbounded fan-out would inflate
      // every chunk of a whole-chromosome query at once.
      const readOne = async (ci: number) => {
        const chunk = chunks[ci]!
        featureLists[ci] = await this._cachedChunkFeatures(chunk, opts, limit)
        downloadedBytes += chunk.fetchedSize()
        onProgress?.(downloadedBytes, totalBytes)
      }

      // One barrier, after the first batch, then the pool for the rest.
      //
      // The barrier is what makes the early stop DETERMINISTIC: the batch is
      // chunks [0, MAX_CONCURRENT_CHUNK_READS), fixed by index rather than by
      // which read happens to finish first, so the decision cannot depend on
      // timing or on what the chunk cache already holds. An earlier attempt
      // checked the stop inside the pool instead, and a warm cache raced past
      // it — the same query read 6 chunks cold and 9 warm, so a repeat query
      // did MORE I/O than the first (ADR 0010).
      //
      // Only ONE barrier, rather than one per wave, because the stop — when
      // there is one — always fired inside the first batch on every fixture
      // measured (the first 1-3 chunks). A query that gets through the batch
      // without stopping is one that needs its chunks, so it runs the
      // unbarriered pool exactly as before. That caps the cost of being wrong
      // at 0.92x-0.95x, against 0.82x-0.88x for barriering every wave.
      const batch = Math.min(MAX_CONCURRENT_CHUNK_READS, chunks.length)
      await Promise.all(Array.from({ length: batch }, (_, ci) => readOne(ci)))

      // The stop, re-tested as each chunk lands rather than only once after the
      // first batch.
      //
      // WHAT MAKES THIS DETERMINISTIC is that past-ness is MONOTONE in chunk
      // index. `optimizeChunks` returns chunks sorted by `minv`, and a sorted
      // BAM's file order is its coordinate order, so if chunk i's first record
      // is past the query then every chunk after it is too. `stopIndex` is
      // therefore the smallest such index whatever order the reads finish in,
      // and no chunk below it is ever skipped — which is the property ADR 0010
      // requires. What timing still varies is the OVERSHOOT: a worker that had
      // already taken an index keeps it, so up to the pool width is fetched past
      // the stop. Those chunks contribute nothing to the result either way.
      //
      // Checking once was calibrated on fixtures where the stop, when there was
      // one, always fired inside the first batch. That holds while a query's own
      // data is 1-3 chunks and breaks when it is more than
      // MAX_CONCURRENT_CHUNK_READS of them: on a 300x BAM a 100kb window's data
      // is SEVEN chunks, so nothing in the first six is past the query and the
      // stop never fires. The query then reads 21 further chunks the BAI bin
      // hierarchy hands back from beyond it — 131-349 records each, not one of
      // them in range, 2.0MB and 21 round trips for nothing.
      //
      // A completed-PREFIX check was tried first and does not work here, for a
      // reason worth keeping: chunk 6 is 3.5MB and slow, so while it is in
      // flight the other five workers consume all 21 tiny tail chunks, and the
      // prefix is blocked at exactly the boundary that would have stopped it.
      // Measured: 28 requests, unchanged.
      let stopIndex = chunks.length
      const noteStop = (ci: number) => {
        if (ci < stopIndex && isPastQuery(featureLists[ci], chrId, max)) {
          stopIndex = ci
        }
      }
      for (let ci = 0; ci < batch; ci++) {
        noteStop(ci)
      }
      const stopped = stopIndex < chunks.length

      if (!stopped && chunks.length > batch) {
        let next = batch
        const readNext = async () => {
          while (next < stopIndex) {
            const ci = next++
            await readOne(ci)
            noteStop(ci)
          }
        }
        const workers = Math.min(
          MAX_CONCURRENT_CHUNK_READS,
          chunks.length - batch,
        )
        await Promise.all(Array.from({ length: workers }, () => readNext()))
      }
      // A determinate bar must still reach its total after an early stop.
      onProgress?.(totalBytes, totalBytes)
    }

    // Append in chunk order, not completion order, so the result is the same
    // sequence a sequential walk produced. (That is not coordinate order — bins
    // at different levels cover overlapping spans — but it is what every caller
    // has always been handed.)
    for (let ci = 0, cl = chunks.length; ci < cl; ci++) {
      // undefined for chunks the early stop skipped
      for (const features of featureLists[ci] ?? []) {
        appendInRange(features, chrId, min, max, result)
      }
    }

    if (viewAsPairs) {
      const pairs = await this.fetchPairs(chrId, result, opts)
      for (let i = 0, l = pairs.length; i < l; i++) {
        result.push(pairs[i]!)
      }
    }

    // After the pairs, so a mate fetched from another chunk is resolved on the
    // same terms as the reads it was fetched for. A no-op without
    // `fetchReferenceSequence`, which is the default.
    await this._applyReferenceSequence(result, chrId, chr, opts)

    return result
  }

  async fetchPairs(chrId: number, records: T[], opts: BamOpts) {
    const { pairAcrossChr, maxInsertSize = 200000 } = opts
    // Map, not a plain object: read names come from the file, and on a plain
    // object a read named "constructor" would read back Object.prototype's and
    // make the count NaN.
    const readNameCounts = new Map<string, number>()
    // which of read1 and read2 a name's primary alignments held are
    const primaryEnds = new Map<string, number>()
    // the secondary alignments held, by name
    const secondaries = new Map<string, Set<number>>()
    const readIds = new Set<number>()
    const names = new Array<string>(records.length)

    for (let i = 0, l = records.length; i < l; i++) {
      const r = records[i]!
      const name = r.name
      names[i] = name
      readNameCounts.set(name, (readNameCounts.get(name) ?? 0) + 1)
      const end = r.flags & ENDS
      const kind = r.flags & NOT_PRIMARY
      if (kind === 0) {
        primaryEnds.set(name, (primaryEnds.get(name) ?? 0) | end)
      } else if (kind === Constants.BAM_FSECONDARY) {
        addToSet(secondaries, name, endAt(end, r.start))
      }
      readIds.add(r.fileOffset)
    }

    // A name can have several records and still lack a mate: a supplementary
    // alignment beside its own primary one, or beside the mate's. The mate is the
    // other end's primary alignment or, for a secondary alignment of a pair that
    // maps to several places, the secondary one at the mate position. A read that
    // does not say which end it is has a mate if another record has its name.
    const isMateMissing = (name: string, mateEnd: number, f: T) =>
      (mateEnd === Constants.BAM_FREAD1 || mateEnd === Constants.BAM_FREAD2) &&
      !((primaryEnds.get(name) ?? 0) & mateEnd) &&
      !(
        f.flags & Constants.BAM_FSECONDARY &&
        f.next_refid === chrId &&
        secondaries.get(name)?.has(endAt(mateEnd, f.next_pos))
      )
    // The mates to accept for a name with several records. Any record will do for
    // a name with one, but reads that all share a name would bring in each other.
    const wanted = new Map<string, Set<number>>()
    const unpaired: T[] = []
    for (let i = 0, l = records.length; i < l; i++) {
      const f = records[i]!
      const name = names[i]!
      const alone = readNameCounts.get(name) === 1
      const mateEnd = ENDS - (f.flags & ENDS)
      if (
        this.index &&
        (alone || isMateMissing(name, mateEnd, f)) &&
        (pairAcrossChr ||
          (f.next_refid === chrId &&
            Math.abs(f.start - f.next_pos) < maxInsertSize))
      ) {
        unpaired.push(f)
        if (!alone) {
          addToSet(wanted, name, endAt(mateEnd, f.next_pos))
        }
      }
    }
    // By reference: the index keeps the last few it parsed, and mates in file
    // order would evict and re-parse them over and over.
    unpaired.sort((a, b) => a.next_refid - b.next_refid)
    const indexOpts = { ...opts, cells: true }
    const matePromises = unpaired.map(f =>
      this.index!.blocksForRange(
        f.next_refid,
        f.next_pos,
        f.next_pos + 1,
        indexOpts,
      ),
    )

    // Two mates' lookups resolve to different spans over the same cells, so
    // the union is taken over cells, by key. That is what keeps a mate from
    // coming back once per span.
    const mateCells = new Map<string, Chunk>()
    for (const chunk of (await Promise.all(matePromises)).flat()) {
      for (const cell of chunk.cells ?? [chunk]) {
        mateCells.set(chunkCacheKey(cell), cell)
      }
    }
    const mateChunks = coalesceCells(
      [...mateCells.values()].sort((a, b) => compareOffsets(a.minv, b.minv)),
    )

    // Bounded for the reason ADR 0008 bounds the main query path: a viewAsPairs
    // query over a busy region resolves to many distinct mate chunks, and an
    // unbounded fan-out inflates every one of them at once. Same inline pool
    // shape as _fetchChunkFeatures — ADR 0009 measured extracting a shared
    // mapConcurrent helper at ~11% on the hot path, so it stays inline.
    const limit = limitConcurrency(MAX_CONCURRENT_CHUNK_READS)
    const mateFeatLists = new Array<T[]>(mateChunks.length)
    let next = 0
    const readNext = async () => {
      while (next < mateChunks.length) {
        const ci = next++
        const cells = await this._cachedChunkFeatures(
          mateChunks[ci]!,
          opts,
          limit,
        )
        const features = cells.flat()
        const mateRecs: T[] = []
        for (let i = 0, l = features.length; i < l; i++) {
          const feature = features[i]!
          // fileOffset first: it is a number already on the record, where
          // `name` decodes a string per record. A mate chunk usually overlaps
          // the query region, so this skips the decode for every record the
          // caller is already holding.
          if (!readIds.has(feature.fileOffset)) {
            const name = feature.name
            if (
              readNameCounts.get(name) === 1 ||
              wanted.get(name)?.has(endAt(feature.flags & ENDS, feature.start))
            ) {
              mateRecs.push(feature)
            }
          }
        }
        mateFeatLists[ci] = mateRecs
      }
    }
    const workers = Math.min(MAX_CONCURRENT_CHUNK_READS, mateChunks.length)
    await Promise.all(Array.from({ length: workers }, () => readNext()))
    return mateFeatLists.flat()
  }

  /** Read and parse a span of cells, one entry per cell. */
  async _readChunkFeatures(
    chunk: Chunk,
    opts: BaseOpts,
  ): Promise<ChunkEntry<T>[]> {
    // Don't forward onProgress to the inner read: getRecordsForRange already
    // reports progress at chunk granularity (downloadedBytes/totalBytes). If the
    // filehandle's own streaming onProgress also fired this callback it would
    // report a different `total` (this chunk's size, not the whole query),
    // making the determinate bar jump around.
    const buf = await this.bam.read(
      chunk.fetchedSize(),
      chunk.minv.blockPosition,
      {
        signal: opts.signal,
      },
    )
    // The last chance to bail before the expensive part, and the reason it is
    // worth having: a filehandle can only honour the signal as far as its
    // transport allows. `RemoteFile` hands it to `fetch` and is cancelled
    // outright; `LocalFile` takes the signal and checks it either side of the
    // read, but node's fs has no signal on `FileHandle.read`, so the read
    // itself runs to completion whatever happens and arrives here with the
    // cancellation unnoticed. Without this a fully abandoned chunk still gets
    // inflated and decoded — measured at 6 chunks for one 20kb query on
    // out.bam — which is where an uncached query spends most of its time
    // (ADR 0003), on records nobody will ever look at.
    //
    // Safe precisely because this is the SHARED signal, not a caller's: it
    // fires only once every waiter has given up, so there is never a live
    // caller left to be denied the result. @gmod/cram checks in the same place
    // and for the same reason, before the decode loop in `_fetchRecords`.
    throwIfAborted(opts.signal)

    // Awaited rather than stored resolved: the pool is commonly handed over
    // as the pending promise from getSharedWorkerPool(), and awaiting an
    // already-settled promise costs a microtask.
    const pool = await this.bgzfWorkerPool
    // Segments rather than one buffer: a pooled chunk comes back as one per
    // worker call, and joining them is a serial copy of the whole chunk, 30-40%
    // of a four-worker call on BAM (@gmod/bgzf-filehandle docs/worker-pool.md)
    const { segments, cpositions, dpositions } = closePositions(
      await unzipChunkSegments(buf, chunk, pool),
      chunk,
      buf,
    )
    let length = 0
    for (const segment of segments) {
      length += segment.length
    }
    const entries = (chunk.cells ?? [chunk]).map(({ minv, maxv }) => {
      const at = (v: OffsetCoords) =>
        Math.min(length, joinedOffset(v, chunk, cpositions, dpositions))
      const start = at(minv)
      const end = at(maxv)
      return { start, end, entry: { features: [] as T[], bytes: end - start } }
    })
    // A record goes to the cell it starts in and to none if it starts in a gap
    // the span reads across, so a cell holds the same records whichever span
    // fetched it.
    let ci = 0
    this.parseRecords(
      segments,
      cpositions,
      dpositions,
      chunk,
      (record, joinedStart) => {
        while (ci < entries.length && joinedStart >= entries[ci]!.end) {
          ci++
        }
        const cell = entries[ci]
        if (cell && joinedStart >= cell.start) {
          cell.entry.features.push(record)
        }
      },
    )
    return entries.map(({ entry }) => entry)
  }

  // cpositions/dpositions are `ArrayLike`, not `number[]`, because the wasm
  // decompressor produces them as Float64Arrays — @gmod/bgzf-filehandle spreads
  // them into plain arrays on the way out, and this signature is what lets that
  // copy be dropped there without a change here. Only indexed reads and
  // `.length` are used below either way.
  //
  // `data` is the chunk, or the segments `unzipChunkSegments` returns, which
  // join to it. Positions are offsets in the joined chunk. A record that
  // straddles two segments is copied into a buffer of its own; every other
  // record is a view into its segment.
  readBamFeatures(
    data: Uint8Array | Uint8Array[],
    cpositions: ArrayLike<number>,
    dpositions: ArrayLike<number>,
    chunk: Chunk,
  ) {
    const records: T[] = []
    this.parseRecords(
      data instanceof Uint8Array ? [data] : data,
      cpositions,
      dpositions,
      chunk,
      record => {
        records.push(record)
      },
    )
    return records
  }

  private parseRecords(
    segments: Uint8Array[],
    cpositions: ArrayLike<number>,
    dpositions: ArrayLike<number>,
    chunk: Chunk,
    onRecord: (record: T, joinedStart: number) => void,
  ) {
    const minData = chunk.minv.dataPosition
    const hasDpositions = dpositions.length > 0
    const hasCpositions = cpositions.length > 0
    let pos = 0
    let base = 0
    let carry: Uint8Array | undefined
    let carryAt = 0

    const emit = (
      ba: Uint8Array,
      dataView: DataView,
      blockStart: number,
      blockEnd: number,
      joinedStart: number,
    ) => {
      if (hasDpositions) {
        const target = joinedStart + minData
        while (pos < dpositions.length && target >= dpositions[pos]!) {
          pos++
        }
      }
      onRecord(
        new this.RecordClass(
          ba,
          blockStart,
          blockEnd,
          hasCpositions
            ? cpositions[pos]! * (1 << 8) +
                (joinedStart - dpositions[pos]!) +
                minData +
                1
            : contentHash53(ba, blockStart, blockEnd),
          dataView,
        ),
        joinedStart,
      )
    }

    for (const segment of segments) {
      let blockStart = 0
      if (carry) {
        const need = bytesToFinishRecord(carry, segment)
        if (need > segment.length) {
          carry = concatUint8Array([carry, segment])
          base += segment.length
          continue
        }
        const record = concatUint8Array([carry, segment.subarray(0, need)])
        emit(record, new DataView(record.buffer), 0, record.length - 1, carryAt)
        blockStart = need
        carry = undefined
      }

      const dataView = new DataView(
        segment.buffer,
        segment.byteOffset,
        segment.byteLength,
      )
      while (blockStart + 4 < segment.length) {
        const blockEnd =
          blockStart + 4 + readBlockSize(dataView, blockStart) - 1
        if (blockEnd >= segment.length) {
          break
        }
        emit(segment, dataView, blockStart, blockEnd, base + blockStart)
        blockStart = blockEnd + 1
      }
      if (blockStart < segment.length) {
        carry = segment.slice(blockStart)
        carryAt = base + blockStart
      }
      base += segment.length
    }
  }

  async hasRefSeq(seqName: string, opts?: BaseOpts) {
    const seqId = await this.getSeqId(seqName, opts)
    return !this.index || seqId === undefined
      ? false
      : this.index.hasRefSeq(seqId)
  }

  async lineCount(seqName: string, opts?: BaseOpts) {
    const seqId = await this.getSeqId(seqName, opts)
    return !this.index || seqId === undefined ? 0 : this.index.lineCount(seqId)
  }

  async indexCov(seqName: string, start?: number, end?: number) {
    const seqId = await this.getSeqId(seqName)
    return !this.index || seqId === undefined
      ? []
      : this.index.indexCov(seqId, start, end)
  }

  async blocksForRange(
    seqName: string,
    start: number,
    end: number,
    opts?: BaseOpts,
  ) {
    const seqId = await this.getSeqId(seqName, opts)
    return !this.index || seqId === undefined
      ? []
      : this.index.blocksForRange(seqId, start, end, { ...opts, cells: true })
  }

  clearFeatureCache() {
    this.chunkFeatureCache.clear()
  }

  async estimatedBytesForRegions(
    regions: { refName: string; start: number; end: number }[],
    opts?: BaseOpts,
  ) {
    if (!this.index) {
      return 0
    }
    await this.getHeader(opts)
    const mapped = regions.flatMap(r => {
      const refId = this.chrToIndex?.[r.refName]
      return refId === undefined ? [] : [{ refId, start: r.start, end: r.end }]
    })
    return this.index.estimatedBytesForRegions(mapped, { ...opts, cells: true })
  }
}
