# Four-model benchmark

Snapshot from 2026-12-29 22:25 UTC. **1,885 of 3,572 verified** across 893 prompts. [Compare the 458 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 461 | 428 | 0 | 0 | 15 | 417 |
| gpt-6.1-terra | 476 | 470 | 0 | 0 | 0 | 417 |
| gpt-6.2-sol | 472 | 447 | 0 | 0 | 4 | 417 |
| gpt-6.3-astra | 476 | 461 | 0 | 0 | 0 | 417 |

## First attempts with a five-minute limit

All four models received the same inputs on **381 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 138 | 219 | 24 | 357/381 (93.7%) |
| gpt-6.1-terra | 363 | 16 | 2 | 379/381 (99.5%) |
| gpt-6.2-sol | 176 | 185 | 20 | 361/381 (94.8%) |
| gpt-6.3-astra | 211 | 163 | 7 | 374/381 (98.2%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 522 | 46 | 61 | 342 | 42.71 | 124,336,480 | 336 | 8 | 514 | ≈ $5.644 |
| gpt-6.1-terra | 482 | 6 | 6 | 42 | 26.78 | 89,226,378 | 43 | 0 | 482 | ≈ $31.376 |
| gpt-6.2-sol | 506 | 30 | 34 | 271 | 43.00 | 296,088,330 | 264 | 4 | 502 | ≈ $109.131 |
| gpt-6.3-astra | 491 | 15 | 15 | 226 | 41.53 | 176,174,696 | 222 | 8 | 483 | ≈ $352.304 |

### Why attempts were held

Each held attempt appears once, including earlier tries that a later result replaced. A stop at the disk reserve cuts the recording short. These runs are excluded from time comparisons. [Compare counts, tokens, time and costs by model](https://dmoliveira.github.io/renderfolio/?tab=Progress&attempts=1).

| Cause | Luna | Terra | Sol | Astra | Total | Priced | Partial prices | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Browser error | 8 | 2 | 26 | 5 | 41 | 40/41 | 27 | ≈ $8.654 |
| Incomplete script | 35 | 0 | 1 | 0 | 36 | 36/36 | 36 | ≈ $0.418 |
| No file saved | 13 | 1 | 2 | 3 | 19 | 19/19 | 19 | ≈ $0.474 |
| Low disk space | 4 | 2 | 3 | 3 | 12 | 12/12 | 12 | ≈ $1.610 |
| Service unavailable | 0 | 0 | 0 | 3 | 3 | 0/3 | 0 | — |
| Obstructed opening view | 0 | 0 | 1 | 1 | 2 | 2/2 | 1 | ≈ $0.994 |
| Audio playback failed | 1 | 0 | 0 | 0 | 1 | 1/1 | 1 | ≈ $0.012 |
| No change during playback | 0 | 0 | 1 | 0 | 1 | 1/1 | 1 | ≈ $0.072 |
| Rate limit | 0 | 1 | 0 | 0 | 1 | 1/1 | 1 | ≈ $0.005 |

## Matched first attempts

The following medians use **82 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 279.3 | 264,805.5 | 237,595.0 | 14,132.0 | 274,621.0 | ≈ $0.012 |
| gpt-6.1-terra | 158.9 | 130,887.5 | 109,751.0 | 6,878.0 | 138,684.0 | ≈ $0.056 |
| gpt-6.2-sol | 292.1 | 652,665.0 | 623,247.5 | 11,852.5 | 664,161.0 | ≈ $0.241 |
| gpt-6.3-astra | 289.4 | 421,599.5 | 389,988.0 | 10,790.5 | 431,846.5 | ≈ $0.795 |

A browser from a previous run may have been open during 9 of these prompts. [Compare the remaining 73](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1&overlap=exclude) or [review the timing audit](browser-audit.md).

### Additional model requests

On 60 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 645 | Baseline | — |
| gpt-6.1-terra | 396 | -249 | 5 |
| gpt-6.2-sol | 1334 | +689 | 59 |
| gpt-6.3-astra | 969 | +324 | 55 |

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
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 69 | 80 | 77 | 80 | 67 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 36 | 36 | 36 | 36 | 36 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 19 | 19 | 18 | 19 | 18 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 23 | 23 | 23 | 23 | 23 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 22 | 22 | 22 | 22 | 22 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 16 | 16 | 16 | 16 | 16 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 21 | 21 | 21 | 21 | 21 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 20 | 20 | 20 | 20 | 20 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 16 | 16 | 16 | 16 | 16 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
