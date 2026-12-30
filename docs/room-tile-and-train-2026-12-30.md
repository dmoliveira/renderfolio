# From a fresh coat of paint to a sharper train

[Repaint the Room](https://dmoliveira.github.io/renderfolio/?prompt=305&iteration=Run%201&grid=2%C3%972&viewport=960) · [The Missing Tile](https://dmoliveira.github.io/renderfolio/?prompt=322&iteration=Run%201&grid=2%C3%972&viewport=960) · [Express Blur](https://dmoliveira.github.io/renderfolio/?prompt=323&iteration=Run%201&grid=2%C3%972&viewport=960) · [Run the checks](reproducing.md#replay-the-image-edits)

Each model started with the same 362 × 362 pixels for a given task. The replay verifies the full native input against the supplied [first](../public/assets/references/sheet-1.png) and [second](../public/assets/references/sheet-2.png) sheets before measuring the edited output. [Measurement code](../scripts/image-measures.mjs) fixes the regions of interest. The tests cover samples of these images.

## Repaint the Room

Look at the sunlit wall above the sofa after turning the [mint wall blue](../prompts/305.md). Sol changed the sunlit patch the most on the blue-minus-green measure. All four kept the mean absolute luma change in that patch below 0.22 display levels out of 255.

| Model | Blue gain in shade | Blue gain in sunlight | Luma change in sunlight | Other sampled pixels changed |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 50.98 | 41.87 | 0.18 | 0 |
| GPT-6.1 Terra | 29.78 | 30.61 | 0.16 | 0 |
| GPT-6.2 Sol | 50.34 | 47.95 | 0.20 | 0 |
| GPT-6.3 Astra | 48.28 | 43.45 | 0.21 | 0 |

Blue gain means the change in blue minus green. This is a directional check. There is no target RGB triplet for dusty blue. The [raw readings](observations/305/checks.jsonl) cover 9,178 other pixels of sofa, floor, lampshade and lamp stand per model. A change counts when at least one channel differs by more than 18 levels.

## The Missing Tile

Follow the horizontal and vertical grout lines into the [bottom-right corner](../prompts/322.md). All four restored a blue square and kept changes above the threshold within the repair area. They differed on how much of the surrounding seam changed and how closely the pattern of light and dark followed an existing tile.

| Model | Blue pixels out of 4,900 | Seam changes out of 1,274 | Closest correlation |
| --- | ---: | ---: | ---: |
| GPT-6 Luna | 4,879 | 295 | 0.451 |
| GPT-6.1 Terra | 4,900 | 383 | 0.842 |
| GPT-6.2 Sol | 4,900 | 435 | 0.617 |
| GPT-6.3 Astra | 4,900 | 597 | 0.173 |

The seven existing blue tile centers contain 4,809 to 4,900 pixels where blue exceeds red. Terra’s repaired center had the strongest luma correlation with an existing center. The [comparison](observations/322/checks.jsonl) permits shifts of three pixels on each axis. A lower correlation could indicate varied surface wear or a different pattern. Seam counts alone cannot show whether the grout lines align.

## Express Blur

Turn strength to zero, then to 100% in each [train editor](../prompts/323.md). Watch the edges of the windows and the profile display. All four profile displays updated. At maximum strength Sol produced the largest change in horizontal contrast. Luna raised contrast by 18.3% with no excursions beyond the threshold in this sample.

| Model | Pixels changed between settings | Contrast gain at 100% | Excursions out of 14,400 |
| --- | ---: | ---: | ---: |
| GPT-6 Luna | 72,142 | 18.3% | 0 |
| GPT-6.1 Terra | 108,905 | 12.8% | 1 |
| GPT-6.2 Sol | 31,774 | 35.8% | 249 |
| GPT-6.3 Astra | 68,038 | 30.9% | 423 |

The [train readings](observations/323/checks.jsonl) compare average horizontal luma differences along the window band with the original. For each result pixel the check looks six pixels left and right in the source. An excursion means the result lies more than 12 levels above the maximum or below the minimum. This flags potential halos. Inspect the edges before judging sharpness. There is no unblurred reference.

### Viewer correction

The first replay exposed a conflict in Renderfolio. With Terra’s comparison slider focused, Right Arrow opened Sol’s result. The viewer now lets the focused slider use its arrow keys. No model submission changed. Two fresh replays of all 12 editors produced identical measurement summaries after the correction. The [keyboard regression test](../scripts/test-editor-shortcuts.mjs) covers slider movement, fullscreen, restart, close and switching to the next result.

## Original generation records

These first submissions ran on December 26, 2026 UTC at xhigh. Each prompt used one shared brief and engine. All four models had the same five-minute allowance. All finished normally.

The browser replays used the saved programs. Their time is excluded below. Input includes cached tokens. USD estimates use the [archived API prices](../public/prices-2026-12-25.json). They do not measure subscription charges. Select a prompt number for its brief or a model for the original measurements.

| Prompt | Model | Seconds | Input | Cached | Output | Est. USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [305](../prompts/305.md) Repaint the Room | [GPT-6 Luna](../public/runs/305/luna/01/metadata.json) | 282.65 | 315,055 | 279,096 | 13,568 | $0.0132 |
| [305](../prompts/305.md) Repaint the Room | [GPT-6.1 Terra](../public/runs/305/terra/01/metadata.json) | 150.31 | 167,645 | 154,303 | 7,042 | $0.0563 |
| [305](../prompts/305.md) Repaint the Room | [GPT-6.2 Sol](../public/runs/305/sol/01/metadata.json) | 237.15 | 733,172 | 704,317 | 9,978 | $0.2279 |
| [305](../prompts/305.md) Repaint the Room | [GPT-6.3 Astra](../public/runs/305/astra/01/metadata.json) | 261.39 | 531,840 | 498,588 | 10,022 | $0.8663 |
| [322](../prompts/322.md) The Missing Tile | [GPT-6 Luna](../public/runs/322/luna/01/metadata.json) | 291.73 | 481,591 | 456,619 | 14,377 | $0.0143 |
| [322](../prompts/322.md) The Missing Tile | [GPT-6.1 Terra](../public/runs/322/terra/01/metadata.json) | 173.06 | 153,093 | 136,214 | 5,206 | $0.0497 |
| [322](../prompts/322.md) The Missing Tile | [GPT-6.2 Sol](../public/runs/322/sol/01/metadata.json) | 291.25 | 829,088 | 791,237 | 11,789 | $0.2727 |
| [322](../prompts/322.md) The Missing Tile | [GPT-6.3 Astra](../public/runs/322/astra/01/metadata.json) | 288.05 | 434,875 | 407,317 | 10,231 | $0.7926 |
| [323](../prompts/323.md) Express Blur | [GPT-6 Luna](../public/runs/323/luna/01/metadata.json) | 192.34 | 149,149 | 133,403 | 9,769 | $0.0078 |
| [323](../prompts/323.md) Express Blur | [GPT-6.1 Terra](../public/runs/323/terra/01/metadata.json) | 227.85 | 261,786 | 242,810 | 8,438 | $0.0733 |
| [323](../prompts/323.md) Express Blur | [GPT-6.2 Sol](../public/runs/323/sol/01/metadata.json) | 287.33 | 917,667 | 859,895 | 10,853 | $0.3101 |
| [323](../prompts/323.md) Express Blur | [GPT-6.3 Astra](../public/runs/323/astra/01/metadata.json) | 292.57 | 650,626 | 625,508 | 9,482 | $0.8304 |
