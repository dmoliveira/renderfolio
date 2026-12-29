# Branch Paths · three crowns, four ways to travel

[Open the 2 × 2 comparison](https://dmoliveira.github.io/renderfolio/?prompt=268&iteration=Run%201&grid=2%C3%972&viewport=960) · [Read the brief](../prompts/268.md) · [Replay the visits](reproducing.md#follow-all-three-crowns)

The challenge asks for three connected tree crowns, traversable branches, nest entrances, animal trails and an overhead view. Start by exploring the route map. Can you tell where each branch leads? Then try following it in the scene.

## What the maps show

| Model | Overhead view at 960 × 540 | What to try |
| --- | --- | --- |
| **GPT-6 Luna** | [![Three labeled crowns connected by three named limbs](observations/268/luna-map.jpg)](observations/268/luna-map.jpg) | Choose Route view. Select Amber Hollow, then Sunbough. Both the nests and the paths between them have labels. |
| **GPT-6.1 Terra** | [![The fixed corner map with a moving marker and three crown symbols](observations/268/terra-map.jpg)](observations/268/terra-map.jpg) | Move the small fox using WASD. The camera stays put as the orange dot moves across the inset. Drag to change the view. |
| **GPT-6.2 Sol** | [![Sol’s overhead map shows Owl Hollow and Foxglove Nest](observations/268/sol-map.jpg)](observations/268/sol-map.jpg) | Switch to Route map. The two side nests are labeled. Foliage covers much of the path and the third label is hidden. |
| **GPT-6.3 Astra** | [![Astra’s route map with clipped edges and the fork in the middle](observations/268/astra-map.jpg)](observations/268/astra-map.jpg) | Press M. The fork is easy to see. The map extends past the frame and the title overlaps a label. Close it and walk the branches in first person. |

All four scenes opened without a reported browser error. Luna, Sol and Astra switched to the map and back. Terra’s marker moved from 27 to 43.92 on the horizontal axis and returned to 27 with Home. The camera returned to its starting position in each scene.

## Three stops in one visit

The test made one continuous trip in each world. It used the submission’s own controls and checked arrival at each crown. Click a destination to see the final camera view.

| Model | First stop | Second stop | Third stop | How arrival was checked |
| --- | --- | --- | --- | --- |
| GPT-6 Luna | Fernwatch | Amber Hollow | [Sunbough](observations/268/luna-arrival.jpg) | The current perch changed and the travel message cleared. |
| GPT-6.1 Terra | The western hollow | The gathering crown | [The sunlit lookout](observations/268/terra-arrival.jpg) | The location and map dot tracked both crossings. |
| GPT-6.2 Sol | Owl Hollow | Foxglove Nest | [Sun Crown](observations/268/sol-arrival.jpg) | The squirrel reached all three positions and stopped walking. |
| GPT-6.3 Astra | Mosswood | Fern Hollow | [Amber Oak](observations/268/astra-arrival.jpg) | The first-person camera reached all three positions along the trails. |

**Sol** accepted a tap near the top center of the map at (480, 64) even though there was no visible button for Sun Crown. The first replay waited for the missing label and timed out. A tap on the canvas completed the route. A tree trunk obscured much of the view on arrival at Foxglove Nest and Sun Crown.

**Astra** needed a correction to the test route. The initial waypoint was on the wrong side of the bend. Following the curve from Fern Hollow across the upper branch reached Amber Oak. Both retries used the original files and consumed no model tokens.

At 960 × 540 the maps in Luna and Terra clearly showed all three crown locations. Sol and Astra have a failed map visibility check alongside a passed traversal check. The replay measures arrival. Map legibility was reviewed separately in the captures above. Neither check assesses every entrance or animal trail.

```sh
node scripts/world-navigation.mjs --trails 268
```

## Generation and usage

These were independent first attempts with the [five-minute brief](../prompts/benchmark.md), xhigh, Three.js r188 and Codex CLI 0.180.0. Launches began at 04:29:24.570 UTC on December 29, 2026 and were 43 milliseconds apart from first to last. The recorder used four workers with an explicit host load override. The one-minute load at launch was 290.28 on 18 logical CPUs. All four timings are excluded from speed comparisons.

### Output tokens in context

The comparison below uses all 24 first attempts per model on the preceding 3D worlds, prompts 244–267, including held files. These ran with the same model IDs, reasoning effort, five-minute window and recorder version. They had different briefs and host conditions.

| Model | Branch Paths output | Median for the preceding 24 | Partial reports among those 24 |
| --- | ---: | ---: | ---: |
| GPT-6 Luna | 11,160 † | 13,963.5 | 22 |
| GPT-6.1 Terra | 7,829 | 8,205 | 2 |
| GPT-6.2 Sol | 8,419 † | 11,177 | 20 |
| GPT-6.3 Astra | 7,143 † | 10,324.5 | 16 |

Each model reported fewer output tokens here than its previous median. Only Terra finished before the cutoff. The missing final usage updates limit what we can infer about output volume. The four working scenes and the map checks cover different aspects of quality.

### Attempt log

| Model | Compare | Try | Outcome | Recorder | Wall | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Branch Paths](https://dmoliveira.github.io/renderfolio/?prompt=268&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.08 s | 300.08 s | 180,097 | 11,160 | 2,191 | $0.0101 | 4 | 290.28 / 374.6 |
| GPT-6.1 Terra | [Branch Paths](https://dmoliveira.github.io/renderfolio/?prompt=268&iteration=Run%201) | 1 | Verified ‡ | 237.41 s | 237.42 s | 286,852 | 7,829 | 1,474 | $0.0760 | 4 | 290.28 / 315.69 |
| GPT-6.2 Sol | [Branch Paths](https://dmoliveira.github.io/renderfolio/?prompt=268&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.10 s | 300.11 s | 314,869 | 8,419 | 963 | $0.1531 | 4 | 290.28 / 374.6 |
| GPT-6.3 Astra | [Branch Paths](https://dmoliveira.github.io/renderfolio/?prompt=268&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.10 s | 300.10 s | 204,779 | 7,143 | 804 | $0.5019 | 4 | 290.28 / 374.6 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
