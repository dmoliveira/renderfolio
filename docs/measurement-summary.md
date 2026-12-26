# Four-model benchmark

Snapshot from 2026-12-26 05:58 UTC. **1,062 of 3,572 verified** across 893 prompts. [Compare the 262 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 267 | 265 | 1 | 2 | 0 | 623 |
| gpt-6.1-terra | 267 | 266 | 0 | 2 | 0 | 624 |
| gpt-6.2-sol | 265 | 256 | 1 | 2 | 0 | 625 |
| gpt-6.3-astra | 263 | 258 | 0 | 0 | 2 | 628 |

## First attempts with a five-minute limit

All four models received the same inputs on **234 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 78 | 153 | 3 | 231/234 (98.7%) |
| gpt-6.1-terra | 228 | 6 | 0 | 234/234 (100.0%) |
| gpt-6.2-sol | 98 | 127 | 9 | 225/234 (96.2%) |
| gpt-6.3-astra | 120 | 110 | 4 | 230/234 (98.3%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 272 | 3 | 4 | 168 | 22.39 | 64,467,660 | 158 | 8 | 264 | ≈ $2.904 |
| gpt-6.1-terra | 268 | 1 | 1 | 6 | 13.89 | 45,160,103 | 6 | 0 | 268 | ≈ $16.791 |
| gpt-6.2-sol | 277 | 11 | 11 | 142 | 24.27 | 170,243,042 | 133 | 4 | 273 | ≈ $62.258 |
| gpt-6.3-astra | 270 | 5 | 7 | 114 | 23.45 | 100,647,365 | 108 | 8 | 262 | ≈ $200.998 |

## Matched first attempts

The following medians use **52 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 271.2 | 264,805.5 | 239,274.0 | 13,031.0 | 273,924.0 | ≈ $0.011 |
| gpt-6.1-terra | 140.1 | 120,824.0 | 98,787.0 | 6,460.0 | 128,313.5 | ≈ $0.056 |
| gpt-6.2-sol | 290.6 | 670,927.0 | 635,061.0 | 11,608.5 | 682,446.5 | ≈ $0.243 |
| gpt-6.3-astra | 289.0 | 430,149.5 | 394,982.0 | 10,790.5 | 440,156.5 | ≈ $0.822 |

### Additional model requests

On 30 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 284 | Baseline | — |
| gpt-6.1-terra | 175 | -109 | 3 |
| gpt-6.2-sol | 622 | +338 | 30 |
| gpt-6.3-astra | 467 | +183 | 29 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 52 | 52 | 51 | 51 | 51 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 49 | 49 | 49 | 48 | 48 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 1 | 1 | 1 | 1 | 1 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 2 | 2 | 2 | 2 | 2 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 18 | 18 | 18 | 18 | 18 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 16 | 15 | 14 | 14 | 14 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 19 | 19 | 19 | 19 | 19 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 20 | 20 | 20 | 19 | 19 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 14 | 14 | 14 | 14 | 14 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 19 | 19 | 19 | 19 | 19 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 17 | 17 | 17 | 17 | 17 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 13 | 14 | 14 | 14 | 13 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
