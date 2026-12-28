## [11.0.0](https://github.com/GMOD/bam-js/compare/v10.3.4...v11.0.0) (2026-12-28)

### Chores

- Require @gmod/bgzf-filehandle 6.8.7, which ends positions with the last block ([b8bf5aa](https://github.com/GMOD/bam-js/commit/b8bf5aad730d0a91768e782bc847b4de25ecd9a0))

### Features

- **BREAKING** Remove viewAsPairs, pairAcrossChr, maxInsertSize and fetchPairs ([262175f](https://github.com/GMOD/bam-js/commit/262175f50b92cd52638bf9c9f85efb7017b1b26d))

### Refactoring

- Drop closePositions, which @gmod/bgzf-filehandle now does ([7e7d9e0](https://github.com/GMOD/bam-js/commit/7e7d9e083ca86fd930874e1a0ceefe0493aa6903))

## [10.3.4](https://github.com/GMOD/bam-js/compare/v10.3.3...v10.3.4) (2026-12-26)

### Bug Fixes

- Visit only the bins an index has ([2acdf39](https://github.com/GMOD/bam-js/commit/2acdf39f1f9a1e855677eb11755549bf58396713))
- A fully clipped read is not taken for a long-CIGAR placeholder ([a21e9ed](https://github.com/GMOD/bam-js/commit/a21e9edc260fccd3312e9f6030fc372fa4fb59ca))
- Records of a file with no BGZF EOF block have a fileOffset ([f1099ff](https://github.com/GMOD/bam-js/commit/f1099ff23f00631c231fd93c4a0b5f678bd8f3cd))
- A failed read-ahead no longer crashes a node process streaming a BAM ([8115513](https://github.com/GMOD/bam-js/commit/8115513d894b1820991bacfc4f487cc48a8e11d5))
- A query with a fractional end keeps the reads under its last base ([014bd2b](https://github.com/GMOD/bam-js/commit/014bd2b2d5edd5d8491e2edefaa3fd9c9628dd9f))
- EstimatedBytesForRegions counts the whole reference for an end past 2^31 ([61ca66e](https://github.com/GMOD/bam-js/commit/61ca66edf1f0c4d382a0b4ceae57b7ad90a76b9a))
- IndexCov scores 0 rather than NaN when all reads are in the first block ([b3de450](https://github.com/GMOD/bam-js/commit/b3de450a0a4a9e21302e56d8501e4e9e8619b96f))
- A SEQ base stored as = is not a mismatch ([a666139](https://github.com/GMOD/bam-js/commit/a666139e6176ae398774cb977fe113dbd89e5839))
- ViewAsPairs fetches the mate of a read with a supplementary alignment ([41a24d6](https://github.com/GMOD/bam-js/commit/41a24d694d7e4ae42450e9685f31cc68761033e6))
- HtsgetFile reads tickets that split a BGZF block between urls ([b50af3b](https://github.com/GMOD/bam-js/commit/b50af3b229fa5f583670e8d3550cecb27d4dee5e))
- HtsgetFile asks for whole, unsigned coordinates ([71606a2](https://github.com/GMOD/bam-js/commit/71606a20caa6936a9be7aaa36be7430e163332f6))
- A double-precision tag no longer hides the tags after it ([e2ae19f](https://github.com/GMOD/bam-js/commit/e2ae19f61dd59fc5bb642c7eeefd5eb6e03afa7a))

### Documentation

- Put the pseudo-bin comment back above parsePseudoBin ([5b7149c](https://github.com/GMOD/bam-js/commit/5b7149cbdd1bfe0b8c221da03ac0b7af658128d2))

### Reverts

- HtsgetFile sends the coordinates it is given ([297fcd0](https://github.com/GMOD/bam-js/commit/297fcd0daa8571941823bd7a7bc8cfc4e0697b62))
- EstimatedBytesForRegions shifts the end as before ([bdd0b91](https://github.com/GMOD/bam-js/commit/bdd0b910640e7e4f0a6b4657cf1ea98dab67a323))

### Tests

- The zero-length placement test finds a record to check ([4446a67](https://github.com/GMOD/bam-js/commit/4446a6754fa32c71bf7b59c8184c4f5f37650606))

## [10.3.3](https://github.com/GMOD/bam-js/compare/v10.3.2...v10.3.3) (2026-12-24)

### Bug Fixes

- The BAI and CSI classes answer in merged chunks again, so @gmod/bcf stops reading up to 1.8x the bytes ([3ede856](https://github.com/GMOD/bam-js/commit/3ede856fb8df806a056e763b517d8cb3833e9d63))

## [10.3.2](https://github.com/GMOD/bam-js/compare/v10.3.1...v10.3.2) (2026-12-24)

### Documentation

- Lead with @gmod/range-cache-filehandle for remote files ([3c20a94](https://github.com/GMOD/bam-js/commit/3c20a94910cefbc2f3973fc0360efc3302a85bc0))
- Npm trust needs --allow-publish and npm 11.15 ([4008e44](https://github.com/GMOD/bam-js/commit/4008e449196c423b3952ef517eecc1562e84bb8b))
- ADR 0024 gets browser, worker-pool and HTTP timings ([d708ab2](https://github.com/GMOD/bam-js/commit/d708ab292cc03239a2753fa18131aefa61abb459))
- ADR 0024 says what the cells save inside JBrowse ([ddd675f](https://github.com/GMOD/bam-js/commit/ddd675f7195587c97d62437e733d436c34623794))

### Performance Improvements

- Key the chunk cache on cells, so a pan re-reads nothing ([7b763e0](https://github.com/GMOD/bam-js/commit/7b763e08b0869c7328312e1c469ea9977befc03a))

### Tests

- A test per kind of segment cut, so a busy machine does not time one out ([8a916bc](https://github.com/GMOD/bam-js/commit/8a916bce2c705fb6cde13ed572e8c57d92f81155))
- A segment mismatch names the first differing record, where printing the diff took minutes ([a3e46b4](https://github.com/GMOD/bam-js/commit/a3e46b4ff1e0d76901775ee07eff90403c08cfc1))

## [10.3.1](https://github.com/GMOD/bam-js/compare/v10.3.0...v10.3.1) (2026-12-10)

### Chores

- Delete unreferenced profiling scripts and orphaned fixtures ([93893e4](https://github.com/GMOD/bam-js/commit/93893e4bc3a5a8536f86632fee235c08c270ee1b))

### Other Changes

- Delete CLAUDE.md files whose content the tree already shows ([0a0416c](https://github.com/GMOD/bam-js/commit/0a0416c1f026158d4865844ec43fc36759e4018c))

### Refactoring

- Drop the typecasts in tests and the array-literal casts in src ([0742ee0](https://github.com/GMOD/bam-js/commit/0742ee0b5d391f56d26a35437c9d6368b0f6ddcf))
- Share the BAM header parse and the record carry between BamFile and streamBamRecords ([4883155](https://github.com/GMOD/bam-js/commit/4883155376f17bb9d5e3da0179d4c6649cf36174))
- Give bytesToFinishRecord's DataView its own offset ([d8952b4](https://github.com/GMOD/bam-js/commit/d8952b4759446a8ac6a364be17800e3ee25cdc75))

### Tests

- Check BAI and CSI find 1000genomes_hg00096_chr1.bam's one read ([3d28858](https://github.com/GMOD/bam-js/commit/3d288582685bb1dd024f4659290c83ab8fc04607))

## [10.3.0](https://github.com/GMOD/bam-js/compare/v10.2.0...v10.3.0) (2026-11-15)

### Chores

- Drop persisted checkout credentials and the publish job's cache ([3cfedee](https://github.com/GMOD/bam-js/commit/3cfedee7641c4bb756e5f7f48ad40715fbfa28b4))

### Documentation

- Trusted publishing adds provenance without a --provenance flag ([84a51d1](https://github.com/GMOD/bam-js/commit/84a51d1a696aa6cae37cfa4d9d101a286d8b9754))

### Features

- A pair's overlapping opposite-strand mates are led by the forward one, and pairOrientation answers from the fields ([b6691ff](https://github.com/GMOD/bam-js/commit/b6691ff69d2ea942724e297b6abc534471e8cdbd))

### Other Changes

- Bump deps, drop unused dev deps and stale ignores ([7c49f35](https://github.com/GMOD/bam-js/commit/7c49f358480b81756c68de04a766802df7ef2310))

## [10.2.0](https://github.com/GMOD/bam-js/compare/v10.1.0...v10.2.0) (2026-11-09)

### Chores

- Drop the vitest benchmarks ([8f75f41](https://github.com/GMOD/bam-js/commit/8f75f41ba5186077f42cd2af3b700a823d6d032d))

### Documentation

- Point ADR 0022 at bgzf-filehandle's bench:inflate ([a9c22bd](https://github.com/GMOD/bam-js/commit/a9c22bd2c961b0fb2c38387f7f6d915682d69ccc))
- Consolidate overlapping explanations ([ae07d4d](https://github.com/GMOD/bam-js/commit/ae07d4d8720d4fef2783fde408f084cfcf4ffaf8))
- Fix links and a stub left by the consolidation ([1fa97fb](https://github.com/GMOD/bam-js/commit/1fa97fb1250aa4e94e92c2a374d74b220caaef4c))
- Drop the ADR and CONTRIBUTING entries from the README docs list ([7033a7e](https://github.com/GMOD/bam-js/commit/7033a7ee49afe242bd5f12ee60aaf329d99bc7b8))
- Lead the README with getMismatches and explain records ([8cdab70](https://github.com/GMOD/bam-js/commit/8cdab70107416863a26cb4d3c47c5d96a784417f))
- Fix audit findings and add which-mismatch-method guidance ([5b86f3a](https://github.com/GMOD/bam-js/commit/5b86f3ab7d35106b52f119f17cb91821dde36c52))
- Lead the README with mismatches and fix review findings ([575f132](https://github.com/GMOD/bam-js/commit/575f132115c098802ccbeb6db8e2371ce0951a51))
- Explain fetchReferenceSequence, CSI and cancellation; tighten caching.md ([24826ce](https://github.com/GMOD/bam-js/commit/24826ceeb5ad37350b779a6a68149b3e8f1ab2e2))
- Name the table approach and source the +38% retained-memory figure ([8d18a9b](https://github.com/GMOD/bam-js/commit/8d18a9b1cb8cee62ddb34eaf693af58d28b19fab))
- Trim and reorganize the README and api.md ([c99bfb9](https://github.com/GMOD/bam-js/commit/c99bfb920a00a4905a40ff37977dd1a0dddda406))
- Trim caching.md and cigar-and-md.md ([5ae2ec6](https://github.com/GMOD/bam-js/commit/5ae2ec63f81c40cfa09d6042eb58c98823ebd55e))
- Make mismatches without an MD tag a README subsection ([47eabc6](https://github.com/GMOD/bam-js/commit/47eabc6fc09c9347d0a85fef67106e5d4242cafa))
- Say cram exports the mismatch codes as RF_* ([86de1f2](https://github.com/GMOD/bam-js/commit/86de1f2cafdf5b4304a4d8b28bbc55c6a25e6e79))
- Name the actor where the purple node 'runs' ([b70d6d3](https://github.com/GMOD/bam-js/commit/b70d6d318812a77a3dab14339b6b8577e0a63cd7))
- Use bullets for dense README paragraphs ([e523713](https://github.com/GMOD/bam-js/commit/e523713b4ee1915156cb2c3ff9c2e30cad30589d))
- State the baselines behind the optimizations figures ([0983f8c](https://github.com/GMOD/bam-js/commit/0983f8cf9f00037aa243c8069f0092cab1e12e7f))
- Shorten the README's reference-sequence bullets ([47cf5d9](https://github.com/GMOD/bam-js/commit/47cf5d95382d06ab0f0ea0c76c1d77e178324038))
- Condense the README's records and performance sections ([f57b54f](https://github.com/GMOD/bam-js/commit/f57b54f19d24f7fd600206d143a8d6c28d1b2939))
- Drop the fetchReferenceSequence bullets from the README ([6aaa138](https://github.com/GMOD/bam-js/commit/6aaa138975806fad5fd6d06d0890c6e6eedebb11))
- Bullet the worker pool section and long api.md paragraphs ([2256c9f](https://github.com/GMOD/bam-js/commit/2256c9f98c3dd3c56b213b9d289fff40381c99e6))
- Note that getReferenceRegion returns undefined for an undefined fetch result ([4964b5f](https://github.com/GMOD/bam-js/commit/4964b5f9b7f117f8479f3f90042fb06300113c7e))

### Features

- Treat an undefined fetchReferenceSequence result as an unavailable reference ([f5f08d1](https://github.com/GMOD/bam-js/commit/f5f08d158f39f38522dc426d6ebc5920eaeeecc4))

### Other Changes

- Bump deps ([95a12ba](https://github.com/GMOD/bam-js/commit/95a12ba2be8f36fef39f2733da1cc715020c8495))
- A pooled chunk comes back as one segment per worker call ([9e01f47](https://github.com/GMOD/bam-js/commit/9e01f47ac1df5193b8ee08fe18c1f860d4b32c74))
- Describe @gmod/range-cache-filehandle 2.0, which stores fetched extents rather than 256 KiB chunks ([970e129](https://github.com/GMOD/bam-js/commit/970e129bfbc71377d796c2006b396ec3181d1838))
- Reflow docs/optimizations.md for prettier ([b638a68](https://github.com/GMOD/bam-js/commit/b638a68cc781567a9585e63cb733a947d44e6294))
- Lint with oxlint and typecheck/build with tsrs (TypeScript 7.1 beta) ([8be345f](https://github.com/GMOD/bam-js/commit/8be345fc724bfa23425076d2b0049d0cf7dc5c4e))

## [10.1.0](https://github.com/GMOD/bam-js/compare/v10.0.6...v10.1.0) (2026-10-15)

### Other Changes

- Rewrite AI-writing tropes in docs and ADRs ([7126d51](https://github.com/GMOD/bam-js/commit/7126d5180e1b7ca31e3ea42ad9b1b0e4a92f62dd))
- Restore claims changed by the tropes rewrite ([e859f09](https://github.com/GMOD/bam-js/commit/e859f09892f3f1f0c8fe27f0c48f11b662ee6b81))
- Fold short verdict sentences into their neighbours ([1977b22](https://github.com/GMOD/bam-js/commit/1977b229785cc1a602dc085601710a72b3e6dd8f))
- Fix doc errors found in the tropes audit ([87dd5c6](https://github.com/GMOD/bam-js/commit/87dd5c606d648e06a817907badbce4ae4dc954b0))
- Restore wording the tropes rewrite changed without a trope ([f00e49f](https://github.com/GMOD/bam-js/commit/f00e49fcde27331918a6f5a6beeed6833ebd5580))
- State the section's finding in vague headings, and fix three stale claims in optimizations.md ([5298f37](https://github.com/GMOD/bam-js/commit/5298f37978f168630986481c923c70b7845498a3))
- Correct the CIGAR speedup and ADR 0019's entry-count claims ([c788d54](https://github.com/GMOD/bam-js/commit/c788d54703956d66a3cc4e86d8ddad446fe1270c))
- Trim wordiness in README and docs ([e819b6e](https://github.com/GMOD/bam-js/commit/e819b6e98e35b03902420127e6f86ad09fc2d77a))
- Copy only the straddling record between stream windows ([931e4a4](https://github.com/GMOD/bam-js/commit/931e4a476bd4f19fb1666e1a834af532a5cafcc5))
- Use bgzf-filehandle's pool threshold in streamBamRecords ([ee24bee](https://github.com/GMOD/bam-js/commit/ee24beea6159288b05ae5af947c2ea5bf73f915a))
- Parse pooled chunks in segments instead of joining them ([a63b070](https://github.com/GMOD/bam-js/commit/a63b07052721b8c425d5d803ad6c04857869c82d))

## [10.0.6](https://github.com/GMOD/bam-js/compare/v10.0.5...v10.0.6) (2026-10-11)

### Documentation

- Lead the README with remote files, and restructure api.md as tables ([3e75df6](https://github.com/GMOD/bam-js/commit/3e75df65a5459e7301441d8afc9cfa5bc65fedba))
- Name the actor in the README and api.md prose ([b96ddd3](https://github.com/GMOD/bam-js/commit/b96ddd3284ef7895dcb3c5cbefe89921702de4f5))

### Tests

- Fail when docs/api.md misses a public member or export ([4d3f839](https://github.com/GMOD/bam-js/commit/4d3f8397ad093da94ae1ec588b1641b090a376fb))

## [10.0.5](https://github.com/GMOD/bam-js/compare/v10.0.4...v10.0.5) (2026-10-09)

### Chores

- Bump @gmod/shared-read-cache to 2.0.0 ([93c3639](https://github.com/GMOD/bam-js/commit/93c3639e50e16c9671906444b55b96b98cb60958))

### Documentation

- Format ([b7e7d20](https://github.com/GMOD/bam-js/commit/b7e7d20e3367c5dcf7b26faece6b7c30a85ae6ec))

### Other Changes

- Reorganize agent-docs: adr/ becomes architecture-decision-records/, add CLAUDE.md, TODO.md and an idea file ([30c7d0f](https://github.com/GMOD/bam-js/commit/30c7d0f9fbe59746ce8517194ff43185b3e08a37))
- Point docs at architecture-decision-records/ ([8f55659](https://github.com/GMOD/bam-js/commit/8f55659f6987a8b5805f314da48a1cc7eaff63dd))

## [10.0.4](https://github.com/GMOD/bam-js/compare/v10.0.3...v10.0.4) (2026-10-05)

### Bug Fixes

- Await the index beside the header read, so abandoning one cancels both ([34f2dec](https://github.com/GMOD/bam-js/commit/34f2dec29fff3ad301745af0d808b578af324948))

## [10.0.3](https://github.com/GMOD/bam-js/compare/v10.0.2...v10.0.3) (2026-10-05)

### Performance Improvements

- Read the BAM header beside its index ([1a088c0](https://github.com/GMOD/bam-js/commit/1a088c0de36927f1e62837396524683ca55e6d89))

## [10.0.2](https://github.com/GMOD/bam-js/compare/v10.0.1...v10.0.2) (2026-10-01)

## [10.0.1](https://github.com/GMOD/bam-js/compare/v10.0.0...v10.0.1) (2026-09-27)

### Bug Fixes

- An htsget record's id is a 53-bit content hash, not crc32 ([35dde91](https://github.com/GMOD/bam-js/commit/35dde9128a30fe9dedec93a8d530b3c55a210b0c))

## [10.0.0](https://github.com/GMOD/bam-js/compare/v9.0.1...v10.0.0) (2026-09-22)

### Bug Fixes

- Decode CIGAR op lengths of 2^27 and over as unsigned ([212c094](https://github.com/GMOD/bam-js/commit/212c0942736ace10a8a29b6f12000a575436191b))
- Qual is null for a QUAL of * ([f90fb25](https://github.com/GMOD/bam-js/commit/f90fb2589f5ad31bb53bae833528ca27718ad286))
- Reject a record block_size under 32 instead of hanging ([c215572](https://github.com/GMOD/bam-js/commit/c215572f748694144da6a7b64c657f380c20d6ac))
- ViewAsPairs returns each mate once ([77d4c01](https://github.com/GMOD/bam-js/commit/77d4c01cc3142e1e5b374aaa9430d615485a1999))
- Fill zero linear-index entries so indexCov does not spike ([b90f775](https://github.com/GMOD/bam-js/commit/b90f775307a2e9af7c9fdaa041a66994f68c7fd7))
- End the header text at its first NUL ([11c7057](https://github.com/GMOD/bam-js/commit/11c7057932d4a08a65bcbf8d62a1cd03023ae73d))
- Follow SAMv1 on the long-CIGAR placeholder ([c02ee2b](https://github.com/GMOD/bam-js/commit/c02ee2b2e972061e5ad74735b27f62c43b1cdb79))

### Documentation

- Handoff for the 2026-09-21 parsing review ([2a42302](https://github.com/GMOD/bam-js/commit/2a42302892652ab8e3e8649acfb90c47176cbc73))
- Mark the parsing-review handoff implemented ([0fe2b50](https://github.com/GMOD/bam-js/commit/0fe2b505ef0759ab67d83635db0af7f95dd5c5bd))

### Other Changes

- Reduce tropes ([b80b203](https://github.com/GMOD/bam-js/commit/b80b203e5474b5f40441746b851e854113dbff40))

### Performance Improvements

- Drop chunks that start past htslib's max_off ([82caa34](https://github.com/GMOD/bam-js/commit/82caa34e512d52f7c36a67b7badb967c3f6dd508))
- Bound CSI queries from below by bin loffset ([2e94713](https://github.com/GMOD/bam-js/commit/2e94713248d86600eeccb3b9ff425b2433f2651c))

### Refactoring

- Query the index from min, not min - 1 ([3217298](https://github.com/GMOD/bam-js/commit/3217298502c5d268b87890d38764e59790fd3215))

### Tests

- Order corruptRecord imports and drain the stream with Array.fromAsync ([0333c71](https://github.com/GMOD/bam-js/commit/0333c71578b07243865e3f7ceed77332ad62e52c))
- Check every field and tag of the hts-specs SAM corpus ([12b8abb](https://github.com/GMOD/bam-js/commit/12b8abb3ad9027b9b69b7676bf1f20dcf193636a))

## [9.0.1](https://github.com/GMOD/bam-js/compare/v9.0.0...v9.0.1) (2026-08-31)

### Bug Fixes

- Record end reports bam_endpos semantics, one base for a zero reference span ([e7a7813](https://github.com/GMOD/bam-js/commit/e7a78132a2cacc25cfb68d38bb2cdf4fe87139c1))

### Documentation

- Say what the read pattern actually is before recommending the range cache ([05c7194](https://github.com/GMOD/bam-js/commit/05c71947dd4087b8208c802a117a2490dc41603c))
- Fix stale hic-js sync note in dataflow.dot ([2cd7dd2](https://github.com/GMOD/bam-js/commit/2cd7dd2dadb06843e0550436f3015b4b85e857e7))
- Use "lookups" not "chains" in hic-js sync note ([86e07ab](https://github.com/GMOD/bam-js/commit/86e07ab201955ce888513f91974a5e71fa3348da))

### Tests

- Assert the read pattern the README describes ([135ceee](https://github.com/GMOD/bam-js/commit/135ceeedc71f35455cef3d83522b5b7a50a8c1ad))

## [9.0.0](https://github.com/GMOD/bam-js/compare/v8.11.0...v9.0.0) (2026-08-27)

### Bug Fixes

- Take the shared-read-cache release that fixes abort, eviction and weighing ([b333d37](https://github.com/GMOD/bam-js/commit/b333d373aa358b9762d8c1670e95f0e9bfd3fb45))
- Move to shared-read-cache 1.7.2 ([3b10386](https://github.com/GMOD/bam-js/commit/3b10386fc6f9f28789e41cfd145d5511ef0ad145))
- Keep the API token off the data blocks, and encode the query ([c533119](https://github.com/GMOD/bam-js/commit/c53311962d3fadfbfc102d1985ec11392a4f5ab0))

### Documentation

- Name hic in the dataflow diagram's SYNC header ([52a19b2](https://github.com/GMOD/bam-js/commit/52a19b2b3e59d3f05dc0aaf21f633cc98ad962df))
- Point at @gmod/range-cache-filehandle for the layer below ([fbf19b3](https://github.com/GMOD/bam-js/commit/fbf19b3a4d1666afadc4853d072167f59e44c56a))
- Correct why the abandoned-chunk check is worth having ([b11a58a](https://github.com/GMOD/bam-js/commit/b11a58ae79cc5dd525ccc74c0ba33cd7d7c6c628))
- Point remote readers at @gmod/range-cache-filehandle ([ad32945](https://github.com/GMOD/bam-js/commit/ad329458e49eb994b83fede0c82ea5f534c2e025))
- Say it in full sentences ([0282779](https://github.com/GMOD/bam-js/commit/028277914ca2c67be1c7bf4fc573ccc81cab8356))

### Other Changes

- Backfill CHANGELOG.md gaps found across v1.0.24 through v7.3.0 ([c936063](https://github.com/GMOD/bam-js/commit/c93606348a0a08ca006f9104aa5489ec0d7aae51))

## [8.11.1](https://github.com/GMOD/bam-js/compare/v8.11.0...v8.11.1) (2026-08-21)

### Bug Fixes

- Take the shared-read-cache release that fixes abort, eviction and weighing ([b333d37](https://github.com/GMOD/bam-js/commit/b333d373aa358b9762d8c1670e95f0e9bfd3fb45))
- Move to shared-read-cache 1.7.2 ([3b10386](https://github.com/GMOD/bam-js/commit/3b10386fc6f9f28789e41cfd145d5511ef0ad145))

### Documentation

- Name hic in the dataflow diagram's SYNC header ([52a19b2](https://github.com/GMOD/bam-js/commit/52a19b2b3e59d3f05dc0aaf21f633cc98ad962df))
- Point at @gmod/range-cache-filehandle for the layer below ([fbf19b3](https://github.com/GMOD/bam-js/commit/fbf19b3a4d1666afadc4853d072167f59e44c56a))
- Correct why the abandoned-chunk check is worth having ([b11a58a](https://github.com/GMOD/bam-js/commit/b11a58ae79cc5dd525ccc74c0ba33cd7d7c6c628))
- Point remote readers at @gmod/range-cache-filehandle ([ad32945](https://github.com/GMOD/bam-js/commit/ad329458e49eb994b83fede0c82ea5f534c2e025))
- Say it in full sentences ([0282779](https://github.com/GMOD/bam-js/commit/028277914ca2c67be1c7bf4fc573ccc81cab8356))

### Other Changes

- Backfill CHANGELOG.md gaps found across v1.0.24 through v7.3.0 ([c936063](https://github.com/GMOD/bam-js/commit/c93606348a0a08ca006f9104aa5489ec0d7aae51))

## [8.11.0](https://github.com/GMOD/bam-js/compare/v8.10.0...v8.11.0) (2026-08-16)

### Bug Fixes

- Identify streamed records by ordinal, not by a hash of their bytes ([2ba106b](https://github.com/GMOD/bam-js/commit/2ba106b26187a9428c06d5674f4db0272c354d5e))
- Open the read-ahead only once a read comes back full-length ([baea625](https://github.com/GMOD/bam-js/commit/baea6253b53e7be332a0ee7e002dc1f97ff4f219))

### Documentation

- Fix stale paths in the dataflow.dot header ([b0b5190](https://github.com/GMOD/bam-js/commit/b0b51906926d6bf5dfb9218da831f57947107790))
- Give the worker pool its own legend color, and describe it ([67d42ed](https://github.com/GMOD/bam-js/commit/67d42ed7cab0e1851461b9d3e594641feafde2f4))
- Put the prose in the active voice ([5887a16](https://github.com/GMOD/bam-js/commit/5887a16dac81630cabdf0748103b555e3177fa4e))
- Note the whole pipeline can run in a worker, and trim the prose ([cc2ec81](https://github.com/GMOD/bam-js/commit/cc2ec815ac07b1c7cafaa74e0526b9bee783f7dc))
- Put fetchReferenceSequence on the dataflow diagram ([dd09b58](https://github.com/GMOD/bam-js/commit/dd09b58e5d80f453d5553fde1c89da669310aed8))
- Correct the release command in CONTRIBUTING, and its voice ([2395a5c](https://github.com/GMOD/bam-js/commit/2395a5c1f56bf42808d06b44ec8b1dae48e373cb))

### Features

- StreamBamRecords, an index-free whole-file walk (closes #125) ([b60098e](https://github.com/GMOD/bam-js/commit/b60098ed93b9893f585e57445814235c9e2eafba))

### Performance Improvements

- Inflate on a worker pool, and keep several window reads in flight ([c1a27ff](https://github.com/GMOD/bam-js/commit/c1a27ffa9613a180228e33998febd55618bb63bb))

## [8.10.0](https://github.com/GMOD/bam-js/compare/v8.9.0...v8.10.0) (2026-08-15)

### Chores

- Keep agent worktrees out of the toolchain's way ([2b04359](https://github.com/GMOD/bam-js/commit/2b04359ed591f854fe82f2038251f1745c4c864b))
- Build each ref in a worktree ([1739194](https://github.com/GMOD/bam-js/commit/17391942e03e440f5c3c7b6b1dc33515bb7da5eb))

### Documentation

- 0019's two blockers have an answer — a canonical partition ([a3ccad0](https://github.com/GMOD/bam-js/commit/a3ccad0f6fa928eb030f3f046a7c76cb1dedd072))
- A data-flow diagram, and where the wasm boundary sits ([719087e](https://github.com/GMOD/bam-js/commit/719087ec60379031f1679ea051cf4fae91806f99))
- Stop saying 70-90% twice, and note how to re-render the diagram ([5cf013c](https://github.com/GMOD/bam-js/commit/5cf013ced70f370c0d573751a2114d188a1b1a95))
- 0022's numbers now come from a benchmark that exists ([445b3e6](https://github.com/GMOD/bam-js/commit/445b3e66f66a550e74c4b0dad3a9d6a893e613bf))
- Trim the README, moving the dataflow prose into docs/ ([94c8ab9](https://github.com/GMOD/bam-js/commit/94c8ab9e50234f2c929e0fe4d161a1675e4c80da))
- Simplify the diagram and label the legend ([ec38f7e](https://github.com/GMOD/bam-js/commit/ec38f7eca683629526f811c7914e9ba46f2b33a7))
- Say what the wasm actually does instead of 'only ever inflate' ([684ddd4](https://github.com/GMOD/bam-js/commit/684ddd42aaf8df112cc3f4913b8d82eaf6a63a3a))
- Let the wasm paragraph read as prose ([cdde945](https://github.com/GMOD/bam-js/commit/cdde94581988d9a4af340f26945c6c9fba2da8fc))
- Keep the dataflow diagram in docs/, not the README ([6962a70](https://github.com/GMOD/bam-js/commit/6962a7024c5d8d55b2bd7b5804248bfebe121718))
- README title, citation and section order match the sibling repos ([2d4dce0](https://github.com/GMOD/bam-js/commit/2d4dce0242bf4150de79694c796830feb324fdd1))
- Spell out what a cold query is and that 70-90% is time ([cb92635](https://github.com/GMOD/bam-js/commit/cb926356e64fe40987d97c5734a9ee4b8a8233b9))
- Say 70-90% of the time spent answering an uncached query ([d3c0522](https://github.com/GMOD/bam-js/commit/d3c05220e540906ab8522fb8807199bf3837060f))
- Explain CIGAR and MD, and tighten README prose ([32616b1](https://github.com/GMOD/bam-js/commit/32616b1481cbf825e677cceda7cbefe6f2c1c98a))
- Tighten caching.md and link the ADRs inline ([c29987a](https://github.com/GMOD/bam-js/commit/c29987a3ebabdf9e7548b2770891cf7a33f61d39))
- Show getMismatches output upfront, drop the duplicate snippet ([c150aa3](https://github.com/GMOD/bam-js/commit/c150aa36ad064e053d416867c37ab8a084512432))
- One mismatch example per doc, at the top of the section ([2781054](https://github.com/GMOD/bam-js/commit/2781054b0b52da4a75638f0a7de7fd0896447ab9))
- Note the chunk cache in the README, stop naming the pairing options ([10a6542](https://github.com/GMOD/bam-js/commit/10a654288e6214930ce0d35d92100a486f6b882a))
- Add optimizations.md, mirroring tabix-js ([5067e9b](https://github.com/GMOD/bam-js/commit/5067e9baa31baf118556a94836d395ce28803872))
- Say what "70-90%" is a share of, and record the parked cache-key waste ([5d41e3d](https://github.com/GMOD/bam-js/commit/5d41e3de6a32680d9cf22f0ee1f9e3964669c1b8))
- Name transferables where the pool is described, and tighten ([c498867](https://github.com/GMOD/bam-js/commit/c498867498a04f3f415e58ae2a64e2b56135860b))
- Fill the API gaps, and cut what two docs said twice ([fcbef2f](https://github.com/GMOD/bam-js/commit/fcbef2f9cafb329a9d34eb271f82e0f41fcb34d4))

### Features

- Export the Chunk type, and document benchmarks in CONTRIBUTING ([d5bf9c9](https://github.com/GMOD/bam-js/commit/d5bf9c9449e9ba258b37837206b88074e7881424))

### Other Changes

- A cache key that does not slide, sized against the two ADR 0019 knows ([15cce83](https://github.com/GMOD/bam-js/commit/15cce83c4c2d0f6b0667c3a5ac95f5cb3951bf3f))
- Move graphviz dataflow diagram into docs/img/ ([0e2dda5](https://github.com/GMOD/bam-js/commit/0e2dda5f26853f7a0be21ee12232f29d98f30edb))

### Styling

- Reflow CONTRIBUTING.md after the docs/img move ([5ba054b](https://github.com/GMOD/bam-js/commit/5ba054b5471f13ab6476958bdae2e9ebf7beb321))

## [8.9.0](https://github.com/GMOD/bam-js/compare/v8.8.1...v8.9.0) (2026-08-13)

### Performance Improvements

- Re-test the early stop as each chunk lands, not only after the first batch ([226dbbf](https://github.com/GMOD/bam-js/commit/226dbbf39fe3d727051dda9bac0a002fa3f3545e))

### Tests

- Pin the deep-query stop, with the fixture built rather than found ([e00e79a](https://github.com/GMOD/bam-js/commit/e00e79a3d93749e8f58852063f9d52fc6a8aa363))

## [8.8.1](https://github.com/GMOD/bam-js/compare/v8.8.0...v8.8.1) (2026-08-12)

### Other Changes

- @gmod/bgzf-filehandle 6.6.0, and say why holding a pool is safe ([dadefd4](https://github.com/GMOD/bam-js/commit/dadefd4716ddb7cd7c4a0c5ae7b4ef22f9d7a991))

## [8.8.0](https://github.com/GMOD/bam-js/compare/v8.7.0...v8.8.0) (2026-08-11)

### Features

- Export referenceNibble and CHAR_CODE_FROM_NIBBLE ([255a3dd](https://github.com/GMOD/bam-js/commit/255a3dd361798a3ccc11b13f965dfacc57460439))

## [8.7.0](https://github.com/GMOD/bam-js/compare/v8.6.0...v8.7.0) (2026-08-11)

### Chores

- Gitignore the local Claude settings and agent worktrees ([76e2337](https://github.com/GMOD/bam-js/commit/76e2337874afa044a86a95a81d9e2b659f033e53))

### Features

- An origin for mismatch positions, matching @gmod/cram ([618386b](https://github.com/GMOD/bam-js/commit/618386bb29e5e105687a7f29e3da6a70ccc8d776))

## [8.6.0](https://github.com/GMOD/bam-js/compare/v8.5.1...v8.6.0) (2026-08-11)

### Chores

- Enforce type strippability in tsconfig, align eslint rules ([bfa9904](https://github.com/GMOD/bam-js/commit/bfa9904fbe878ab661cd69197dfa521123c20e8e))

### Documentation

- Document mismatches, and wire the reference through htsget ([1b8b70c](https://github.com/GMOD/bam-js/commit/1b8b70c5943596a70ec33bf320270eafd903cc16))
- Measure the walk on the long-read fixtures, and price adoption ([e7c6ed0](https://github.com/GMOD/bam-js/commit/e7c6ed06b4a455d2c3603cd31535aa57109c5156))

### Features

- Report a read's mismatches, from MD or from a fetched reference ([427a83a](https://github.com/GMOD/bam-js/commit/427a83a96af4b6e7a3e1ca59a4033cee5143af22))

## [8.5.1](https://github.com/GMOD/bam-js/compare/v8.5.0...v8.5.1) (2026-08-11)

### Chores

- Render only the commit subject, and link the commit ([140fea7](https://github.com/GMOD/bam-js/commit/140fea787f80c02f88a1b01ffe419ac404ded402))

### Documentation

- Cut the README down, move the caching discussion out ([a1d27ef](https://github.com/GMOD/bam-js/commit/a1d27ef8e59aac2f5da2ce6b491bf4ecd1b4bc4d))
- Link the bgzf worker pool docs from the worker pool section ([0607d3b](https://github.com/GMOD/bam-js/commit/0607d3b4ca57b9e915a3722acf24fa64f776b0ad))
- Put the release note after the trusted-publishing setup ([6696141](https://github.com/GMOD/bam-js/commit/6696141d5f3c2347a33984cb3bad66d9b7e4dff9))
- Move the API reference to docs/api.md ([bc802b8](https://github.com/GMOD/bam-js/commit/bc802b8d04a76bedbec29b4fbd2c0b29b28ba2b5))

## [8.5.0](https://github.com/GMOD/bam-js/compare/v8.4.2...v8.5.0) (2026-08-11)

### Other Changes

- Optionally inflate chunks on a bgzf worker pool (#132) ([e7f9470](https://github.com/GMOD/bam-js/commit/e7f9470fc41729c2e7589f22ad10758f676d13b5))

## [8.4.2](https://github.com/GMOD/bam-js/compare/v8.4.1...v8.4.2) (2026-08-10)

## [8.4.1](https://github.com/GMOD/bam-js/compare/v8.4.0...v8.4.1) (2026-08-10)

### Chores

- Gate preversion on format:check, as CI does
- Gate preversion on typecheck too, as CI does
- Converge package.json on the shape its siblings use

### Other Changes

- Revert "chore: converge package.json" — the CHANGELOG prettier step ([ea726f0](https://github.com/GMOD/bam-js/commit/ea726f0731b0b289750125570f8468979634172e))

## [8.4.0](https://github.com/GMOD/bam-js/compare/v8.3.1...v8.4.0) (2026-08-10)

### Chores

- Require @gmod/shared-read-cache 1.5.0 for cacheBudget

### Documentation

- Two claims about the idle sweep that were not true

### Features

- CacheBudget, so several files can share one ceiling

## [8.3.1](https://github.com/GMOD/bam-js/compare/v8.3.0...v8.3.1) (2026-08-09)

### Bug Fixes

- Estimate the bytes a query reads, not the chunks it could need
- Bump @gmod/shared-read-cache to 1.4.4

### Documentation

- ADR 0016 — the cache does not grow, and LRU stays
- Two comments that stopped being true

### Refactoring

- The header and index parses are shared reads, not memos

## [8.3.0](https://github.com/GMOD/bam-js/compare/v8.2.0...v8.3.0) (2026-08-06)

### Bug Fixes

- HtsgetFile forwards the cache options to BamFile

## [8.2.0](https://github.com/GMOD/bam-js/compare/v8.1.0...v8.2.0) (2026-08-06)

### Performance Improvements

- Reclaim the chunk cache when nothing is using it

## [8.1.0](https://github.com/GMOD/bam-js/compare/v8.0.0...v8.1.0) (2026-08-06)

### Performance Improvements

- Size the chunk cache to hold several queries, not one

## [8.0.0](https://github.com/GMOD/bam-js/compare/v7.9.1...v8.0.0) (2026-08-06)

### Bug Fixes

- A bystander no longer inherits the getHeader owner's abort

### Chores

- Let npm publish stop auto-correcting repository.url
- Exempt our own packages from the release quarantine
- Bump pnpm/action-setup to v6.0.10
- Run the test suite as `pnpm test --run`

### Documentation

- ADR 0013 — the chunk cache stays on the lru eviction policy

### Refactoring

- Align the shared-read abort plumbing with @gmod/tabix
- **BREAKING** Use @gmod/shared-read-cache for the chunk cache

### Tests

- Wait on the parked header read instead of a tick
- Size the suite timeout to the work the tests do

## [7.9.1](https://github.com/GMOD/bam-js/compare/v7.9.0...v7.9.1) (2026-08-05)

### Bug Fixes

- Cancel a shared chunk read only once every waiter has aborted
- Do not let an already-aborted caller pin a shared chunk read
- Guard the already-aborted case in joinChunkRead as well
- A bystander no longer inherits the .bai parse owner's abort

### Chores

- Drop eslint-plugin-unicorn

### Documentation

- Re-check the `name` decode on real records, not synthetic buffers

### Performance Improvements

- Do not inflate or decode a chunk every caller has abandoned

### Styling

- Prettier, and correct two stale notes

## [7.9.0](https://github.com/GMOD/bam-js/compare/v7.8.2...v7.9.0) (2026-08-05)

### Bug Fixes

- Keep the CIGAR an unmapped record stores
- Stop losing records and throwing on legitimate queries

### Chores

- Type-check the tests too, and fix what that turned up

### Documentation

- Say why the CSI aux parse is dead code here
- Which cram-js decode optimizations transfer, and what the corpus said

### Features

- GetTagAlt resolves an alias pair in one pass over the tag block

### Performance Improvements

- Decode seq four bases at a time, build CIGAR without the throwaway

### Refactoring

- **BREAKING** Drop the Bytes type, which describes nothing

### Styling

- Format the tree with prettier and enforce it in CI

### Tests

- Compare every field samtools prints, not just read identity
- Let the alignment comparison read a file linearly
- Cover the index and htsget edge paths coverage found

## [7.8.2](https://github.com/GMOD/bam-js/compare/v7.8.1...v7.8.2) (2026-08-05)

### Bug Fixes

- Drop reads that end exactly where the query starts

### Chores

- Install samtools so the agreement suite actually runs

### Documentation

- Record why chunk merging stays, and why its gap is 65000
- ADR 0011 on keeping chunk merging behind a range cache
- Note that the P CIGAR op is not worth more test investment

### Tests

- Pin the CSI path against BAI, reads included
- Check every indexed BAM against samtools, and fix the P CIGAR op
- Walk only references that hold records, and share one file scan
- Keep the samtools comparison off the network
- Fail in CI when samtools is missing

## [7.8.1](https://github.com/GMOD/bam-js/compare/v7.8.0...v7.8.1) (2026-08-04)

### Bug Fixes

- Stop returning records twice when a query's chunks overlap

## [7.8.0](https://github.com/GMOD/bam-js/compare/v7.7.1...v7.8.0) (2026-08-04)

### Documentation

- Benchmark waves vs pool for ADR 0010

### Performance Improvements

- Stop reading a query's chunks once one lies past its range

### Tests

- Pin the shared empty linear index, and record the early-stop finding

## [7.7.1](https://github.com/GMOD/bam-js/compare/v7.7.0...v7.7.1) (2026-08-04)

### Bug Fixes

- Stop the packed linear index regressing many-scaffold assemblies

## [7.7.0](https://github.com/GMOD/bam-js/compare/v7.6.2...v7.7.0) (2026-08-04)

### Bug Fixes

- Keep colon-less SAM header fields (@CO) intact when parsing
- Bound the mate-chunk fan-out and dedupe it on the cache key

### Performance Improvements

- Pack the BAI linear index into typed arrays

## [7.6.2](https://github.com/GMOD/bam-js/compare/v7.6.1...v7.6.2) (2026-08-01)

### Bug Fixes

- Stop reading the whole BAM when the header read comes up short

### Chores

- Replace standard-changelog with git-cliff for changelog generation

### Documentation

- Correct and condense README
- Backfill CHANGELOG entries left empty since standard-changelog only picks up feat/fix/perf commits
- Mark breaking changes in the generated changelog

### Features

- Add a fetch option to HtsgetFile, and fix htsget-rs compatibility (#128)

## [7.6.1](https://github.com/GMOD/bam-js/compare/v7.6.0...v7.6.1) (2026-07-31)


### Performance Improvements

* find firstDataLine without allocating a VirtualOffset per index entry ([cd59ffc](https://github.com/GMOD/bam-js/commit/cd59ffc0305a9648f152427eaf7650418bf41b01))

# [7.6.0](https://github.com/GMOD/bam-js/compare/v7.5.0...v7.6.0) (2026-07-31)


### Performance Improvements

* fetch a query's chunks concurrently ([1c80139](https://github.com/GMOD/bam-js/commit/1c80139b4042860c295b691c7f60061e22988fce))
* pass BamRecord constructor args positionally ([dbd5491](https://github.com/GMOD/bam-js/commit/dbd5491e347d9ed4f320ae9aecc9f995092ff36b))
* share in-flight chunk reads between concurrent queries ([b4a7bf9](https://github.com/GMOD/bam-js/commit/b4a7bf9f122259f7d0e943402032d46cba2ffd86))
* skip the worker pool for single-chunk queries ([69f5cfd](https://github.com/GMOD/bam-js/commit/69f5cfd12b24768aca55cb2084229500fcef3bcd))

# [7.5.0](https://github.com/GMOD/bam-js/compare/v7.4.0...v7.5.0) (2026-07-25)


### Performance Improvements

* intern tag names and decode short Z/H tag values without TextDecoder ([420b491](https://github.com/GMOD/bam-js/commit/420b49126421df9bb9ced8dc4657b3f44ef3bb7a))
* keep every chunk a query parses cached, and filter in the caller ([bde84b1](https://github.com/GMOD/bam-js/commit/bde84b162d98b8372e2569cec97794208dbfd56f))


### BREAKING CHANGES

* BamOpts.filterBy is removed, along with the FilterBy and
TagFilter types and the applyFilters/filterReadFlag/filterTagValue
helpers. Apply filters to the records getRecordsForRange returns.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>

# [7.4.0](https://github.com/GMOD/bam-js/compare/v7.3.4...v7.4.0) (2026-07-25)


### Bug Fixes

* **record:** derive pair_orientation from mate position, not template_length ([59714fc](https://github.com/GMOD/bam-js/commit/59714fc2accf55feaf687e550bfb617c494162e1))


### Performance Improvements

* bound the parsed-chunk cache by decompressed bytes ([8e6aa19](https://github.com/GMOD/bam-js/commit/8e6aa1968c7acdd6845cbd2c61d90e1c18ea0768))
* key chunk cache on byte span only, apply filters on retrieval ([57b0fdd](https://github.com/GMOD/bam-js/commit/57b0fdd5173416919af6d65d11f6ae742c668d94))

## [7.3.4](https://github.com/GMOD/bam-js/compare/v7.3.3...v7.3.4) (2026-07-01)

- Dedupe BAM tag-value parsing between the full-tags path and single-tag lookups, dropping now-unused code

## [7.3.3](https://github.com/GMOD/bam-js/compare/v7.3.2...v7.3.3) (2026-06-25)


### Features

* tighten index byte-size estimate by clamping chunk ends to next block boundary ([49f51b4](https://github.com/GMOD/bam-js/commit/49f51b4bcb7a5cabcf8790a7eb13e22bc7ad3c6a))

## [7.3.2](https://github.com/GMOD/bam-js/compare/v7.3.1...v7.3.2) (2026-06-19)


### Features

* report .bai/.csi index download progress via onProgress ([bdf9176](https://github.com/GMOD/bam-js/commit/bdf917681184487111476077481b5e51390234c8))

## [7.3.1](https://github.com/GMOD/bam-js/compare/v7.3.0...v7.3.1) (2026-06-19)


### Bug Fixes

* don't forward onProgress to inner read in _readChunkFeatures ([8df2476](https://github.com/GMOD/bam-js/commit/8df2476dac9c457d74ecf30ab2a387f818b1c26a))

# [7.3.0](https://github.com/GMOD/bam-js/compare/v7.2.4...v7.3.0) (2026-06-18)


### Bug Fixes

* `hasRefSeq`, `lineCount`, and `blocksForRange` return empty/false results when called before the header is parsed ([d1312e0](https://github.com/GMOD/bam-js/commit/d1312e03c0020cfc7eefc4c11a5befe6ff757a1d))
* qual for unmapped reads, flags sign-extension, CG-tag guard; dedup tag parser ([909b160](https://github.com/GMOD/bam-js/commit/909b160385a23b200372dc0e7c6d4f9e208999ac))
* remove stale workflow query link from CI badge ([e38d9a7](https://github.com/GMOD/bam-js/commit/e38d9a74bcbb0301833d1846a1e3b2f3f092ba77))
* update CI badge to reference publish.yml workflow ([f2434df](https://github.com/GMOD/bam-js/commit/f2434dff1d1d4f85d5cf9ae14f420067d1bb1249))


### Features

* report download progress from getRecordsForRange via onProgress ([a23d634](https://github.com/GMOD/bam-js/commit/a23d634edfbaf90fc697e6d2dd6a1c7e8f03c30c))

## [7.2.4](https://github.com/GMOD/bam-js/compare/v7.2.3...v7.2.4) (2026-05-19)

- Broaden `BamRecord.toJSON`'s return type to `Record<string, unknown>` so subclasses can override it with their own serialized shape

## [7.2.3](https://github.com/GMOD/bam-js/compare/v7.2.2...v7.2.3) (2026-05-19)

- No functional change (CI workflow rename to restore npm OIDC trusted-publish trust)

## [7.2.2](https://github.com/GMOD/bam-js/compare/v7.2.1...v7.2.2) (2026-05-19)

- No functional change (CI workflow reorganization: merged publish into push workflow)

## [7.2.1](https://github.com/GMOD/bam-js/compare/v7.2.0...v7.2.1) (2026-05-19)

- Fix unbounded loop in `_readChunkFeatures` missing a bounds check against `dpositions.length`
- Memoize `HtsgetFile.getHeader` instead of re-fetching and re-parsing the header on every call

# [7.2.0](https://github.com/GMOD/bam-js/compare/v7.1.21...v7.2.0) (2026-05-18)

- Fix CSI `reg2bins` off-by-one/clamp bug that could miss or mis-scope overlapping bins for CSI-indexed queries
- Fix `BamRecord.toJSON`, which previously serialized almost nothing since `Object.keys()` can't see prototype getters
- Fix `optimizeChunks` mutating `Chunk` objects shared with the index's per-refId cache
- Fix BAI index parsing not passing `opts` (including the abort signal) to `filehandle.readFile`, unlike CSI which already honored it
- Refactor shared `blocksForRange`/parse/lineCount logic into a common `IndexFile` base class

## [7.1.21](https://github.com/GMOD/bam-js/compare/v7.1.20...v7.1.21) (2026-04-27)

- Share a single `DataView` across `BamRecord` fields and drop redundant field caching; decode string tags via `TextDecoder` instead of per-char concatenation
- Split CIGAR/length-on-ref computation into separate cached getters for clarity and speed

## [7.1.20](https://github.com/GMOD/bam-js/compare/v7.1.19...v7.1.20) (2026-03-28)

- No functional change (tooling migration: pnpm, TypeScript 6, ESM syntax, Node 24 publish workflow)

## [7.1.19](https://github.com/GMOD/bam-js/compare/v7.1.18...v7.1.19) (2026-03-04)

- Fix header parsing for BAM files with large reference-sequence tables: retry with a doubled read length instead of throwing when the initial buffer is too short

## [7.1.18](https://github.com/GMOD/bam-js/compare/v7.1.17...v7.1.18) (2026-03-04)

- Fix `estimatedBytesForRegions` to return zero, instead of mis-estimating, for unknown reference sequences

## [7.1.17](https://github.com/GMOD/bam-js/compare/v7.1.16...v7.1.17) (2026-02-14)

- Further optimize `pair_orientation` using a precomputed lookup table indexed by flag bits and insert-size sign

## [7.1.16](https://github.com/GMOD/bam-js/compare/v7.1.15...v7.1.16) (2026-02-14)

- Optimize `pair_orientation` by inlining flag bit checks instead of calling flag helper methods

## [7.1.15](https://github.com/GMOD/bam-js/compare/v7.1.14...v7.1.15) (2025-12-17)

- No functional change (dependency patch bump and import reordering only)

## [7.1.14](https://github.com/GMOD/bam-js/compare/v7.1.13...v7.1.14) (2025-12-17)

- Switch from `quick-lru` to `@jbrowse/quick-lru` for CommonJS compatibility

## [7.1.13](https://github.com/GMOD/bam-js/compare/v7.1.12...v7.1.13) (2025-12-17)

- Faster CIGAR reference-length calculation using a bitmask lookup instead of a per-op branch

## [7.1.12](https://github.com/GMOD/bam-js/compare/v7.1.11...v7.1.12) (2025-12-17)

- Add `getTag(name)`/`getTagRaw(name)` methods for looking up a single tag without parsing/caching the full tags object

## [7.1.11](https://github.com/GMOD/bam-js/compare/v7.1.10...v7.1.11) (2025-12-16)

- Add `filterBy` option (flagInclude/flagExclude/tagFilter) to `getRecordsForRange` to skip caching features that don't match
- Remove the `streamRecordsForRange` async generator API in favor of building results directly

## [7.1.10](https://github.com/GMOD/bam-js/compare/v7.1.9...v7.1.10) (2025-12-15)

- Cache `ref_id`/`start`/`end` field reads on `BamRecord` to avoid repeated `DataView` lookups
- Parse CIGAR into a `Uint32Array` when byte-aligned and large, plain array otherwise, based on benchmarking

## [7.1.9](https://github.com/GMOD/bam-js/compare/v7.1.8...v7.1.9) (2025-12-13)

- Allow `HtsgetFile` to accept a custom `recordClass`, matching `BamFile`

## [7.1.8](https://github.com/GMOD/bam-js/compare/v7.1.7...v7.1.8) (2025-12-13)

- Remove the `id` getter from `BamRecordLike`/`BamRecord`; internal pairing logic now uses `fileOffset` directly

## [7.1.7](https://github.com/GMOD/bam-js/compare/v7.1.6...v7.1.7) (2025-12-13)

- Change `BamRecord.id` from a numeric `fileOffset` to a stringified one, for use as a stable object/map key

## [7.1.6](https://github.com/GMOD/bam-js/compare/v7.1.5...v7.1.6) (2025-12-13)

- Add support for a custom `BamRecord` class: `BamFile` is now generic and accepts a `recordClass` constructor option

## [7.1.5](https://github.com/GMOD/bam-js/compare/v7.1.4...v7.1.5) (2025-12-13)

- Replace decorator-based getter caching with explicit per-instance cached fields for `flags`, `tags`, CIGAR, and `NUMERIC_MD`
- Avoid an unnecessary array copy in `NUMERIC_SEQ`

## [7.1.4](https://github.com/GMOD/bam-js/compare/v7.1.3...v7.1.4) (2025-12-13)

- Cache the `NUMERIC_MD` getter result per record
- Compare raw byte codes instead of `String.fromCharCode` strings when scanning for the MD tag

## [7.1.3](https://github.com/GMOD/bam-js/compare/v7.1.2...v7.1.3) (2025-12-12)

- Add `NUMERIC_MD` getter that reads the raw MD tag bytes directly without parsing the full tags object

## [7.1.2](https://github.com/GMOD/bam-js/compare/v7.1.1...v7.1.2) (2025-12-12)

- Add `estimatedBytesForRegions` to estimate bytes that would be fetched for a set of regions
- Optimize `optimizeChunks` and BAI/CSI `blocksForRange` chunk lookups

## [7.1.1](https://github.com/GMOD/bam-js/compare/v7.1.0...v7.1.1) (2025-12-12)

- Re-add chunk-based feature caching to `BamFile`, with overlapping cached chunks evicted on overlap
- Add `clearFeatureCache()`

# [7.1.0](https://github.com/GMOD/bam-js/compare/v7.0.6...v7.1.0) (2025-12-11)

- Convert to the WASM-based `@gmod/bgzf-filehandle`

## [7.0.6](https://github.com/GMOD/bam-js/compare/v7.0.5...v7.0.6) (2025-11-28)

- Remove a buggy chrId/min/max pre-filter in chunk feature parsing that could mis-filter or drop records

## [7.0.5](https://github.com/GMOD/bam-js/compare/v7.0.4...v7.0.5) (2025-11-27)

- Micro-optimize the CIGAR-consumes-reference check using bitwise shifts and a bitmask

## [7.0.4](https://github.com/GMOD/bam-js/compare/v7.0.3...v7.0.4) (2025-11-24)

- No functional change (patch bump of `@gmod/bgzf-filehandle`)

## [7.0.3](https://github.com/GMOD/bam-js/compare/v7.0.2...v7.0.3) (2025-11-24)

- No functional change (patch bump of `@gmod/bgzf-filehandle`)

## [7.0.2](https://github.com/GMOD/bam-js/compare/v7.0.1...v7.0.2) (2025-11-24)

- Return typed-array views directly over the record buffer for BAM tag arrays and CIGAR instead of copying, falling back to slice only when unaligned

## [7.0.1](https://github.com/GMOD/bam-js/compare/v7.0.0...v7.0.1) (2025-11-24)

- Added NUMERIC_SEQ to get the raw encoded seq array

# [7.0.0](https://github.com/GMOD/bam-js/compare/v6.1.1...v7.0.0) (2025-11-24)

- Introduced the idea of returning TypedArrays for different tag types
- Add `NUMERIC_CIGAR`, returning the raw underlying `Uint32Array` encoding of the CIGAR, alongside the string `CIGAR` getter
- Add a chrId/min/max pre-filter during chunk feature parsing to skip decoding out-of-range records

## [6.1.1](https://github.com/GMOD/bam-js/compare/v6.1.0...v6.1.1) (2025-10-02)

- Add `seqAt(idx)` to `BamRecord` for decoding a single base by index without building the full sequence string

# [6.1.0](https://github.com/GMOD/bam-js/compare/v6.0.4...v6.1.0) (2025-10-01)

- Add an LRU cache for decompressed BGZF blocks so repeated reads of the same block avoid re-inflating it

## [6.0.4](https://github.com/GMOD/bam-js/compare/v6.0.3...v6.0.4) (2025-05-26)

- No functional change (dependency bump of `@gmod/bgzf-filehandle`)

## [6.0.3](https://github.com/GMOD/bam-js/compare/v6.0.2...v6.0.3) (2025-05-13)

- No functional change (build script tweak only)

## [6.0.2](https://github.com/GMOD/bam-js/compare/v6.0.1...v6.0.2) (2025-04-30)

- No functional change (dependency patch bump)

## [6.0.1](https://github.com/GMOD/bam-js/compare/v6.0.0...v6.0.1) (2025-04-30)

- No functional change (dependency bump of `@gmod/bgzf-filehandle`)

# [6.0.0](https://github.com/GMOD/bam-js/compare/v5.0.7...v6.0.0) (2025-04-30)

- Switch to a pure ESM build alongside the CJS build
- Remove the `AbortablePromiseCache`-based per-chunk feature cache, decoding chunks directly instead

## [5.0.7](https://github.com/GMOD/bam-js/compare/v5.0.6...v5.0.7) (2025-03-11)

- Fix CSI index regression from the v5.0.6 lazy-loading refactor: the header-end-offset scan no longer collected virtual offsets from chunks

## [5.0.6](https://github.com/GMOD/bam-js/compare/v5.0.5...v5.0.6) (2025-02-28)

- Lazily parse per-chromosome index data in BAI/CSI instead of eagerly parsing the whole index up front, with an LRU cache of parsed entries

## [5.0.5](https://github.com/GMOD/bam-js/compare/v5.0.4...v5.0.5) (2024-12-18)

- Drop the `longfn` dependency, replacing it with a small inline 64-bit-from-bytes helper

## [5.0.4](https://github.com/GMOD/bam-js/compare/v5.0.2...v5.0.4) (2024-12-18)

- Replace `long.js` with the smaller `longfn` library for parsing 64-bit pseudo-bin line counts

## [5.0.3](https://github.com/GMOD/bam-js/compare/v5.0.2...v5.0.3) (2024-12-18)

- No corresponding git tag exists for this version; its changes, if any, are folded into v5.0.4 above

## [5.0.2](https://github.com/GMOD/bam-js/compare/v5.0.1...v5.0.2) (2024-12-17)

- No functional change (crc32 import fix to avoid pulling in a Buffer polyfill)

## [5.0.1](https://github.com/GMOD/bam-js/compare/v5.0.0...v5.0.1) (2024-12-12)

- Fix htsget data-URL decoding: replace non-standard `Uint8Array.fromBase64` with a `fetch()`-based base64 decode

# [5.0.0](https://github.com/GMOD/bam-js/compare/v4.0.1...v5.0.0) (2024-12-12)

- Migrate from Node `Buffer`/`generic-filehandle` to `generic-filehandle2`, `Uint8Array`, `DataView`, and `TextDecoder` throughout, for browser compatibility
- Bump `@gmod/bgzf-filehandle`

## [4.0.1](https://github.com/GMOD/bam-js/compare/v4.0.0...v4.0.1) (2024-11-12)

- Fix `pair_orientation` tag: now returns `undefined` instead of an empty string when a record is not part of a pair

# [4.0.0](https://github.com/GMOD/bam-js/compare/v3.0.3...v4.0.0) (2024-11-12)

- Build tag/attribute value getters (`qual`, `Z`/`H`/`B` array tags, CG tag) via arrays and `.join()` instead of string concatenation; drop the redundant `qualRaw` getter in favor of `qual`

## [3.0.3](https://github.com/GMOD/bam-js/compare/v3.0.0...v3.0.3) (2024-11-11)

- Fix BAI chunk objects being pushed as shared references into results instead of fresh `Chunk` instances, causing incorrect coverage rendering; re-applies the v3.0.1 fix that v3.0.2 had dropped

## [3.0.2](https://github.com/GMOD/bam-js/compare/v3.0.0...v3.0.2) (2024-11-11)

- republish v3.0.1 since it got tagged on a deleted branch
- Despite the name, this republish matches v3.0.0's code exactly and does not include the v3.0.1 fix below (that fix lands again in v3.0.3)

## [3.0.1](https://github.com/GMOD/bam-js/compare/v3.0.0...v3.0.1) (2024-11-11)

- Fix BAI `blocksForRange` pushing shared bin-chunk objects into results instead of fresh `Chunk` instances, avoiding downstream mutation bugs

# [3.0.0](https://github.com/GMOD/bam-js/compare/v2.0.4...v3.0.0) (2024-11-07)

- Refactor `BamRecord` from a lazy-caching `get(field)` model to plain computed getters reading directly off the byte buffer
- Drop the `long` package dependency, using native `BigInt64` reads instead

## [2.0.4](https://github.com/GMOD/bam-js/compare/v2.0.3...v2.0.4) (2024-08-09)

- Switch from `buffer-crc32` to `crc` for crc32 calculation

## [2.0.3](https://github.com/GMOD/bam-js/compare/v2.0.2...v2.0.3) (2024-07-23)

### Reverts

- Revert "Migrate to eslint9"
  ([65adcbb](https://github.com/GMOD/bam-js/commit/65adcbb2793243659682d30694f8604d241a5337))
- Revert "Run format"
  ([2a02535](https://github.com/GMOD/bam-js/commit/2a02535db4df80f245232522cdba771cbf5ea214))

## [2.0.2](https://github.com/GMOD/bam-js/compare/v2.0.1...v2.0.2) (2024-02-21)

- Update typescript-eslint config and related fixes

## [2.0.1](https://github.com/GMOD/bam-js/compare/v2.0.0...v2.0.1) (2024-2-20)

- Update to buffer-crc32 1.0.0
- Fix BAM header parsing of refNames containing a :

# [2.0.0](https://github.com/GMOD/bam-js/compare/v1.1.18...v2.0.0) (2023-06-08)

### Features

- explicit buffer import ([#98](https://github.com/GMOD/bam-js/issues/98))
  ([66de9f4](https://github.com/GMOD/bam-js/commit/66de9f4ce30e3ff647d5297f093695e92ec9227c))

* Add explicit buffer import
* Remove cross-fetch and object.entries polyfills
* Improve typescripting
* Remove chunkSizeLimit and fetchSizeLimit

## [1.1.18](https://github.com/GMOD/bam-js/compare/v1.1.17...v1.1.18) (2022-12-17)

- Use es2015 for nodejs build

## [1.1.17](https://github.com/GMOD/bam-js/compare/v1.1.16...v1.1.17) (2022-07-18)

- Bump devDeps and generic-filehandle to 3.0.0

## [1.1.16](https://github.com/GMOD/bam-js/compare/v1.1.15...v1.1.16) (2022-03-30)

- Add src directory for better source maps

## [1.1.15](https://github.com/GMOD/bam-js/compare/v1.1.14...v1.1.15) (2022-03-18)

- Fix for htsget failing with message 'input must be buffer, number, or string,
  received object'
- Speed improvement by caching chunks of features

## [1.1.14](https://github.com/GMOD/bam-js/compare/v1.1.13...v1.1.14) (2022-03-14)

- Fix seq function for corner case

## [1.1.13](https://github.com/GMOD/bam-js/compare/v1.1.12...v1.1.13) (2022-02-25)

- Optimize qual and sequence string record functions for less GC pressure

<a name="1.1.12"></a>

## [1.1.12](https://github.com/GMOD/bam-js/compare/v1.1.11...v1.1.12) (2022-02-17)

- Add blocksForRange method to BamFile class to help stats estimation in JBrowse
  2

<a name="1.1.11"></a>

## [1.1.11](https://github.com/GMOD/bam-js/compare/v1.1.10...v1.1.11) (2022-01-26)

- Cache setup of index file parsing

<a name="1.1.10"></a>

## [1.1.10](https://github.com/GMOD/bam-js/compare/v1.1.9...v1.1.10) (2022-01-18)

- Make \_refID and flags public fields
- Small internal changes to the handling of opts

<a name="1.1.9"></a>

## [1.1.9](https://github.com/GMOD/bam-js/compare/v1.1.8...v1.1.9) (2021-12-14)

- Add ESM module export in package.json (smaller bundle size for consumers)
- Cache BAI readFile result for compatibility with node.js native filehandles
  (which otherwise fail if re-reading the filehandle twice)

<a name="1.1.8"></a>

## [1.1.8](https://github.com/GMOD/bam-js/compare/v1.1.7...v1.1.8) (2021-05-21)

- Fix types for yieldThreadTime

<a name="1.1.7"></a>

## [1.1.7](https://github.com/GMOD/bam-js/compare/v1.1.6...v1.1.7) (2021-05-21)

- New param yieldThreadTime to constructor to yield while processing

<a name="1.1.6"></a>

## [1.1.6](https://github.com/GMOD/bam-js/compare/v1.1.5...v1.1.6) (2021-02-20)

- Add qualRaw function on records for getting raw qual score array instead of
  string

<a name="1.1.5"></a>

## [1.1.5](https://github.com/GMOD/bam-js/compare/v1.1.4...v1.1.5) (2020-12-11)

- Allow getHeaderText to accept cancellation options

<a name="1.1.4"></a>

## [1.1.4](https://github.com/GMOD/bam-js/compare/v1.1.3...v1.1.4) (2020-12-11)

- Add canMergeBlocks to CSI code (already existed in BAI)
- Add suggestion from @jrobinso about reg2bins modification for memory saving
  (Thanks!)
- Add getHeaderText() method for getting a text string of the header data

<a name="1.1.3"></a>

## [1.1.3](https://github.com/GMOD/bam-js/compare/v1.1.2...v1.1.3) (2020-10-29)

- Fix usage of feature.get('seq'), was using feature.getReadBases before this

<a name="1.1.2"></a>

## [1.1.2](https://github.com/GMOD/bam-js/compare/v1.1.1...v1.1.2) (2020-10-02)

- Fix signedness in BAM tags (#65)
- Remove unused seq_reverse_complemented tag from \_tags()

<a name="1.1.1"></a>

## [1.1.1](https://github.com/GMOD/bam-js/compare/v1.1.0...v1.1.1) (2020-09-20)

- Remove JBrowse specific results from tags

<a name="1.1.0"></a>

# [1.1.0](https://github.com/GMOD/bam-js/compare/v1.0.42...v1.1.0) (2020-08-28)

- Add support for the CG tag for long CIGAR strings

<a name="1.0.42"></a>

## [1.0.42](https://github.com/GMOD/bam-js/compare/v1.0.41...v1.0.42) (2020-08-19)

- Small bugfix for Htsget specifically

<a name="1.0.41"></a>

## [1.0.41](https://github.com/GMOD/bam-js/compare/v1.0.40...v1.0.41) (2020-08-19)

- Add an `HtsgetFile` class for fetching BAM data from htsget servers, plus
  an example
- Support opts object to getHeader allowing things like auth headers to be
  passed right off the bat

<a name="1.0.40"></a>

## [1.0.40](https://github.com/GMOD/bam-js/compare/v1.0.39...v1.0.40) (2020-07-30)

- Use the `postversion` hook instead of `postpublish` for pushing tags

<a name="1.0.39"></a>

## [1.0.39](https://github.com/GMOD/bam-js/compare/v1.0.38...v1.0.39) (2020-07-30)

- Don't use origin master in the follow-tags postpublish command for cleaner
  version publishing

<a name="1.0.38"></a>

## [1.0.38](https://github.com/GMOD/bam-js/compare/v1.0.37...v1.0.38) (2020-07-30)

- Direct construction of qual/seq toString
- Improve performance of the uniqueID calculation for pathological cases where
  there are tons of bins

<a name="1.0.37"></a>

## [1.0.37](https://github.com/GMOD/bam-js/compare/v1.0.36...v1.0.37) (2020-06-06)

- Typescript only release: export BamRecord types

<a name="1.0.36"></a>

## [1.0.36](https://github.com/GMOD/bam-js/compare/v1.0.35...v1.0.36) (2020-03-05)

- Adds a shortcut to stop parsing chunks after a record is detected to be
  outside the requested range while decoding

<a name="1.0.35"></a>

## [1.0.35](https://github.com/GMOD/bam-js/compare/v1.0.34...v1.0.35) (2020-02-04)

- Update scheme used to calculate unique fileOffset based IDs using
  @gmod/bgzf-filehandle updates

<a name="1.0.34"></a>

## [1.0.34](https://github.com/GMOD/bam-js/compare/v1.0.33...v1.0.34) (2020-01-24)

- Small fix for using id() instead of .get('id') for weird SAM records
  containing ID field

<a name="1.0.33"></a>

## [1.0.33](https://github.com/GMOD/bam-js/compare/v1.0.32...v1.0.33) (2020-01-24)

- Perform decoding of entire chunk up front to aid caching, reverts change in
  1.0.29

<a name="1.0.32"></a>

## [1.0.32](https://github.com/GMOD/bam-js/compare/v1.0.31...v1.0.32) (2019-11-16)

- Add a speed improvement for long reads by pre-allocating sequence/quality
  scores array

<a name="1.0.31"></a>

## [1.0.31](https://github.com/GMOD/bam-js/compare/v1.0.30...v1.0.31) (2019-11-07)

- Fix example of the "ID" field failing to return the right data

<a name="1.0.30"></a>

## [1.0.30](https://github.com/GMOD/bam-js/compare/v1.0.29...v1.0.30) (2019-11-07)

- Add fix that was causing the parser to not return all tags from the \_tags API

<a name="1.0.29"></a>

## [1.0.29](https://github.com/GMOD/bam-js/compare/v1.0.28...v1.0.29) (2019-10-31)

- Decoding of the BAM records at time of use instead of entire chunk decoded up
  front
- Alternate chunk merging strategy inspired by igv.js code

<a name="1.0.28"></a>

## [1.0.28](https://github.com/GMOD/bam-js/compare/v1.0.27...v1.0.28) (2019-10-29)

- Add CSI index block merging
- Change unique ID generator to be smaller numeric IDs

<a name="1.0.27"></a>

## [1.0.27](https://github.com/GMOD/bam-js/compare/v1.0.26...v1.0.27) (2019-10-10)

- Make feature IDs become generated based relative to the exact bgzip block
- Increase default fetchSizeLimit and chunkSizeLimit, and fix a potential
  error when concatenating large arrays of chunks (#45)

<a name="1.0.26"></a>

## [1.0.26](https://github.com/GMOD/bam-js/compare/v1.0.25...v1.0.26) (2019-10-01)

- Restore issue with getRecordsForRange not returning all features (#44)
- Fix compatibility with electron (#43)
- Fix usage of feature.get('seq')

<a name="1.0.25"></a>

## [1.0.25](https://github.com/GMOD/bam-js/compare/v1.0.24...v1.0.25) (2019-09-29)

- Fixed some typescript typings

<a name="1.0.24"></a>

## [1.0.24](https://github.com/GMOD/bam-js/compare/v1.0.22...v1.0.24) (2019-09-27)

- Added typescript typings
- Add a `streamRecordsForRange` API that streams results using async iteration
- Fix a bug affecting pairing reads across chromosomes
- Make CSI indexes throw an error for indexCov since CSI does not support it
- Fix indexCov bugs and remove indexCovTotal

<a name="1.0.23"></a>

## [1.0.22](https://github.com/GMOD/bam-js/compare/v1.0.20...v1.0.22) (2019-09-27)

- Added typescript typings
- Botched release, was removed from npm

<a name="1.0.22"></a>

## [1.0.22](https://github.com/GMOD/bam-js/compare/v1.0.20...v1.0.22) (2019-09-03)

- Fixed issue with features having different IDs across different chunks (#36)

<a name="1.0.21"></a>

## [1.0.21](https://github.com/GMOD/bam-js/compare/v1.0.20...v1.0.21) (2019-08-06)

- Add a fix for the small chunk unpacking re-seeking in the same bgzf block
  repeatedly (#35)

<a name="1.0.20"></a>

## [1.0.20](https://github.com/GMOD/bam-js/compare/v1.0.19...v1.0.20) (2019-06-06)

- Added a method for smaller chunk unpacking, by modifying the header parsing to
  return smaller chunks and the bgzf unzipping to respect chunk boundaries (#30)
- Use fileOffset as bam feature ID which previously was crc32 of the BAM buffer
  which consequently speeds up processing and allows exact duplicate features

## [1.0.19](https://github.com/GMOD/bam-js/compare/v1.0.18...v1.0.19) (2019-05-30)

- Added lineCount and hasRefSeq functions to BamFile, each accepting a string
  seqName
- Fixed aborting on index retrieval code

## [1.0.18](https://github.com/GMOD/bam-js/compare/v1.0.17...v1.0.18) (2019-05-01)

- Bump generic-filehandle to 1.0.9 to fix error with using native fetch (global
  fetch needed to be bound)
- Bump abortable-promise-cache to 1.0.1 version to fix error with using native
  fetch and abort signals

## [1.0.17](https://github.com/GMOD/bam-js/compare/v1.0.16...v1.0.17) (2019-04-28)

- Fix wrong number of arguments being passed to the readRefSeqs file read()
  invocation resulting in bad range requests

## [1.0.16](https://github.com/GMOD/bam-js/compare/v1.0.15...v1.0.16) (2019-04-28)

- Added indexCov algorithm to retrieve approximate coverage of the BAM inferred
  from the size of the BAI linear index bins
- Fixed abortSignal on read() calls
- Updated API to allow bamUrl/baiUrl/csiUrl

## [1.0.15](https://github.com/GMOD/bam-js/compare/v1.0.14...v1.0.15) (2019-04-04)

- Added check for too large of chromosomes in the bai bins
- Added aborting support (thanks @rbuels)
- Refactored index file class

<a name="1.0.14"></a>

## [1.0.14](https://github.com/GMOD/bam-js/compare/v1.0.13...v1.0.14) (2019-01-04)

- Add hasRefSeq for CSI indexes

<a name="1.0.13"></a>

## [1.0.13](https://github.com/GMOD/bam-js/compare/v1.0.12...v1.0.13) (2018-12-25)

- Use ascii decoding for read names
- Fix error with large BAM headers with many refseqs

<a name="1.0.12"></a>

## [1.0.12](https://github.com/GMOD/bam-js/compare/v1.0.11...v1.0.12) (2018-11-25)

- Faster viewAsPairs operation

<a name="1.0.11"></a>

## [1.0.11](https://github.com/GMOD/bam-js/compare/v1.0.10...v1.0.11) (2018-11-23)

- Fix for ie11

<a name="1.0.10"></a>

## [1.0.10](https://github.com/GMOD/bam-js/compare/v1.0.9...v1.0.10) (2018-11-18)

- Add a maxInsertSize parameter to getRecordsForRange

<a name="1.0.9"></a>

## [1.0.9](https://github.com/GMOD/bam-js/compare/v1.0.8...v1.0.9) (2018-11-16)

- Allow bases other than ACGT to be decoded
- Make viewAsPairs only resolve pairs on given refSeq unless pairAcrossChr is
  enabled for query

<a name="1.0.8"></a>

## [1.0.8](https://github.com/GMOD/bam-js/compare/v1.0.7...v1.0.8) (2018-10-31)

- Add getPairOrientation for reads

<a name="1.0.7"></a>

## [1.0.7](https://github.com/GMOD/bam-js/compare/v1.0.6...v1.0.7) (2018-10-19)

- Re-release of 1.0.6 due to build machinery error

<a name="1.0.6"></a>

## [1.0.6](https://github.com/GMOD/bam-js/compare/v1.0.5...v1.0.6) (2018-10-19)

- Add bugfix for where bytes for an invalid request returns 0 resulting in pako
  unzip errors

<a name="1.0.5"></a>

## [1.0.5](https://github.com/GMOD/bam-js/compare/v1.0.4...v1.0.5) (2018-10-16)

- Add a bugfix for pairing reads related to adding duplicate records to results

<a name="1.0.4"></a>

## [1.0.4](https://github.com/GMOD/bam-js/compare/v1.0.3...v1.0.4) (2018-10-13)

- Support pairing reads
- Fix pseudobin parsing containing feature count on certain BAM files

<a name="1.0.3"></a>

## [1.0.3](https://github.com/GMOD/bam-js/compare/v1.0.2...v1.0.3) (2018-09-25)

- Remove @gmod/tabix dependency

<a name="1.0.2"></a>

## [1.0.2](https://github.com/GMOD/bam-js/compare/v1.0.1...v1.0.2) (2018-09-25)

- Fix CSI indexing code

<a name="1.0.1"></a>

## [1.0.1](https://github.com/GMOD/bam-js/compare/v1.0.0...v1.0.1) (2018-09-24)

- Rename hasDataForReferenceSequence to hasRefSeq

<a name="1.0.0"></a>

# 1.0.0 (2018-09-24)

- Initial implementation of BAM parsing code
