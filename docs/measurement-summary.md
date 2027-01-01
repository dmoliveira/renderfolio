# Four-model benchmark

Snapshot from 2027-01-01 01:52 UTC. **2,107 of 3,572 verified** across 893 prompts. [Compare the 517 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 520 | 480 | 0 | 0 | 10 | 363 |
| gpt-6.1-terra | 530 | 524 | 0 | 0 | 0 | 363 |
| gpt-6.2-sol | 527 | 497 | 0 | 0 | 3 | 363 |
| gpt-6.3-astra | 530 | 515 | 0 | 0 | 0 | 363 |

## First attempts with a five-minute limit

All four models received the same inputs on **407 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 149 | 233 | 25 | 382/407 (93.9%) |
| gpt-6.1-terra | 389 | 16 | 2 | 405/407 (99.5%) |
| gpt-6.2-sol | 192 | 195 | 20 | 387/407 (95.1%) |
| gpt-6.3-astra | 233 | 167 | 7 | 400/407 (98.3%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 583 | 53 | 63 | 384 | 47.67 | 139,857,452 | 378 | 8 | 575 | ≈ $6.347 |
| gpt-6.1-terra | 536 | 6 | 6 | 45 | 29.64 | 100,515,810 | 46 | 0 | 536 | ≈ $35.160 |
| gpt-6.2-sol | 567 | 37 | 40 | 306 | 48.00 | 330,103,305 | 300 | 4 | 563 | ≈ $121.951 |
| gpt-6.3-astra | 545 | 15 | 15 | 252 | 45.95 | 196,514,805 | 248 | 8 | 537 | ≈ $396.131 |

### Why attempts were held

Each held attempt appears once, including earlier tries that a later result replaced. A stop at the disk reserve cuts the recording short. These runs are excluded from time comparisons. [Compare counts, tokens, time and costs by model](https://dmoliveira.github.io/renderfolio/?tab=Progress&attempts=1).

| Cause | Luna | Terra | Sol | Astra | Total | Priced | Partial prices | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Browser error | 10 | 2 | 30 | 5 | 47 | 46/47 | 32 | ≈ $9.294 |
| Incomplete script | 35 | 0 | 1 | 0 | 36 | 36/36 | 36 | ≈ $0.418 |
| No file saved | 13 | 1 | 3 | 3 | 20 | 20/20 | 20 | ≈ $0.691 |
| Low disk space | 4 | 2 | 4 | 3 | 13 | 13/13 | 13 | ≈ $1.714 |
| Service unavailable | 0 | 0 | 0 | 3 | 3 | 0/3 | 0 | — |
| Obstructed opening view | 0 | 0 | 1 | 1 | 2 | 2/2 | 1 | ≈ $0.994 |
| Audio playback failed | 1 | 0 | 0 | 0 | 1 | 1/1 | 1 | ≈ $0.012 |
| No change during playback | 0 | 0 | 1 | 0 | 1 | 1/1 | 1 | ≈ $0.072 |
| Rate limit | 0 | 1 | 0 | 0 | 1 | 1/1 | 1 | ≈ $0.005 |

## Matched first attempts

The following medians use **91 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 277.8 | 267,160.0 | 238,260.0 | 14,148.0 | 279,252.0 | ≈ $0.012 |
| gpt-6.1-terra | 157.5 | 134,226.0 | 119,037.0 | 6,714.0 | 142,385.0 | ≈ $0.058 |
| gpt-6.2-sol | 292.1 | 651,787.0 | 618,760.0 | 11,900.0 | 664,157.0 | ≈ $0.242 |
| gpt-6.3-astra | 289.3 | 413,733.0 | 385,756.0 | 10,856.0 | 423,815.0 | ≈ $0.827 |

A browser from a previous run may have been open during 9 of these prompts. [Compare the remaining 82](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1&overlap=exclude) or [review the timing audit](browser-audit.md).

### Additional model requests

On 69 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 747 | Baseline | — |
| gpt-6.1-terra | 459 | -288 | 5 |
| gpt-6.2-sol | 1532 | +785 | 68 |
| gpt-6.3-astra | 1114 | +367 | 64 |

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
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 39 | 39 | 39 | 39 | 39 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 23 | 23 | 23 | 23 | 23 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 22 | 22 | 22 | 22 | 22 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 16 | 16 | 16 | 16 | 16 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 21 | 21 | 21 | 21 | 21 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 20 | 20 | 20 | 20 | 20 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 16 | 16 | 16 | 16 | 16 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
