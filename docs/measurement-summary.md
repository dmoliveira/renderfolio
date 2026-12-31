# Four-model benchmark

Snapshot from 2026-12-31 04:50 UTC. **1,971 of 3,572 verified** across 893 prompts. [Compare the 483 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 486 | 447 | 0 | 0 | 10 | 397 |
| gpt-6.1-terra | 496 | 490 | 0 | 0 | 0 | 397 |
| gpt-6.2-sol | 493 | 463 | 0 | 0 | 3 | 397 |
| gpt-6.3-astra | 496 | 481 | 0 | 0 | 0 | 397 |

## First attempts with a five-minute limit

All four models received the same inputs on **385 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 140 | 221 | 24 | 361/385 (93.8%) |
| gpt-6.1-terra | 367 | 16 | 2 | 383/385 (99.5%) |
| gpt-6.2-sol | 179 | 186 | 20 | 365/385 (94.8%) |
| gpt-6.3-astra | 213 | 165 | 7 | 378/385 (98.2%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 548 | 52 | 62 | 364 | 44.86 | 130,795,035 | 358 | 8 | 540 | ≈ $5.936 |
| gpt-6.1-terra | 502 | 6 | 6 | 43 | 28.00 | 93,620,776 | 44 | 0 | 502 | ≈ $32.903 |
| gpt-6.2-sol | 533 | 37 | 40 | 288 | 45.20 | 310,296,742 | 282 | 4 | 529 | ≈ $114.513 |
| gpt-6.3-astra | 511 | 15 | 15 | 241 | 43.19 | 183,550,601 | 237 | 8 | 503 | ≈ $367.913 |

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

The following medians use **83 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 282.1 | 267,160.0 | 238,260.0 | 14,148.0 | 276,992.0 | ≈ $0.012 |
| gpt-6.1-terra | 158.4 | 131,894.0 | 110,999.0 | 6,714.0 | 139,143.0 | ≈ $0.057 |
| gpt-6.2-sol | 292.1 | 653,543.0 | 627,735.0 | 11,842.0 | 664,165.0 | ≈ $0.242 |
| gpt-6.3-astra | 289.6 | 428,680.0 | 390,963.0 | 10,823.0 | 438,492.0 | ≈ $0.795 |

A browser from a previous run may have been open during 9 of these prompts. [Compare the remaining 74](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1&overlap=exclude) or [review the timing audit](browser-audit.md).

### Additional model requests

On 61 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 656 | Baseline | — |
| gpt-6.1-terra | 402 | -254 | 5 |
| gpt-6.2-sol | 1365 | +709 | 60 |
| gpt-6.3-astra | 987 | +331 | 56 |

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
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 56 | 56 | 55 | 56 | 55 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 19 | 19 | 19 | 19 | 19 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 23 | 23 | 23 | 23 | 23 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 22 | 22 | 22 | 22 | 22 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 16 | 16 | 16 | 16 | 16 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 21 | 21 | 21 | 21 | 21 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 20 | 20 | 20 | 20 | 20 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 16 | 16 | 16 | 16 | 16 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
