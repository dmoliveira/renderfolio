# Four-model benchmark

Snapshot from 2026-12-26 04:37 UTC. **797 of 3,572 verified** across 893 prompts. [Compare the 197 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 200 | 198 | 1 | 5 | 0 | 687 |
| gpt-6.1-terra | 201 | 200 | 1 | 3 | 0 | 688 |
| gpt-6.2-sol | 198 | 191 | 1 | 4 | 1 | 689 |
| gpt-6.3-astra | 198 | 193 | 1 | 3 | 0 | 691 |

## First attempts with a five-minute limit

All four models received the same inputs on **167 shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.

| Model | Verified on normal exit | Verified at limit | Held | Verified total |
| --- | --- | --- | --- | --- |
| gpt-6-luna | 61 | 104 | 2 | 165/167 (98.8%) |
| gpt-6.1-terra | 163 | 4 | 0 | 167/167 (100.0%) |
| gpt-6.2-sol | 67 | 92 | 8 | 159/167 (95.2%) |
| gpt-6.3-astra | 81 | 84 | 2 | 165/167 (98.8%) |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 204 | 3 | 3 | 119 | 16.91 | 49,378,592 | 109 | 8 | 196 | ≈ $2.193 |
| gpt-6.1-terra | 203 | 1 | 1 | 4 | 10.09 | 35,313,035 | 4 | 0 | 203 | ≈ $12.934 |
| gpt-6.2-sol | 209 | 9 | 10 | 103 | 18.68 | 134,788,658 | 95 | 4 | 205 | ≈ $48.461 |
| gpt-6.3-astra | 204 | 5 | 5 | 86 | 18.05 | 81,348,161 | 80 | 8 | 196 | ≈ $158.649 |

## Matched first attempts

The following medians use **44 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 274.6 | 277,450.0 | 242,230.5 | 13,604.5 | 296,043.0 | ≈ $0.012 |
| gpt-6.1-terra | 143.7 | 123,427.0 | 105,408.0 | 6,810.0 | 132,422.0 | ≈ $0.059 |
| gpt-6.2-sol | 291.4 | 728,304.0 | 698,176.5 | 11,779.0 | 739,049.5 | ≈ $0.255 |
| gpt-6.3-astra | 289.0 | 451,406.5 | 419,783.0 | 10,852.0 | 462,676.5 | ≈ $0.847 |

### Additional model requests

On 22 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 210 | Baseline | — |
| gpt-6.1-terra | 138 | -72 | 3 |
| gpt-6.2-sol | 473 | +263 | 22 |
| gpt-6.3-astra | 355 | +145 | 21 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 46 | 46 | 46 | 45 | 45 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 37 | 37 | 37 | 37 | 37 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 1 | 1 | 1 | 1 | 1 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 1 | 1 | 1 | 1 | 1 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 12 | 13 | 12 | 12 | 12 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 9 | 9 | 9 | 9 | 9 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 13 | 13 | 12 | 13 | 12 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 12 | 12 | 12 | 12 | 12 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 9 | 9 | 8 | 8 | 8 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 13 | 13 | 13 | 13 | 13 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 12 | 12 | 12 | 12 | 12 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 8 | 8 | 8 | 8 | 8 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
