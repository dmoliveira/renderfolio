# Four-model benchmark

Snapshot from 2026-12-30 02:41 UTC. **1,922 of 3,572 verified** across 893 prompts. [Compare the 470 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 474 | 436 | 0 | 0 | 10 | 409 |
| gpt-6.1-terra | 484 | 478 | 0 | 0 | 0 | 409 |
| gpt-6.2-sol | 480 | 453 | 0 | 0 | 4 | 409 |
| gpt-6.3-astra | 484 | 469 | 0 | 0 | 0 | 409 |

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
| gpt-6-luna | 535 | 51 | 61 | 354 | 43.79 | 127,740,448 | 348 | 8 | 527 | ≈ $5.795 |
| gpt-6.1-terra | 490 | 6 | 6 | 43 | 27.29 | 90,944,605 | 44 | 0 | 490 | ≈ $31.990 |
| gpt-6.2-sol | 518 | 34 | 38 | 280 | 43.96 | 301,892,748 | 274 | 4 | 514 | ≈ $111.400 |
| gpt-6.3-astra | 499 | 15 | 15 | 234 | 42.20 | 178,781,807 | 230 | 8 | 491 | ≈ $358.528 |

### Why attempts were held

Each held attempt appears once, including earlier tries that a later result replaced. A stop at the disk reserve cuts the recording short. These runs are excluded from time comparisons. [Compare counts, tokens, time and costs by model](https://dmoliveira.github.io/renderfolio/?tab=Progress&attempts=1).

| Cause | Luna | Terra | Sol | Astra | Total | Priced | Partial prices | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Browser error | 8 | 2 | 28 | 5 | 43 | 42/43 | 29 | ≈ $8.964 |
| Incomplete script | 35 | 0 | 1 | 0 | 36 | 36/36 | 36 | ≈ $0.418 |
| No file saved | 13 | 1 | 3 | 3 | 20 | 20/20 | 20 | ≈ $0.691 |
| Low disk space | 4 | 2 | 4 | 3 | 13 | 13/13 | 13 | ≈ $1.714 |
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
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 74 | 80 | 78 | 80 | 72 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 44 | 44 | 42 | 44 | 42 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 19 | 19 | 19 | 19 | 19 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 23 | 23 | 23 | 23 | 23 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 22 | 22 | 22 | 22 | 22 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 16 | 16 | 16 | 16 | 16 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 21 | 21 | 21 | 21 | 21 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 20 | 20 | 20 | 20 | 20 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 16 | 16 | 16 | 16 | 16 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
