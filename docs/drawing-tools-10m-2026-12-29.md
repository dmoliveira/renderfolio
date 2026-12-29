# Drawing tools under two time limits

**Vector Workshop** · [5 minutes](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) · [10 minutes](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202)

**Visual Physics Editor** · [5 minutes](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) · [10 minutes](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202)

## Conditions

Each model received the original [vector](../prompts/086.md) or [physics](../prompts/119.md) brief at xhigh in a fresh folder. The shared [five-minute](../prompts/benchmark.md) and [ten-minute](../prompts/benchmark-10m.md) rules differ only in the time allowance. Every model used the same pinned runtime and worked independently. No earlier answer, test result or hint went into a new attempt.

The second iteration used Codex CLI 0.180.0 with four simultaneous workers per prompt. The four launch timestamps span 22 ms for the vector task and 83 ms for physics, rounded up. Both groups used the recorded busy-host override on an 18-core Mac. Their elapsed times stay in the log and are excluded from matched speed comparisons. The original runs predate some of the host measurements. Different load, retries, early finishes and partial usage prevent a causal estimate of how much the extra time helped.

Last save uses the modification time of the final HTML file relative to launch. The recorder can stay open after this write while the model checks its work or completes a response.

## Reported output from the displayed submissions

The first iteration remains intact. Luna's first three attempts on each brief are held. The attempt tables include failures and the reported usage of every attempt.

| Model | Prompt | 5 min attempts | 5 min display | 10 min attempts | 10 min display |
| --- | --- | ---: | --- | ---: | --- |
| GPT-6 Luna | Vector Workshop | 3 | Held | 1 | [25,321 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/luna/02) |
| GPT-6 Luna | Visual Physics Editor | 3 | Held | 1 | [25,754 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/luna/02) |
| GPT-6.1 Terra | Vector Workshop | 2 | [10,100 output tokens](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201&detail=086/terra/01) | 1 | [13,533 output tokens](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/terra/02) |
| GPT-6.1 Terra | Visual Physics Editor | 1 | [9,659 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201&detail=119/terra/01) | 1 | [10,868 output tokens](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/terra/02) |
| GPT-6.2 Sol | Vector Workshop | 1 | [4,629 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201&detail=086/sol/01) | 1 | [18,287 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/sol/02) |
| GPT-6.2 Sol | Visual Physics Editor | 1 | [8,208 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201&detail=119/sol/01) | 1 | [18,327 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/sol/02) |
| GPT-6.3 Astra | Vector Workshop | 2 | [11,835 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201&detail=086/astra/01) | 1 | [18,319 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/astra/02) |
| GPT-6.3 Astra | Visual Physics Editor | 1 | [7,351 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201&detail=119/astra/01) | 1 | [16,712 output tokens †](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/astra/02) |

† Usage was still updating when the time limit expired. Each link opens the exact submission and its conditions.

## Ten-minute totals across both tasks

| Model | Input | Output | Reasoning within output | Usage updates | API estimate | Partial reports |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 801,814 | 51,075 | 14,059 | 25 | $0.0412 | 2 of 2 |
| GPT-6.1 Terra | 586,840 | 24,401 | 5,013 | 22 | $0.2006 | 0 of 2 |
| GPT-6.2 Sol | 1,669,105 | 36,614 | 4,482 | 51 | $0.6561 | 2 of 2 |
| GPT-6.3 Astra | 988,544 | 35,031 | 4,842 | 36 | $2.3618 | 2 of 2 |

Terra ended both turns before the deadline. The other three models saved working HTML but were still active at the cutoff. The counts for those six attempts can miss a final request. Each model received one user instruction per task. Usage updates approximate model requests within that turn. Two tools can pass the same interaction checks with different numbers of updates. These totals alone cannot establish which is more efficient.

## What worked in Chromium

### Vector Workshop

| Model | Limit | Two layers | Subtract | Undo | Union | Move point | Undo point |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [GPT-6 Luna](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/luna/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.1 Terra](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201&detail=086/terra/01) | 5 min | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.1 Terra](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/terra/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.2 Sol](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201&detail=086/sol/01) | 5 min | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.2 Sol](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/sol/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.3 Astra](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201&detail=086/astra/01) | 5 min | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.3 Astra](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&detail=086/astra/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass |

In the ten-minute trial all four editors passed all six vector checks. Luna's sun and layered hills, Sol's toucan and Astra's ringed planet start with more complex artwork than the test shapes. Terra opens with a square, a circle and a triangle. Select two of Terra's shapes to try subtraction right away. In Luna, the subtraction control is labeled **Minus**.

For a direct comparison, use two overlapping rectangles and watch the layer count. Subtract should leave an L shape. Undo should restore both layers. Union should produce one outline. Dragging its upper-left point should move just that corner, and the next undo should bring it back.

All three published five-minute editors also passed. Sol's two attempts illustrate why output length alone can be misleading. The usage reports show 4,629 and 18,287 output tokens, nearly a fourfold difference. Both completed the same rectangle sequence. Both token counts are partial, and the exercise leaves curved shapes and very complex paths untested.

### Visual Physics Editor

| Model | Limit | Draw | Connect | Motion | Pause | Reset | Add box | Reset after edit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [GPT-6 Luna](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/luna/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.1 Terra](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201&detail=119/terra/01) | 5 min | Pass | Pass | Pass | Pass | Pass | Pass | Failed |
| [GPT-6.1 Terra](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/terra/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass | Failed |
| [GPT-6.2 Sol](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201&detail=119/sol/01) | 5 min | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.2 Sol](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/sol/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.3 Astra](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201&detail=119/astra/01) | 5 min | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| [GPT-6.3 Astra](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&detail=119/astra/02) | 10 min | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

All seven physics editors let the test draw two boxes, make a visible connection, run the scene, pause it and restore the initial view. The test then ran the scene again and added a third box while paused.

Both Terra versions kept the extra box after Reset. The five-minute version lifted the original pair back to their starting height. The ten-minute version left the connected pair on the floor. Luna's ten-minute version and both versions from Sol and Astra returned to the original pair without the third box. These observations refer to the tested drawing sequence. The editors remain available so you can try other arrangements.

## Replaying the interactions

[Replay instructions](reproducing.md#replay-the-drawing-tools) · [Controls and gestures](../scripts/drawing-replay.mjs) · [Measurement code](../scripts/drawing-metrics.mjs)

The checks use the published source, a 960 × 540 viewport, real pointer and keyboard events, and the editor's own controls. **Pass** means the expected visible change was measured. **Failed** indicates a persistent mismatch after a confirmed edit and a working simple reset. **Open** means the check could not confirm it. An open check can reflect the interface, the measurement, or the submission itself. The tests do not score artistic quality or prove general correctness.

For vectors, draw two overlapping rectangles, subtract, undo, combine, move a corner and undo again. Count layers relative to the starting scene. Compare 11 × 11 pixel samples in the two outer regions, the overlap and the edited corner. The outer samples and the intersection lie on the same horizontal line to keep the probes clear of the moving edge. An RGB distance above 25 from the starting background indicates a filled region. Below 12 indicates a match. Sol's original editor keeps the starter artwork, so its rectangles use clear space beside the flower.

For physics, draw two boxes, use the available connection tool and run the scene. Pause it, wait and reset. Run it again, pause, draw a third box and reset a second time. Compare a fixed crop of each canvas at 144 × 81 pixels. Mean absolute RGB differences use a 0–255 scale. Drawing and editing require a change above 1. The visible link threshold is 0.15. Motion must exceed 1.5 and four times the drift while paused. A hold or reset requires a difference below 0.35. In the second run, the test confirms the pause before editing, then samples twice after reset, one second apart. If both samples remain more than 1 away from the original with less than 0.35 drift, it records a failed reset. This tests visible restoration at the sampled resolution. It cannot prove the equality of internal positions, velocities or constraints.

## Ten-minute attempt ledger

| Model | Compare | Try | Outcome | Recorder | Wall | Last save | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.03 s | 599.94 s | 522.31 s | 445,888 | 25,321 | 7,038 | $0.0211 | 4 | 87.86 / 155.99 |
| GPT-6 Luna | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.03 s | 600.02 s | 557.36 s | 355,926 | 25,754 | 7,021 | $0.0200 | 4 | 74.62 / 190.69 |
| GPT-6.1 Terra | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202) | 1 | Verified ‡ | 396.32 s | 396.23 s | 384.95 s | 325,234 | 13,533 | 2,836 | $0.1049 | 4 | 87.86 / 143.43 |
| GPT-6.1 Terra | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202) | 1 | Verified ‡ | 282.90 s | 282.89 s | 187.06 s | 261,606 | 10,868 | 2,177 | $0.0957 | 4 | 74.62 / 100.55 |
| GPT-6.2 Sol | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.04 s | 599.94 s | 567.22 s | 681,594 | 18,287 | 1,794 | $0.3112 | 4 | 87.86 / 155.99 |
| GPT-6.2 Sol | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.02 s | 600.01 s | 591.34 s | 987,511 | 18,327 | 2,688 | $0.3449 | 4 | 74.62 / 190.69 |
| GPT-6.3 Astra | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.04 s | 599.95 s | 567.72 s | 409,280 | 18,319 | 2,279 | $1.1935 | 4 | 87.86 / 155.99 |
| GPT-6.3 Astra | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.03 s | 600.02 s | 582.38 s | 579,264 | 16,712 | 2,563 | $1.1683 | 4 | 74.62 / 190.69 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.

## Original five-minute attempt ledger

| Model | Compare | Try | Outcome | Recorder | Wall | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 1 | Held (no artifact) † | 300.01 s | — | 27,385 | 1,903 | 1,785 | $0.0016 | — | — / — |
| GPT-6 Luna | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 2 | Held (browser errors) † | 300.01 s | — | 211,459 | 15,354 | 3,734 | $0.0128 | — | — / — |
| GPT-6 Luna | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 3 | Held (incomplete script) † | 300.00 s | — | 115,965 | 15,288 | 3,712 | $0.0115 | — | — / — |
| GPT-6 Luna | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) | 1 | Held (incomplete script) † | 300.10 s | — | 139,303 | 9,662 | 2,007 | $0.0078 | — | — / — |
| GPT-6 Luna | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) | 2 | Held (incomplete script) † | 300.19 s | — | 134,637 | 10,310 | 1,653 | $0.0082 | — | — / — |
| GPT-6 Luna | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) | 3 | Held (incomplete script) † | 300.04 s | — | 130,578 | 10,076 | 2,852 | $0.0080 | — | — / — |
| GPT-6.1 Terra | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 1 | Held (HTTP 429) † | 300.02 s | — | 14,223 | 156 | 17 | $0.0049 | — | — / — |
| GPT-6.1 Terra | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 2 | Verified | 222.71 s | — | 255,770 | 10,100 | 1,393 | $0.0869 | — | — / — |
| GPT-6.1 Terra | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) | 1 | Verified at limit † | 300.40 s | — | 73,472 | 9,659 | 1,302 | $0.0644 | — | — / — |
| GPT-6.2 Sol | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 1 | Verified at limit † | 300.02 s | — | 131,762 | 4,629 | 964 | $0.0800 | — | — / — |
| GPT-6.2 Sol | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) | 1 | Verified at limit † | 300.13 s | — | 255,530 | 8,208 | 794 | $0.1346 | — | — / — |
| GPT-6.3 Astra | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 1 | Held (no artifact) † | 300.02 s | — | 56,696 | 1,168 | 922 | $0.1317 | — | — / — |
| GPT-6.3 Astra | [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%201) | 2 | Verified at limit † | 300.01 s | — | 161,948 | 11,835 | 1,208 | $0.7199 | — | — / — |
| GPT-6.3 Astra | [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%201) | 1 | Verified at limit † | 300.07 s | — | 114,507 | 7,351 | 814 | $0.5070 | — | — / — |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
