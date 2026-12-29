# Storm Front

[Compare the three coastal towns](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201&grid=2%C3%972&viewport=960) · [Read the brief](../prompts/272.md)

Try moving from the open waterfront to shelter, and compare the same stretch of pavement before and after the storm. All three published scenes support movement, shelter and a return home. Only Astra provided a working sequence from a dry street through a downpour to wet pavement under clearing skies.

| Model | Shelter and navigation | Weather |
| --- | --- | --- |
| GPT-6 Luna | Both attempts ended before the script was complete. | No playable file. Both attempts are recorded below. |
| GPT-6.1 Terra | [Seek shelter](observations/272/terra-rainShelter.jpg) takes you from a high view of the town to street level under an awning. Home brings you back within 0.08 units of the original camera position. | [During the storm](observations/272/terra-rain.jpg) draws 1,500 rain segments. [After the rain](observations/272/terra-after.jpg) hides them and raises the sun intensity from 2 to 3.5. There is no separate pre-storm state. |
| GPT-6.2 Sol | [Shelter](observations/272/sol-shelter.jpg) moves the camera 7.87 scene units along the storefronts. Home restores the view exactly. | The central crop is identical in [Before](observations/272/sol-before.jpg), [Rain](observations/272/sol-rain.jpg) and [After](observations/272/sol-after.jpg). The buttons set a phase number that the renderer never reads. |
| GPT-6.3 Astra | [Shelter](observations/272/astra-shelter.jpg) moves the camera 3.47 units. Home returns within 0.004 units of the starting position. | The sky darkens, the flags tilt and the fog thickens. During the storm, the scene submits 1,800 line segments for rain. Afterward it hides those segments and keeps the wet pavement. |

| Before | Thunderstorm | Clearing |
| --- | --- | --- |
| [![Dry promenade](observations/272/astra-before.jpg)](observations/272/astra-before.jpg) | [![Slanted rain under a dark sky](observations/272/astra-rain.jpg)](observations/272/astra-rain.jpg) | [![Clear sky over the wet promenade](observations/272/astra-after.jpg)](observations/272/astra-after.jpg) |

The three views above come from Astra's scene. At the same camera position the mean absolute change in the central crop was 49.35 levels per RGB channel between Before and Storm, then 13.08 between Before and After. Two Before samples 900 ms apart differed by 2.06. Waves and flags keep moving. Sol's values were all zero while the frame count advanced.

## Replay the weather controls

Run this command from a [prepared checkout](../CONTRIBUTING.md).

```sh
node scripts/world-navigation.mjs --stages 272
```

The replay loads the archived browser files at 960 × 540, checks the runtime and source hashes and blocks network requests. It selects clear weather, rain and the original clear setting, waiting 1.05 seconds at each stage. Terra uses After the rain for the clear setting. Sol and Astra use Before. The comparison samples a 780 × 380 region at the center of the page, scales it to 64 × 36 and compares RGB channels on a 0–255 scale.

A change must exceed 2.5 levels and 1.35 times the difference between the two clear samples. Camera motion of at least 0.05 scene units or 0.05 radians makes the reading inconclusive. This tests a visible change at the same viewpoint. The separate checks for rain geometry, wetness, navigation and shelter inspect the scene and controls directly.

| Model | Change from clear to rain | Difference on returning to clear | Fixed-camera replay |
| --- | ---: | ---: | --- |
| GPT-6.1 Terra | 20.96 | 0.00 | Passed |
| GPT-6.2 Sol | 0.00 | 0.00 | Inconclusive |
| GPT-6.3 Astra | 48.00 | 3.99 | Passed |

The automated replay alone cannot tell why a difference is zero. For Sol we also inspected the connected buttons and the two weather uniforms. Both storm strength and wetness stayed at zero, so the gallery flags the two failed interaction checks even though the scene is navigable.

## Conditions and attempts

The four models received the same [Storm Front brief](../prompts/272.md) and [five-minute conditions](../prompts/benchmark.md) at xhigh with the pinned Three.js r188 engine. The initial attempts started at 05:01:27 UTC on December 29 within 136 ms of each other. The two withheld submissions were archived before a fresh attempt at 05:24:22 UTC, with no feedback or reused output. Luna's files ended in an open script. The browser blocked Terra's first stylesheet import under the regular sandbox policy. No submitted code was edited.

The host was busy throughout. All attempts explicitly recorded an override of the usual launch threshold. The gallery omits the affected speed comparisons. The scenes were checked individually in Chromium with GPU-assisted capture requested. Frame rates from that path are outside the benchmark.

| Model | Compare | Try | Outcome | Recorder | Wall | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) | 1 | Held (incomplete script) † ‡ | 300.08 s | 300.08 s | 55,230 | 9,681 | 1,617 | $0.0071 | 4 | 356.44 / 381.24 |
| GPT-6 Luna | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) | 2 | Held (incomplete script) † ‡ | 300.10 s | 300.10 s | 137,441 | 11,169 | 2,512 | $0.0096 | 2 | 435.25 / 435.25 |
| GPT-6.1 Terra | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) | 1 | Held (browser errors) † ‡ | 300.10 s | 300.10 s | 109,503 | 7,649 | 677 | $0.0690 | 4 | 356.44 / 381.24 |
| GPT-6.1 Terra | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) | 2 | Verified at limit † ‡ | 300.13 s | 300.14 s | 245,926 | 8,286 | 681 | $0.0698 | 2 | 435.25 / 435.25 |
| GPT-6.2 Sol | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.12 s | 300.12 s | 208,333 | 5,343 | 398 | $0.1036 | 4 | 356.44 / 381.24 |
| GPT-6.3 Astra | [Storm Front](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.07 s | 300.07 s | 103,237 | 9,334 | 529 | $0.5306 | 4 | 356.44 / 381.24 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
