# A hoop on a step and water in linked tanks

[Try the hoop](https://dmoliveira.github.io/renderfolio/?prompt=390&iteration=Run%201&grid=2%C3%972&viewport=960) · [Open the valve](https://dmoliveira.github.io/renderfolio/?prompt=434&iteration=Run%201&grid=2%C3%972&viewport=960)

## [Hoop and Step](../prompts/390.md)

Try the lowest step at the highest speed, then the tallest step at the lowest speed. Each simulation offers a different range. Luna, Sol and Astra have sliders, while Terra lets you pick a cell on its outcome map. The browser used each model's own limits.

| Model | Low and fast | High and slow |
| --- | --- | --- |
| GPT-6 Luna | [2 cm at 5 m/s](observations/390/luna-hoop-low.jpg) clears the step | [55 cm at 0.7 m/s](observations/390/luna-hoop-high.jpg) comes to rest |
| GPT-6.1 Terra | [5 cm at 4.8 m/s](observations/390/terra-hoop-low.jpg) clears the step | [35 cm at 0.8 m/s](observations/390/terra-hoop-high.jpg) comes to rest |
| GPT-6.2 Sol | [2.5 cm at 4.8 m/s](observations/390/sol-hoop-low.jpg) clears the step | [45 cm at 0.2 m/s](observations/390/sol-hoop-high.jpg) comes to rest |
| GPT-6.3 Astra | [1 cm at 3 m/s](observations/390/astra-hoop-low.jpg) clears the step | [20 cm at 0.1 m/s](observations/390/astra-hoop-high.jpg) comes to rest |

Sol’s first version tried to reassign a constant on startup. The December 30 retry cleared the small step at 0.65 s on its simulation clock. The slow hoop came to rest at 6.73 s. You can also select an intermediate trial by choosing a cell on the outcome map.

Reset returned each simulation to 0.00 s. The first manual step showed 0.02 s in both trials. The test advanced through the controls until the live scene showed a crossing or a stop. It then started each clock again and verified that two readings taken during pause were equal. This checks two extremes. It leaves the bounce boundary and the physical accuracy of the collision model open.

## [Linked Tanks](../prompts/434.md)

A simple reference works even when two models choose different vessel sizes. With cross-sectional areas in cm² and volume in liters, the common height in centimeters is **1,000 × volume ÷ (left area + right area)**.

| Model | Areas (cm²) | Volume (L) | Initial heights (cm) | Expected (cm) | Last sampled heights (cm) | Largest volume difference (L) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 400 + 900 | 106.50 | [165 / 45](observations/434/luna-levels-closed.jpg) | 81.923 | [82 / 82](observations/434/luna-levels-end.jpg) | 0.40 |
| GPT-6.1 Terra | 400 + 800 | 24.00 | [48 / 6](observations/434/terra-levels-closed.jpg) | 20.000 | [20.1 / 20.0](observations/434/terra-levels-end.jpg) | 0.04 |
| GPT-6.2 Sol | 100 + 200 | 9.00 | [50 / 20](observations/434/sol-levels-closed.jpg) | 30.000 | [30 / 30](observations/434/sol-levels-end.jpg) | 0.00 |
| GPT-6.3 Astra | 200 + 400 | 24.00 | [80 / 20](observations/434/astra-levels-closed.jpg) | 40.000 | [40 / 40](observations/434/astra-levels-end.jpg) | 0.02 |

| Sol with the valve shut | Sol after equalization |
| --- | --- |
| ![Different water heights with the valve closed](observations/434/sol-levels-closed.jpg) | ![Equal heights in a narrow and wide vessel](observations/434/sol-levels-end.jpg) |

All four held their initial heights for ten closed-valve steps. After ten fully open steps, each gap was smaller. The test kept stepping in blocks of 50 until the gap was at most one displayed increment, then reset to confirm the initial separation returned. It checked volume at the sampled points in two ways.

- The displayed total stayed within 0.006 L of the starting value.
- Adding each area multiplied by its displayed height and dividing by 1,000 gave the differences in the final column. They fit the rounding uncertainty of 1 cm readouts for Luna and 0.1 cm for the others. The check reads Sol and Astra's water levels from the canvas accessibility labels.

The simulations choose their own valve constants and step sizes. These readings test conservation and the destination of the flow. They do not establish a common flow rate.

## Run record

Each model received the same original prompt and five-minute xhigh limit for its task. The December 26 runs supply Luna and Terra on both prompts and Sol on Linked Tanks. Sol's hoop and Astra's two runs were attempted December 29 while the host was busy. The first sessions predate the additional host telemetry. A dash indicates missing data. The browser checks above were applied to all seven working originals on December 29.

### Inside the recording window

All times below run from the start of the same recorder clock. The first and last reports are usage updates with a positive output count. A report can follow several tool calls, so it cannot establish when the first token was generated. Earlier runs without these measurements are omitted from this table.

| Model | Prompt | Try | CLI accepted turn | First output report | Last output report |
| --- | --- | ---: | ---: | ---: | ---: |
| GPT-6.2 Sol | Hoop and Step | 2 | 3.49 s | 18.13 s | 296.91 s |

### Attempt log

| Model | Compare | Try | Outcome | Recorder | Wall | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Hoop and Step](https://dmoliveira.github.io/renderfolio/?prompt=390&iteration=Run%201) | 1 | Verified at limit † | 300.01 s | — | 142,575 | 13,239 | 5,023 | $0.0096 | — | — / — |
| GPT-6 Luna | [Linked Tanks](https://dmoliveira.github.io/renderfolio/?prompt=434&iteration=Run%201) | 1 | Verified at limit † | 300.01 s | — | 332,273 | 13,256 | 3,885 | $0.0120 | — | — / — |
| GPT-6.1 Terra | [Hoop and Step](https://dmoliveira.github.io/renderfolio/?prompt=390&iteration=Run%201) | 1 | Verified | 235.08 s | — | 253,138 | 8,617 | 1,541 | $0.0737 | — | — / — |
| GPT-6.1 Terra | [Linked Tanks](https://dmoliveira.github.io/renderfolio/?prompt=434&iteration=Run%201) | 1 | Verified | 171.56 s | — | 176,834 | 6,122 | 621 | $0.0595 | — | — / — |
| GPT-6.2 Sol | [Hoop and Step](https://dmoliveira.github.io/renderfolio/?prompt=390&iteration=Run%201) | 1 | Held (browser errors) † ‡ | 300.19 s | 300.20 s | 130,058 | 5,780 | 584 | $0.1220 | 4 | 363.1 / 428.32 |
| GPT-6.2 Sol | [Hoop and Step](https://dmoliveira.github.io/renderfolio/?prompt=390&iteration=Run%201) | 2 | Verified at limit † ‡ | 300.02 s | 300.03 s | 460,640 | 12,306 | 2,007 | $0.2398 | 8 | 50.73 / 69.25 |
| GPT-6.2 Sol | [Linked Tanks](https://dmoliveira.github.io/renderfolio/?prompt=434&iteration=Run%201) | 1 | Verified at limit † | 300.01 s | — | 597,270 | 11,707 | 1,496 | $0.2263 | — | — / — |
| GPT-6.3 Astra | [Hoop and Step](https://dmoliveira.github.io/renderfolio/?prompt=390&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.15 s | 300.16 s | 119,383 | 4,947 | 636 | $0.3740 | 4 | 363.1 / 428.32 |
| GPT-6.3 Astra | [Linked Tanks](https://dmoliveira.github.io/renderfolio/?prompt=434&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.13 s | 300.14 s | 52,950 | 5,566 | 758 | $0.4000 | 4 | 363.1 / 428.32 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
