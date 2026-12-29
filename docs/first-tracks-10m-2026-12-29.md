# First Tracks with ten minutes

[Walk the four ten-minute villages](https://dmoliveira.github.io/renderfolio/?prompt=270&iteration=Run%202&grid=2%C3%972&viewport=960) · [See the five-minute attempts](benchmark-batch-270-271-2026-12-29.md)

A trail through a village can look convincing even if walking through the snow never creates a footprint. To tell the two apart, we walked forward, counted the marks and then stood still as the snow got heavier. **Luna, Sol and Astra added marks. Terra animated a fixed trail.** All four scenes passed keyboard movement and Home.

| Model | Tracks before → after walking → after snow | Flakes while stopped | What changed |
| --- | ---: | ---: | --- |
| GPT-6 Luna | 111 → 117 → 117 | 0 → 3,300 | [Six new steps](observations/270/extended/luna-track.jpg). At [full snow](observations/270/extended/luna-storm.jpg), the oldest sole grew lighter and eight roof coverings changed shape. Neither five-minute attempt opened. |
| GPT-6.1 Terra | 62 → 62 → 62 | 885 → 918 | [The same trail](observations/270/extended/terra-track.jpg) stays in place as the camera moves. The [automatic snowfall](observations/270/extended/terra-storm.jpg) reduces the first mark's opacity from 0.555 to 0.550 and thickens eight roof panels. |
| GPT-6.2 Sol | 40 → 49 → 49 | 0 → 4,500 | [Nine new stamps](observations/270/extended/sol-track.jpg). The [working snowfall control](observations/270/extended/sol-storm.jpg) raises the roof snow and reduces the first mark's opacity from 0.984 to 0.614. The short run's slider had no handler. |
| GPT-6.3 Astra | 39 → 49 → 0 | 0 → 7,300 | Ten new prints. Heavy snow completely covers the trail and raises the snow layer on the roofs. The snowman's arm crosses the view near the clock tower. |

| Astra after walking | Same position after heavy snow |
| --- | --- |
| [![Boot prints on the way to the clock tower](observations/270/extended/astra-track.jpg)](observations/270/extended/astra-track.jpg) | [![Snow covers the trail beneath the clock tower](observations/270/extended/astra-storm.jpg)](observations/270/extended/astra-storm.jpg) |

The browser set any snowfall slider to zero, waited 750 ms, held **W** for 1.54 seconds and waited another 680 ms. It then set snowfall to maximum where possible and waited 4.3 seconds. Terra ran on its own clock. Every camera remained stationary between the last two samples. The models use different walking speeds, strides and ways to represent snow. The counts show behavior within each scene. They are unsuitable for ranking scenes by snow depth or distance traveled.

## What the extra time bought

All four models received the [same village brief](../prompts/270.md) in new working directories, without earlier attempts or feedback. The only change from the [five-minute conditions](../prompts/benchmark.md) to the [ten-minute conditions](../prompts/benchmark-10m.md) was the time limit. All four used xhigh with the same Three.js r188 file. Their ten-minute attempts started on December 29 at 05:14:12 UTC within 72 ms of each other.

| Model | Five-minute first attempt output | Ten-minute output | Mid-run file → final file, bytes | Last save |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 8,904 † | 17,251 † | 20,700 → 32,575 | 435.22 s |
| GPT-6.1 Terra | 7,469 | 10,655 | 18,385 → 18,386 | 328.75 s |
| GPT-6.2 Sol | 4,427 † | 12,002 † | 14,295 → 18,979 | 541.24 s |
| GPT-6.3 Astra | 7,918 † | 14,228 † | 10,778 → 23,166 | 536.61 s |

A read-only check about 322 seconds into the longer window found a file in each directory. Luna had saved at 316 seconds and the other three had last saved before the five-minute mark. All four files changed again after that observation. File size indicates work saved, and the browser checks above describe what the result actually does.

The [first-run ledger](benchmark-batch-270-271-2026-12-29.md) includes both of Luna's unsuccessful short attempts. The table uses the first attempt for each model. These are fresh samples with different host conditions. One pair per model cannot isolate the effect of giving a model more time.

## Replay the walk

With the [repository dependencies and pinned engine](../CONTRIBUTING.md) installed, run the following from the repository root.

```sh
node scripts/world-navigation.mjs --snow 270 270/luna/02 270/terra/02 270/sol/02 270/astra/02
```

The replay checks the archived source and runtime hashes, starts isolated frames at 960 × 540 and makes no model requests. It takes one sample before walking, one after walking and one after the snowfall change. The camera must move at least 0.1 scene units during the walk and remain within 0.05 units and 0.05 radians while stationary. A “measured” result describes those conditions. Read the mark counts, first-mark color or opacity, active particle counts and roof changes separately. A disappearing mark can be removed from the scene entirely. A particle in the draw range can be outside the camera's field of view.

The archived replay measured all seven files without browser errors. The four extended walks gave the same track counts as the screenshot pass. Astra's short run added 11 prints on replay and 12 in the screenshot pass. Terra's extended scene drew 880 → 911 flakes in the replay. A timed keypress or pause can span a different number of frames on another machine.

## Ten-minute run ledger

| Model | Compare | Try | Outcome | Recorder | Wall | Last save | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [First Tracks](https://dmoliveira.github.io/renderfolio/?prompt=270&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.04 s | 600.05 s | 435.22 s | 372,014 | 17,251 | 3,879 | $0.0157 | 4 | 391.12 / 458.68 |
| GPT-6.1 Terra | [First Tracks](https://dmoliveira.github.io/renderfolio/?prompt=270&iteration=Run%202) | 1 | Verified ‡ | 407.64 s | 407.66 s | 328.75 s | 294,141 | 10,655 | 2,240 | $0.0983 | 4 | 391.12 / 458.68 |
| GPT-6.2 Sol | [First Tracks](https://dmoliveira.github.io/renderfolio/?prompt=270&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.11 s | 600.12 s | 541.24 s | 586,629 | 12,002 | 1,600 | $0.2273 | 4 | 391.12 / 458.68 |
| GPT-6.3 Astra | [First Tracks](https://dmoliveira.github.io/renderfolio/?prompt=270&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.03 s | 600.04 s | 536.61 s | 352,722 | 14,228 | 1,372 | $0.8891 | 4 | 391.12 / 458.68 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
