# Four-model benchmark

Snapshot from 2026-12-27 01:11 UTC. **1,244 of 3,572 verified** across 893 prompts. [Compare the 308 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 312 | 300 | 0 | 3 | 1 | 577 |
| gpt-6.1-terra | 313 | 310 | 0 | 0 | 0 | 580 |
| gpt-6.2-sol | 310 | 297 | 0 | 1 | 0 | 582 |
| gpt-6.3-astra | 309 | 301 | 0 | 0 | 0 | 584 |

## First attempts with a five-minute limit

All four models received the same inputs on **278 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 103 | 162 | 13 | 265/278 (95.3%) |
| gpt-6.1-terra | 267 | 9 | 2 | 276/278 (99.3%) |
| gpt-6.2-sol | 130 | 135 | 13 | 265/278 (95.3%) |
| gpt-6.3-astra | 154 | 119 | 5 | 273/278 (98.2%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 328 | 15 | 16 | 195 | 26.79 | 77,671,871 | 185 | 8 | 320 | ≈ $3.526 |
| gpt-6.1-terra | 316 | 3 | 3 | 11 | 16.74 | 52,895,578 | 11 | 0 | 316 | ≈ $19.763 |
| gpt-6.2-sol | 325 | 15 | 15 | 155 | 28.16 | 199,876,289 | 146 | 4 | 321 | ≈ $73.245 |
| gpt-6.3-astra | 317 | 8 | 8 | 126 | 27.26 | 116,208,954 | 120 | 8 | 309 | ≈ $234.657 |

## Matched first attempts

The following medians use **68 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 274.1 | 253,584.0 | 233,286.5 | 13,895.5 | 267,102.0 | ≈ $0.011 |
| gpt-6.1-terra | 156.7 | 122,147.5 | 99,616.0 | 6,575.5 | 130,738.5 | ≈ $0.056 |
| gpt-6.2-sol | 290.7 | 643,010.0 | 613,465.5 | 11,742.0 | 654,089.5 | ≈ $0.240 |
| gpt-6.3-astra | 289.3 | 404,197.5 | 379,517.0 | 10,720.0 | 414,593.0 | ≈ $0.792 |

### Additional model requests

On 46 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 445 | Baseline | — |
| gpt-6.1-terra | 277 | -168 | 4 |
| gpt-6.2-sol | 964 | +519 | 46 |
| gpt-6.3-astra | 696 | +251 | 42 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 67 | 69 | 68 | 68 | 67 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 50 | 50 | 50 | 50 | 50 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 7 | 6 | 6 | 6 | 6 |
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
