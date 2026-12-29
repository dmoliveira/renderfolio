# Which frames did the animation repairs use?

[Broken Animation](https://dmoliveira.github.io/renderfolio/?prompt=063&iteration=Run%201&grid=2%C3%972&viewport=960) · [Sprite Doctor](https://dmoliveira.github.io/renderfolio/?prompt=115&iteration=Run%201&grid=2%C3%972&viewport=960) · [Original PNG](../public/assets/015/forest.png) · [Replay the checks](reproducing.md#replay-the-sprite-checks)

These are eight archived five-minute entries. We rechecked the original submissions on 29 December 2026. The models were given no extra time and the gallery counts stay the same.

Open **View prompt → Inspect image** and select **Walk**. The printed label says eight, but seven poses are visible. [Prompt 063](../prompts/063.md) asks for the first **six**, with pose 4 repeated and pose 5 missing in the damaged order `1, 3, 2, 4, 4, 6`. The input offsets are `0, 5, −3, 4, 0, 2` pixels. All four entries have a separate crop corresponding to each of the requested six poses. No seventh pose is required.

| Model | Where the walk cycle comes from | Evidence |
| --- | --- | --- |
| GPT-6 Luna | Embedded, masked 420 × 58 PNG | All 8,016 sampled pixels in six 70 × 58 cells match the original in color and alpha. |
| GPT-6.1 Terra | The supplied sheet at playback | Six 75 × 58 source rectangles, starting at (370, 204) with a stride of 75 pixels. |
| GPT-6.2 Sol | Embedded, flattened 450 × 53 PNG | All 23,850 pixels in six 75 × 53 cells match in RGB. Alpha differs in all of them. |
| GPT-6.3 Astra | Embedded 450 × 54 PNG | All 19,200 pixels in six 64 × 50 cells match in color and alpha. |

For embedded strips we match every pixel with alpha of at least 128 in each *embedded* cell to one location in the original PNG. Pixels below that threshold contribute no evidence. The table describes three different sets of sampled pixels. Matching more pixels can just mean keeping more of the background.

In [Sprite Doctor](../prompts/115.md), the artist can choose the cycle. All four submissions read the supplied sheet at playback and isolate **eight Run poses**. Choose **Run** and turn on **Markers** to see why the count differs from the walk experiment.

These checks establish the source and coverage of the crops. Watch the original and repaired loops together to judge timing, changes in ground contact and how well the model explains the correction.
