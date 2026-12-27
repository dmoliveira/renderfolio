# Four-model benchmark

Snapshot from 2026-12-27 03:44 UTC. **1,355 of 3,572 verified** across 893 prompts. [Compare the 334 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 338 | 323 | 0 | 2 | 2 | 551 |
| gpt-6.1-terra | 341 | 338 | 0 | 1 | 0 | 551 |
| gpt-6.2-sol | 339 | 325 | 0 | 0 | 0 | 554 |
| gpt-6.3-astra | 337 | 329 | 0 | 1 | 0 | 555 |

## First attempts with a five-minute limit

All four models received the same inputs on **306 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 113 | 175 | 18 | 288/306 (94.1%) |
| gpt-6.1-terra | 291 | 13 | 2 | 304/306 (99.3%) |
| gpt-6.2-sol | 141 | 151 | 14 | 292/306 (95.4%) |
| gpt-6.3-astra | 170 | 131 | 5 | 301/306 (98.4%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 361 | 20 | 23 | 218 | 29.49 | 84,688,416 | 208 | 8 | 353 | ≈ $3.884 |
| gpt-6.1-terra | 344 | 3 | 3 | 15 | 18.45 | 57,390,001 | 15 | 0 | 344 | ≈ $21.529 |
| gpt-6.2-sol | 355 | 16 | 16 | 172 | 30.63 | 215,631,678 | 163 | 4 | 351 | ≈ $79.305 |
| gpt-6.3-astra | 345 | 8 | 8 | 138 | 29.55 | 125,129,501 | 132 | 8 | 337 | ≈ $254.399 |

## Matched first attempts

The following medians use **73 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 274.2 | 255,245.0 | 233,709.0 | 13,931.0 | 267,713.0 | ≈ $0.011 |
| gpt-6.1-terra | 161.4 | 122,982.0 | 102,850.0 | 6,686.0 | 131,376.0 | ≈ $0.056 |
| gpt-6.2-sol | 291.3 | 627,245.0 | 600,684.0 | 11,863.0 | 638,706.0 | ≈ $0.238 |
| gpt-6.3-astra | 289.3 | 394,662.0 | 373,821.0 | 10,823.0 | 405,590.0 | ≈ $0.790 |

### Additional model requests

On 51 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 504 | Baseline | — |
| gpt-6.1-terra | 313 | -191 | 4 |
| gpt-6.2-sol | 1074 | +570 | 51 |
| gpt-6.3-astra | 774 | +270 | 46 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 93 | 96 | 96 | 96 | 93 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 50 | 50 | 50 | 50 | 50 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 7 | 7 | 7 | 6 | 6 |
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
