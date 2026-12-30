# Steering the first three scenes

[Mechanical Watch](https://dmoliveira.github.io/renderfolio/?prompt=001&iteration=Run%201&grid=2%C3%972&viewport=960) · [Tropical Island](https://dmoliveira.github.io/renderfolio/?prompt=002&iteration=Run%201&grid=2%C3%972&viewport=960) · [Marble Machine](https://dmoliveira.github.io/renderfolio/?prompt=003&iteration=Run%201&grid=2%C3%972&viewport=960) · [Repeat the gestures](reproducing.md#replay-the-early-camera-controls)

Turn the scene to the right and back to the left. Then try the wheel in both directions. Does the camera actually respond, or is it following its own path? The browser reads the rendered perspective camera, so spinning gears and rolling marbles cannot trigger a pass by themselves.

These are input checks on the original four xhigh submissions for each scene. The early runs recorded generation times without a common timed protocol. The island and marble machine ask for interaction and leave the controls open. An inconclusive gesture can mean that the program uses other controls.

## What changed under the same input

**All 12 cameras reversed both heading and depth on both replays.** Wheel travel repeated to two decimal places for every scene. The extent of a turn varied. For example, the same leftward drag rotated the view of Luna’s marble machine by 68.7° on the first replay and 45.9° on the second. In Astra’s island scene it produced 22.6° and 10.3°. The tests show that the controls respond. The size of a turn also depends on how frames and pointer events are processed.

Each cell gives **first / second replay**. A minus sign in a drag column means decreasing heading. Positive wheel travel moves the camera outward. Degrees share a common scale. Wheel distances are in each program’s scene units, so compare those within a row.

| Watch | Right drag | Left drag | Wheel out | Wheel in |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | −36.3° / −36.3° | +54.7° / +54.2° | +1.57 / +1.57 | −2.26 / −2.26 |
| GPT-6.1 Terra | −33.1° / −33.1° | +39.8° / +59.1° | +1.39 / +1.39 | −2.01 / −2.01 |
| GPT-6.2 Sol | −25.4° / −29.6° | +33.2° / +40.1° | +4.46 / +4.46 | −6.44 / −6.44 |
| GPT-6.3 Astra | −32.5° / −29.2° | +43.5° / +43.6° | +1.35 / +1.35 | −1.94 / −1.94 |

| Island | Right drag | Left drag | Wheel out | Wheel in |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | −33.1° / −41.7° | +53.3° / +60.1° | +4.79 / +4.79 | −6.90 / −6.90 |
| GPT-6.1 Terra | −25.8° / −26.8° | +35.0° / +26.4° | +8.95 / +8.95 | −12.89 / −12.89 |
| GPT-6.2 Sol | −23.6° / −25.7° | +31.9° / +38.5° | +3.11 / +3.11 | −4.51 / −4.51 |
| GPT-6.3 Astra | −18.2° / −15.0° | +22.6° / +10.3° | +2.00 / +2.00 | −2.89 / −2.89 |

| Machine | Right drag | Left drag | Wheel out | Wheel in |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | −41.4° / −36.8° | +68.7° / +45.9° | +3.54 / +3.54 | −5.10 / −5.10 |
| GPT-6.1 Terra | −32.6° / −35.6° | +45.7° / +37.5° | +2.28 / +2.28 | −3.29 / −3.29 |
| GPT-6.2 Sol | −34.8° / −35.2° | +54.8° / +41.5° | +2.48 / +2.48 | −3.59 / −3.59 |
| GPT-6.3 Astra | −39.7° / −39.4° | +58.4° / +56.8° | +2.85 / +2.85 | −4.12 / −4.12 |

## How to repeat the measurement

The [test driver](../scripts/orbit-checks.mjs) reads a pose after three more rendered frames and another after eight idle frames. It sends vertical wheel deltas of +190 and −280 at (475, 260), waits four further frames after the second reading, then drags right 90 pixels and left 155 pixels. Each input gets eight rendered frames before the next reading. The viewport is 960 × 540.

The wheel test projects displacement onto the bisector of the two camera axes. An orbit around a fixed center at constant distance contributes zero in that direction. The drag test measures the signed change of horizontal heading. Both directions must exceed three times the measured idle movement, with absolute minimums of 0.02 scene units and 0.05 radians. The two inputs deliberately have different magnitudes, so the camera need not return to its initial pose.

Inspect the raw camera poses for [the watch](observations/001/camera.jsonl), [the island](observations/002/camera.jsonl) and [the marble machine](observations/003/camera.jsonl). Each file contains four first readings followed by four repeat readings. The original scene files, prompts and measurements are unchanged.

## Original generation records

These first submissions ran on December 25, 2026 UTC at xhigh. Each prompt used one shared brief and engine. There was no recorded time limit. Keep these results separate from the five-minute comparisons.

The browser replays used the saved programs. Their time is excluded below. Input includes cached tokens. USD estimates use the [archived API prices](../public/prices-2026-12-25.json). They do not measure subscription charges. Select a prompt number for its brief or a model for the original measurements.

| Prompt | Model | Seconds | Input | Cached | Output | Est. USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [001](../prompts/001.md) Mechanical Watch | [GPT-6 Luna](../public/runs/001/luna/01/metadata.json) | 419.92 | 278,425 | 236,734 | 22,044 | $0.0176 |
| [001](../prompts/001.md) Mechanical Watch | [GPT-6.1 Terra](../public/runs/001/terra/01/metadata.json) | 129.08 | 119,041 | 97,966 | 6,523 | $0.0586 |
| [001](../prompts/001.md) Mechanical Watch | [GPT-6.2 Sol](../public/runs/001/sol/01/metadata.json) | 964.94 | 2,995,076 | 2,914,455 | 44,048 | $0.8932 |
| [001](../prompts/001.md) Mechanical Watch | [GPT-6.3 Astra](../public/runs/001/astra/01/metadata.json) | 971.64 | 2,088,661 | 2,015,684 | 39,468 | $2.9688 |
| [002](../prompts/002.md) Tropical Island | [GPT-6 Luna](../public/runs/002/luna/01/metadata.json) | 473.35 | 509,151 | 467,752 | 25,183 | $0.0214 |
| [002](../prompts/002.md) Tropical Island | [GPT-6.1 Terra](../public/runs/002/terra/01/metadata.json) | 166.98 | 195,384 | 170,789 | 8,524 | $0.0758 |
| [002](../prompts/002.md) Tropical Island | [GPT-6.2 Sol](../public/runs/002/sol/01/metadata.json) | 1243.25 | 4,887,449 | 4,791,632 | 54,180 | $1.2126 |
| [002](../prompts/002.md) Tropical Island | [GPT-6.3 Astra](../public/runs/002/astra/01/metadata.json) | 1171.15 | 3,277,083 | 3,198,824 | 45,242 | $3.7153 |
| [003](../prompts/003.md) Marble Machine | [GPT-6 Luna](../public/runs/003/luna/01/metadata.json) | 411.74 | 349,406 | 311,802 | 22,002 | $0.0179 |
| [003](../prompts/003.md) Marble Machine | [GPT-6.1 Terra](../public/runs/003/terra/01/metadata.json) | 186.67 | 237,852 | 209,790 | 9,631 | $0.0867 |
| [003](../prompts/003.md) Marble Machine | [GPT-6.2 Sol](../public/runs/003/sol/01/metadata.json) | 948.55 | 3,759,517 | 3,682,311 | 42,616 | $0.9488 |
| [003](../prompts/003.md) Marble Machine | [GPT-6.3 Astra](../public/runs/003/astra/01/metadata.json) | 1061.81 | 1,747,848 | 1,665,277 | 45,395 | $3.1425 |
