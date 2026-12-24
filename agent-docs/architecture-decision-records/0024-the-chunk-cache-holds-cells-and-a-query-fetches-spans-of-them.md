# ADR 0024 — The chunk cache holds cells, and a query fetches spans of them

Status: Accepted, implemented. Supersedes ADR 0019, whose waste this removes,
and the "after the merge" half of ADR 0023.

## Context

The chunk cache was keyed on the merged chunk's span, which slides as a query
pans, so a pan inflated the same bytes under several keys (ADR 0019). That ADR
left a canonical partition of the index as the likely fix, with one measured
regression.

Simulating it again found two errors in that sizing:

- **The 1000x.shortread regression came from the simulation.**
  `benchmarks/canonicalKeySim.ts` selects cells by block position, so it charges
  a query for a neighbour that only shares its boundary block. Comparing whole
  virtual offsets, the pan reads 34.9MB against 35.0MB for the merged key.
- **It measured pans and no cold query.** A partition merged up to 5MB makes a
  5kb window read 5MB. Over 20 cold windows on a 30x BAM that is 74.5MB against
  7.6MB, and `estimatedBytesForRegions` rises with it.

Small cells fix the cold query but cost a request each: 318 against 66 over 20
cold windows on 200x long reads, the cost ADR 0011 measured.

## Decision

Make the cache unit and the fetch unit different.

- **A cell** is a piece of a fixed partition of everything a reference's bins
  hold (`partitionCells`), at most 125KB compressed unless one bin chunk is
  larger. The cache is keyed on cells.
- **A span** is a run of the cells a query needs, joined under the limits
  `optimizeChunks` uses (`coalesceCells`). A query reads one span per request,
  leaving out cells it already holds, and inflates it in one call.

Records are split into cells after parsing, by where each one starts. A span can
read across a small gap, and a record in the gap goes to no cell, so what a cell
holds does not depend on the span that fetched it.

The partition cuts at every chunk's start and end. Chunks of different bins
overlap by a few records, and trimming one of the pair, as `makeDisjoint` does,
made a query for a small chunk also read the multi-megabyte one it overlapped:
+22% cold on 1000x.shortread and +30% on shortreads_300x. With both cuts the
overlap is a piece of its own and both files read what they did before.

`max_off` now drops individual cells. ADR 0023 dropped whole merged chunks
because a finer drop moved the cache key; it cannot move a cell's.

`lowest` still drops only whole bin chunks. Before 1.15, htslib left placed
unmapped reads out of the linear index, so one sorted ahead of its mapped mate
can sit below `lowest`, and dropping the cell holding it lost the read. A
synthetic BAM with such an index lost 23 of 10,000. Keeping those cells reads at
most 0.3% more, on 14 files.

Cached cells split a chunk into several requests, so bounding the chunks in
flight no longer bounds the requests (ADR 0008): a query over a cache holding
every other cell of `out.bam` started 81 at once. `limitConcurrency` bounds the
requests themselves, six per query.

Only `BamFile` reads cells. A query reads each cell it touches whole, and that
extra pays for itself in a cache keyed on cells; `@gmod/bcf` caches the chunks
`CSI.blocksForRange` returns, so 10.3.2 made its first views of a synthetic
120-sample BCF read up to 1.8x the bytes and its pans 11-37% more. The index
answers in merged chunks again unless passed `cells`.

## Measurements

Bytes and requests over 64 windows per file: 24 cold (500bp, 5kb and 50kb) and
four ten-step pans. Every window returned the same records in the same order as
before, with BAI and CSI.

| file            |  cold before |   cold after |   pan before |   pan after |
| --------------- | -----------: | -----------: | -----------: | ----------: |
| volvox-sorted   |   5.4MB / 24 |   6.8MB / 24 |   3.9MB / 18 |   1.6MB / 7 |
| out.bam         |  69.9MB / 45 |  56.8MB / 33 |  57.7MB / 38 | 24.5MB / 22 |
| ecoli_nanopore  |  16.4MB / 24 |  16.4MB / 24 |  10.9MB / 15 |   4.9MB / 7 |
| shortreads_300x |  84.3MB / 31 |  84.3MB / 31 |  33.6MB / 15 |  20.7MB / 8 |
| chr22_nanopore  | 175.1MB / 37 | 170.7MB / 37 |   40.7MB / 9 | 32.6MB / 11 |
| 30x short read  |  13.3MB / 24 |  13.3MB / 24 |  25.6MB / 29 | 10.2MB / 23 |
| 200x short read |  75.0MB / 31 |  75.0MB / 31 | 149.7MB / 43 | 55.4MB / 27 |
| 30x long read   | 120.5MB / 27 | 120.5MB / 27 |  41.0MB / 10 |  27.6MB / 7 |

The 30x and 200x files are jb2bench's 1000x files downsampled with
`samtools view -s`.

Time from a local file without a worker pool, interleaved, min of 6-25 rounds:

| file, window         |        cold |          warm | eight-step pan |
| -------------------- | ----------: | ------------: | -------------: |
| 30x short read, 20kb |  9.9 → 10ms | 0.43 → 0.49ms |      47 → 18ms |
| 200x short, 20kb     |   71 → 57ms |   5.2 → 5.3ms |     293 → 96ms |
| shortreads_300x 10kb |   95 → 99ms |   3.9 → 4.2ms |      91 → 32ms |
| chr22_nanopore, 20kb | 152 → 163ms | 0.11 → 0.29ms |     234 → 24ms |

Identical code differed by up to 24% on the cold rows, so those show no change
in either direction. The warm cost is one cache lookup per cell.

In headless Chromium with the shared inflate pool, over HTTP with 40ms added to
each request and no bandwidth limit, on a busy machine, min of 3. Records
matched in every window, with and without the pool. The pan is the seven steps
after the first view; requests and bytes are for all eight.

| file            |    pan time | requests |         bytes |
| --------------- | ----------: | -------: | ------------: |
| 30x short read  | 381 → 116ms |    6 → 4 |   3.2 → 1.2MB |
| 200x short read | 549 → 203ms |    6 → 4 |  18.3 → 6.2MB |
| shortreads_300x |  135 → 30ms |    4 → 3 |   8.4 → 5.2MB |
| chr22_nanopore  | 219 → 133ms |    6 → 6 | 19.3 → 12.3MB |
| out.bam         | 129 → 221ms |    3 → 5 |   6.5 → 3.0MB |

Inside JBrowse the gain is smaller, because its own extraction of the reads
costs several times the query. CPU over the windows it asks for in six pans of
0.6 of the view, min of 3-9 rounds:

| file, view            | query before → after | extraction | whole pan |
| --------------------- | -------------------: | ---------: | --------: |
| 30x short read, 10kb  |            43 → 18ms |      130ms |      -14% |
| 200x short read, 10kb |          324 → 117ms |      992ms |      -16% |
| shortreads_300x, 5kb  |            85 → 37ms |      433ms |       -9% |
| chr22_nanopore, 10kb  |           105 → 29ms |      625ms |      -10% |

Its worker payloads matched byte for byte in the running app. JBrowse reads
through a range cache, so there it saves inflating, not downloading.

Spliced reads scatter small chunks through the coarse bins, so there a first
view reads more: 12 first views and their six 0.3-window pans, by window.

| file                     | window | first views before |  after | pans before |  after |
| ------------------------ | -----: | -----------------: | -----: | ----------: | -----: |
| HBR brain RNA-seq, chr22 |   20kb |             1.62MB | 2.04MB |      2.83MB | 1.10MB |
| HBR brain RNA-seq, chr22 |  100kb |             2.47MB | 2.90MB |      9.40MB | 2.62MB |
| UHR RNA-seq, chr22       |   20kb |             1.71MB | 2.45MB |      3.03MB | 0.99MB |
| UHR RNA-seq, chr22       |  100kb |             2.65MB | 3.29MB |     11.98MB | 4.26MB |
| TTRE Iso-Seq, chr2       |   20kb |             2.09MB | 2.40MB |      1.11MB | 0.71MB |

The worst was 58%, on 2kb windows of UHR: 64KB a view.

## Consequences

- **A span's buffer stays until its last cell goes.** Records are views into it,
  so evicting some of its cells frees nothing. With the budget squeezed to a few
  windows, the cache held up to 1.6x the bytes it reported, and at a 4MB budget
  `out.bam` held 16.8MB. Copying each cell out would fix that at the cost of the
  serial copy `unzipChunkSegments` exists to avoid.
- **One waiting cell keeps its whole span's read going.** If a wide query aborts
  while a narrow one waits on one of its cells, the read finishes, but only that
  cell is cached.
- **`viewAsPairs` returns different extra records.** `fetchPairs` returns any
  record in the bytes it reads whose name is unpaired, including mates beyond
  `maxInsertSize`, and cells cover different bytes. Requested mates are
  unaffected.
- Partitioning makes parsing a reference's index about three times slower, once
  per reference the index holds (`memoizeByRefId`). `fetchPairs` looks mates up
  by reference so that `pairAcrossChr` does not repeat it per mate.
- **The cache holds less for the same views**, since no byte is held twice:
  60.7MB against 192.8MB after a twelve-step pan at 200x.
- A cell cannot be smaller than the pieces its bin chunks cut it into, so at
  1000x, where one 16kb bin holds 7MB, nothing changes.
- **A pan can make more requests.** `max_off` used to keep or drop a merged
  chunk whole, so a query often read ahead of itself. It now reads only its own
  cells, and the next step may have to ask again: `out.bam` below.
