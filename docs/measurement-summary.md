# Four-model benchmark

Snapshot from 2026-12-31 09:36 UTC. **2,027 of 3,572 verified** across 893 prompts. [Compare the 497 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 500 | 461 | 0 | 0 | 10 | 383 |
| gpt-6.1-terra | 510 | 504 | 0 | 0 | 0 | 383 |
| gpt-6.2-sol | 507 | 477 | 0 | 0 | 3 | 383 |
| gpt-6.3-astra | 510 | 495 | 0 | 0 | 0 | 383 |

## First attempts with a five-minute limit

All four models received the same inputs on **391 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 142 | 225 | 24 | 367/391 (93.9%) |
| gpt-6.1-terra | 373 | 16 | 2 | 389/391 (99.5%) |
| gpt-6.2-sol | 184 | 187 | 20 | 371/391 (94.9%) |
| gpt-6.3-astra | 218 | 166 | 7 | 384/391 (98.2%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 562 | 52 | 62 | 375 | 46.02 | 134,412,636 | 369 | 8 | 554 | ≈ $6.099 |
| gpt-6.1-terra | 516 | 6 | 6 | 45 | 28.74 | 97,249,219 | 46 | 0 | 516 | ≈ $33.859 |
| gpt-6.2-sol | 547 | 37 | 40 | 295 | 46.35 | 318,935,766 | 289 | 4 | 543 | ≈ $117.384 |
| gpt-6.3-astra | 525 | 15 | 15 | 247 | 44.33 | 189,458,547 | 243 | 8 | 517 | ≈ $379.209 |

### Why attempts were held

Each held attempt appears once, including earlier tries that a later result replaced. A stop at the disk reserve cuts the recording short. These runs are excluded from time comparisons. [Compare counts, tokens, time and costs by model](https://dmoliveira.github.io/renderfolio/?tab=Progress&attempts=1).

| Cause | Luna | Terra | Sol | Astra | Total | Priced | Partial prices | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Browser error | 9 | 2 | 30 | 5 | 46 | 45/46 | 32 | ≈ $9.283 |
| Incomplete script | 35 | 0 | 1 | 0 | 36 | 36/36 | 36 | ≈ $0.418 |
| No file saved | 13 | 1 | 3 | 3 | 20 | 20/20 | 20 | ≈ $0.691 |
| Low disk space | 4 | 2 | 4 | 3 | 13 | 13/13 | 13 | ≈ $1.714 |
| Service unavailable | 0 | 0 | 0 | 3 | 3 | 0/3 | 0 | — |
| Obstructed opening view | 0 | 0 | 1 | 1 | 2 | 2/2 | 1 | ≈ $0.994 |
| Audio playback failed | 1 | 0 | 0 | 0 | 1 | 1/1 | 1 | ≈ $0.012 |
| No change during playback | 0 | 0 | 1 | 0 | 1 | 1/1 | 1 | ≈ $0.072 |
| Rate limit | 0 | 1 | 0 | 0 | 1 | 1/1 | 1 | ≈ $0.005 |

## Matched first attempts

The following medians use **85 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 282.1 | 267,160.0 | 238,260.0 | 14,116.0 | 279,252.0 | ≈ $0.012 |
| gpt-6.1-terra | 157.5 | 132,464.0 | 112,277.0 | 6,686.0 | 141,906.0 | ≈ $0.057 |
| gpt-6.2-sol | 292.1 | 653,543.0 | 627,735.0 | 11,789.0 | 664,165.0 | ≈ $0.242 |
| gpt-6.3-astra | 289.6 | 430,220.0 | 399,001.0 | 10,823.0 | 441,100.0 | ≈ $0.797 |

A browser from a previous run may have been open during 9 of these prompts. [Compare the remaining 76](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1&overlap=exclude) or [review the timing audit](browser-audit.md).

### Additional model requests

On 63 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 682 | Baseline | — |
| gpt-6.1-terra | 417 | -265 | 5 |
| gpt-6.2-sol | 1408 | +726 | 62 |
| gpt-6.3-astra | 1025 | +343 | 58 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 94 | 96 | 96 | 96 | 94 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 50 | 50 | 50 | 50 | 50 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 48 | 50 | 50 | 50 | 48 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 74 | 80 | 78 | 80 | 72 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 70 | 70 | 69 | 70 | 69 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 19 | 19 | 19 | 19 | 19 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 23 | 23 | 23 | 23 | 23 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 22 | 22 | 22 | 22 | 22 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 16 | 16 | 16 | 16 | 16 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 21 | 21 | 21 | 21 | 21 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 20 | 20 | 20 | 20 | 20 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 16 | 16 | 16 | 16 | 16 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
