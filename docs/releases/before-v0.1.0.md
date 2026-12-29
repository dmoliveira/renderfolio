# From the first two previews to v0.1.0

The first gallery opened with [a mechanical watch](https://github.com/dmoliveira/renderfolio/blob/4914701ef0e5a59d01f05b13dc135f3f7f9783ea/public/runs/001/terra/01/preview.jpg) and [a tropical island](https://github.com/dmoliveira/renderfolio/blob/4914701ef0e5a59d01f05b13dc135f3f7f9783ea/public/runs/002/terra/01/preview.jpg). Both were Terra submissions. Within two days the project had a library of 893 prompts and 295 complete four-model comparisons.

This retrospective follows all 24 commits through the [first release](v0.1.0.md). Each link opens the original commit. Dates are UTC in December 2026. The counts come from the catalog and progress files at that revision.

## December 25 · The first 15 prompts

Entries include failed and missing attempts. The **browser** column counts results from any provider with a file and zero recorded browser errors. By 03:42 the three prompts had 21 entries. Three had no file and three had browser errors. The original comparisons kept these records visible in the history.

| UTC | Commit | Prompts | Entries | Browser | What changed |
| --- | --- | ---: | ---: | ---: | --- |
| 03:22 | [4914701](https://github.com/dmoliveira/renderfolio/commit/4914701ef0e5a59d01f05b13dc135f3f7f9783ea) | 3 | 2 | 2 | Terra produced the first two previews, a mechanical watch and a tropical island. |
| 03:27 | [ceafa82](https://github.com/dmoliveira/renderfolio/commit/ceafa827e9c818adb65f86733161f592c4e01f79) | 3 | 13 | 7 | Added API cost estimates, token counts, runtime diagnostics and records for quota interruptions. |
| 03:29 | [1f3d927](https://github.com/dmoliveira/renderfolio/commit/1f3d927f226ab681c49ee5ccd930e76be6edcdce) | 3 | 15 | 9 | Added totals by model, sorting, iteration history and the last observed save time. |
| 03:34 | [fa7d3d9](https://github.com/dmoliveira/renderfolio/commit/fa7d3d996e5d970cdc49426de05d13600ad79c63) | 3 | 17 | 11 | Documented seven watch attempts with screenshots and links. |
| 03:42 | [26a7e1e](https://github.com/dmoliveira/renderfolio/commit/26a7e1e1dd7cb298035ccace4274df1808c14afd) | 3 | 21 | 15 | Recorded seven models on each of the original three prompts. |
| 03:49 | [2b873c2](https://github.com/dmoliveira/renderfolio/commit/2b873c2bedc419e1f2a2f172276074a882e72b68) | 3 | 21 | 15 | Added GPT presets, translucent model labels and fullscreen navigation. |
| 03:57 | [b0bb63d](https://github.com/dmoliveira/renderfolio/commit/b0bb63d11a887abe232118f5cdcf046af44876e5) | 6 | 30 | 24 | Added nine five-minute xhigh entries for Neon Stack, Echo Chamber and Polarity Rush. |
| 04:05 | [9079532](https://github.com/dmoliveira/renderfolio/commit/9079532a316935a189c23b0577327de01398f383) | 6 | 30 | 24 | Put the GPT family in capacity order. Viewer shortcuts in games now require Shift. |
| 04:19 | [030efc2](https://github.com/dmoliveira/renderfolio/commit/030efc28a8a191fcb4d41f837da14f1ad0eab948) | 9 | 39 | 33 | Added nine entries for Mirror Heist, Tether Trouble and Moonshot. |
| 04:42 | [f3178c1](https://github.com/dmoliveira/renderfolio/commit/f3178c11a5ad8b913563b8bce985d37cf0faa1cd) | 14 | 54 | 48 | Added class and subclass filters and 15 interpretations of five landmarks. |
| 04:58 | [d2eeb66](https://github.com/dmoliveira/renderfolio/commit/d2eeb667cb15f11ac2860d352f8166001a37c7a9) | 15 | 57 | 51 | Archived three Vesper and the Hollow Bell games with the shared forest sheet. |
| 05:11 | [64a4c32](https://github.com/dmoliveira/renderfolio/commit/64a4c32ee3d41cc86ce87953622bfb03c2aa7f68) | 15 | 59 | 53 | Added Qwen4 35B to the watch and island comparisons. |
| 05:36 | [7f0782f](https://github.com/dmoliveira/renderfolio/commit/7f0782f37b1d88aef574ee7e3b2ff3b23c4fa7cb) | 15 | 62 | 56 | Added three Qwen games with reasoning and review settings. |
| 05:47 | [ec08bd9](https://github.com/dmoliveira/renderfolio/commit/ec08bd9905c9e03a5a2bfdc97e8029e533072b1f) | 15 | 62 | 56 | Distinguished drafts from revisions and accounted for both requests. |
| 06:05 | [93ee213](https://github.com/dmoliveira/renderfolio/commit/93ee2137b29f4877ef85bb714412f1fcf4ad406c) | 15 | 62 | 56 | Added comparisons of reasoning and browser feedback under matched conditions. |
| 07:46 | [f80dbb4](https://github.com/dmoliveira/renderfolio/commit/f80dbb4e4d20647a285fd02e3ff64a720cb5b54d) | 15 | 68 | 62 | Archived six additional Qwen entries, including two more island iterations. |

## December 26 · Four-model benchmark

**Verified** counts first-iteration results from Luna, Terra, Sol and Astra. A **set** requires all four on the same prompt. Each catalog in this table also has 20 entries outside that count. Fourteen of those had passed their browser check.

| UTC | Commit | Entries | Verified | Sets | Held | What changed |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 01:43 | [412257e](https://github.com/dmoliveira/renderfolio/commit/412257e988bee977040c641c8feddbe0c1a6281d) | 219 | 199 | 45 | 5 | Expanded to 893 prompts and began tracking the four-model comparison separately. |
| 02:02 | [204102b](https://github.com/dmoliveira/renderfolio/commit/204102be2d1d39bb9b98561d7c007406c25da4d0) | 282 | 262 | 62 | 3 | Added offline replay, prompt packs, matched measurements and 63 new verified results. |
| 02:18 | [130f37a](https://github.com/dmoliveira/renderfolio/commit/130f37a493b70d770d042e81a8027b05249acb37) | 345 | 325 | 79 | 0 | Linked inputs to their prompts and published per-model measurements. |
| 03:05 | [e500177](https://github.com/dmoliveira/renderfolio/commit/e50017786180e2126b8a7cb487797ff81303aaa3) | 498 | 478 | 118 | 0 | Added palette choices, quick previews, touch controls and draggable comparisons. |
| 03:57 | [0d25fb5](https://github.com/dmoliveira/renderfolio/commit/0d25fb5d1581b6b24352f48d12dd18934d94b5d9) | 657 | 637 | 154 | 1 | Preserved the order of blind comparisons. |
| 04:40 | [b62e267](https://github.com/dmoliveira/renderfolio/commit/b62e2677cf2b76d0b70db951222374798cbb82fc) | 817 | 797 | 197 | 1 | Separated first attempts at the five-minute limit. |
| 06:00 | [79e0e9e](https://github.com/dmoliveira/renderfolio/commit/79e0e9efe09515f1a9888e15063c75120836a2e1) | 1,082 | 1,062 | 262 | 2 | Added recovery for interrupted downloads. |
| 06:41 | [7688eb7](https://github.com/dmoliveira/renderfolio/commit/7688eb7f10837b72e93557491878eddbcb095877) | 1,211 | 1,191 | 295 | 1 | Published v0.1.0 with 295 complete sets and paused the benchmark. |

[Continue to v0.2.0](v0.1.0-to-v0.2.0.md) · [All release notes](README.md)
