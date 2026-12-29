# Storm Front with ten minutes

[Compare the four ten-minute towns](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%202&grid=2%C3%972&viewport=960) · [Review the five-minute attempts](storm-front-2026-12-29.md) · [Open the prompt](../prompts/272.md)

Start in clear weather, bring in the rain, seek shelter and go Home before clearing the sky. Look at the cobbles and reflections. Luna, Sol and Astra leave the pavement wetter. Terra has two weather settings, so its first and last frames use the same clearing control.

| Model | What to look for | Frames |
| --- | --- | --- |
| GPT-6 Luna | The street in Gullhaven leads down to the sea. Stand under the awning, then look for the darker granite and puddles after the rain. | [Clear](observations/272/extended/luna-before.jpg) · [Rain](observations/272/extended/luna-storm.jpg) · [Shelter](observations/272/extended/luna-cover.jpg) · [After](observations/272/extended/luna-after.jpg) |
| GPT-6.1 Terra | Storm brings rain to a miniature town. Shelter faces the wall at close range, which makes it hard to see the street. | [Clear](observations/272/extended/terra-before.jpg) · [Rain](observations/272/extended/terra-storm.jpg) · [Shelter](observations/272/extended/terra-cover.jpg) · [After](observations/272/extended/terra-after.jpg) |
| GPT-6.2 Sol | Porto Lume has an unobstructed view out from the striped awning. Compare the paving along the shops. | [Clear](observations/272/extended/sol-before.jpg) · [Rain](observations/272/extended/sol-storm.jpg) · [Shelter](observations/272/extended/sol-cover.jpg) · [After](observations/272/extended/sol-after.jpg) |
| GPT-6.3 Astra | Greyhaven turns toward the boats from under cover. Clearing leaves reflected light along the quay. | [Clear](observations/272/extended/astra-before.jpg) · [Rain](observations/272/extended/astra-storm.jpg) · [Shelter](observations/272/extended/astra-cover.jpg) · [After](observations/272/extended/astra-after.jpg) |

| Sol under the striped awning | Astra looking out across the harbor |
| --- | --- |
| [![The sea at the end of a wet street](observations/272/extended/sol-cover.jpg)](observations/272/extended/sol-cover.jpg) | [![A storm over boats on the quay](observations/272/extended/astra-cover.jpg)](observations/272/extended/astra-cover.jpg) |

## What changed with the longer window

Each model started from scratch at xhigh with the same brief, engine and resources. The short column uses the first five-minute attempt for each model, including failures. Those attempts and their retries remain in the [original report](storm-front-2026-12-29.md). No model received feedback or an earlier solution.

| Model | Five-minute output tokens | Ten-minute output tokens | Result |
| --- | ---: | ---: | --- |
| GPT-6 Luna | 9,681 † | 20,662 † | Two incomplete five-minute scripts. A playable street at ten minutes. |
| GPT-6.1 Terra | 7,649 † | 12,982 | The first short attempt had a browser error. The short retry and the longer run both opened. |
| GPT-6.2 Sol | 5,343 † | 13,162 † | Both versions opened. The longer version has four weather stops and a seek bar. |
| GPT-6.3 Astra | 9,334 † | 13,381 † | Both versions opened. The longer version shows the sea and lighthouse from the street. |

These are separate generations under different host loads. Four playable scenes at ten minutes versus two on the first short attempt is an observation from this prompt. It does not isolate the effect of extra time.

Sol’s recorder stopped at 600.06 seconds. The final file’s modification time was 600.57 seconds after launch. The last usage event preceded the stop, and the log has no completion event for the final write. We cannot determine when the last edit finished. Its save time stays blank below. All four are excluded from speed comparisons.

## What the browser checked

We used the controls in a 960 × 540 viewport. We tracked the same rain geometry through the move into cover and checked that it disappeared when the sky cleared. An upward ray from the camera hit overhead geometry at each shelter, with no hit in the open view before or after the move. This checks overhead cover within 12 scene units. It cannot prove that every drop collides with the roof.

| Model | Rain segments at the selected stop | Nearest overhead surface in scene units | Surface after clearing |
| --- | ---: | ---: | --- |
| GPT-6 Luna | 2,400 | 1.31 | Cobble roughness fell from 0.770 to 0.306. |
| GPT-6.1 Terra | 1,200 | 0.99 | No distinct wet state detected. The persistence check remains inconclusive. |
| GPT-6.2 Sol | 4,817 | 1.10 | The wetness setting rose from 0 to 0.77. |
| GPT-6.3 Astra | 4,300 | 1.45 | The wetness setting rose from 0.09 to 1. |

All four Home controls restored the measured opening view. The rain counts describe the sampled frames. Materials, particle sizes and units differ across the four worlds.

## Ten-minute attempts

| Model | Compare | Try | Outcome | Recorder | Wall | Last save | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.05 s | 600.06 s | 499.39 s | 501,803 | 20,662 | 5,597 | $0.0192 | 4 | 90.79 / 181.65 |
| GPT-6.1 Terra | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%202) | 1 | Verified ‡ | 443.79 s | 443.79 s | 426.03 s | 431,537 | 12,982 | 2,852 | $0.1132 | 4 | 90.79 / 181.65 |
| GPT-6.2 Sol | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.06 s | 600.06 s | — | 601,642 | 13,162 | 1,100 | $0.2434 | 4 | 90.79 / 181.65 |
| GPT-6.3 Astra | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.04 s | 600.05 s | 499.32 s | 550,657 | 13,381 | 1,208 | $0.9330 | 4 | 90.79 / 181.65 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
