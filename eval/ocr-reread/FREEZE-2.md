# FREEZE 2 (ocr-reread run 2)

Frozen 2026-11-28T15:24:58Z, before the fresh pages were OCRed or read. sha256:
- `native/the-fold/ocr-reread.mjs` a85ef33cd83d840d0301c72de5d8911dc76cbec64e42c76a3abe5cd9e05c10e8
- `eval/ocr-reread/measure2.mjs` aa32ba9340480909a4becb68d1b5d4eb0170a59fdae71a7b214c91d31ae88edf
- `eval/ocr-reread/build-region-prior.mjs` edc86f488c02f0cba14502459ba17be528e91708f992ee429033104ce4cfa0cf
- `eval/ocr-reread/build-pairs.mjs` b056f5ba90f43a97b0cc88ed65061b6f16c056c5ae5fc595294dd15560465792
- `eval/ocr-reread/channel-tesseract-dev.json` 7695778b00b0cf690d2acbfec28a37828e6820508a3a3be59f01c12a53873701
- `eval/ocr-reread/fitted-run2.json` 5fa4e5a058010b45570f758f271e68d5c13bfbcdcc26c0e191f526fca5c44b2c
- `eval/ocr-reread/PREREG-2.md` 3453534feaaf7df4eefa3d80313562ad6bc8c552db29ae547c1ea62fcfef68d5
- regional prior (not committed: counts from third parties' text; 38 documents, 228,515 tokens, 13,902 forms, 13,850 contexts) bcf6590772f2fe69b94c1ad8e4c6818683bc640e0170218d905aaf78159ab6f1

Development fit (IN SAMPLE, not a result; 86 page readings, 2,555 wrong before; perr 0.0759): KEEP fixed 129 broken 0 · KEEP+REGION 232/2 · KEEP+EXPECT 185/26 · KEEP+REGION+EXPECT 555/29 · FULL 528/33 · BASE 519/234. Every arm's margin fitted to 0, the edge of its grid (0..8): a negative margin was not tried.

Deviations before the run: the first fit of run 2 was stopped unfinished (too slow); the candidate search is now done once over the largest vocabulary and filtered per arm (`vocab.reach`), which does not change any arm's candidates. The organ changed after PREREG-2's stamp for that reason only, before any fresh page was read.
