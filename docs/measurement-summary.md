# Four-model benchmark

Snapshot from 2026-12-26 06:41 UTC. **1,191 of 3,572 verified** across 893 prompts. [Compare the 295 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

Generation is paused. The gallery and downloadable kits remain available.

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 300 | 296 | 0 | 0 | 0 | 593 |
| gpt-6.1-terra | 299 | 298 | 0 | 0 | 0 | 594 |
| gpt-6.2-sol | 296 | 286 | 0 | 0 | 1 | 596 |
| gpt-6.3-astra | 296 | 289 | 0 | 0 | 0 | 597 |

## First attempts with a five-minute limit

All four models received the same inputs on **265 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 98 | 163 | 4 | 261/265 (98.5%) |
| gpt-6.1-terra | 256 | 9 | 0 | 265/265 (100.0%) |
| gpt-6.2-sol | 121 | 133 | 11 | 254/265 (95.8%) |
| gpt-6.3-astra | 145 | 116 | 4 | 261/265 (98.5%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 305 | 5 | 5 | 180 | 24.92 | 73,062,112 | 170 | 8 | 297 | ≈ $3.271 |
| gpt-6.1-terra | 300 | 1 | 1 | 9 | 15.78 | 50,569,781 | 9 | 0 | 300 | ≈ $18.737 |
| gpt-6.2-sol | 309 | 12 | 13 | 150 | 26.85 | 191,366,615 | 141 | 4 | 305 | ≈ $69.766 |
| gpt-6.3-astra | 303 | 7 | 7 | 121 | 26.12 | 112,587,643 | 115 | 8 | 295 | ≈ $224.548 |

## Matched first attempts

The following medians use **65 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 274.0 | 257,202.0 | 236,734.0 | 13,641.0 | 270,856.0 | ≈ $0.011 |
| gpt-6.1-terra | 151.1 | 119,700.0 | 99,348.0 | 6,523.0 | 125,564.0 | ≈ $0.054 |
| gpt-6.2-sol | 290.6 | 634,233.0 | 608,171.0 | 11,680.0 | 644,022.0 | ≈ $0.239 |
| gpt-6.3-astra | 289.3 | 414,519.0 | 389,013.0 | 10,466.0 | 425,201.0 | ≈ $0.793 |

### Additional model requests

On 43 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 419 | Baseline | — |
| gpt-6.1-terra | 256 | -163 | 4 |
| gpt-6.2-sol | 900 | +481 | 43 |
| gpt-6.3-astra | 662 | +243 | 39 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 55 | 55 | 55 | 55 | 55 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 50 | 50 | 50 | 50 | 50 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 7 | 6 | 5 | 6 | 5 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 3 | 3 | 3 | 3 | 3 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 21 | 21 | 20 | 20 | 20 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 19 | 19 | 18 | 17 | 17 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 23 | 23 | 23 | 23 | 23 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 22 | 22 | 22 | 22 | 22 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 16 | 16 | 16 | 16 | 16 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 21 | 21 | 21 | 21 | 21 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 20 | 20 | 20 | 20 | 20 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 16 | 16 | 16 | 16 | 16 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
