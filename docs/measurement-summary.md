# Four-model benchmark

Snapshot from 2026-12-26 02:17 UTC. **325 of 3,572 verified** across 893 prompts. [Compare the 79 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 83 | 82 | 0 | 4 | 0 | 806 |
| gpt-6.1-terra | 83 | 82 | 2 | 2 | 0 | 806 |
| gpt-6.2-sol | 80 | 77 | 0 | 5 | 0 | 808 |
| gpt-6.3-astra | 79 | 74 | 0 | 4 | 0 | 810 |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 84 | 1 | 1 | 31 | 7.35 | 24,281,069 | 23 | 8 | 76 | ≈ $1.022 |
| gpt-6.1-terra | 86 | 1 | 1 | 1 | 3.96 | 15,291,117 | 1 | 0 | 86 | ≈ $5.836 |
| gpt-6.2-sol | 85 | 5 | 5 | 17 | 8.45 | 75,785,891 | 10 | 4 | 81 | ≈ $25.490 |
| gpt-6.3-astra | 84 | 5 | 5 | 14 | 8.20 | 46,586,839 | 8 | 8 | 76 | ≈ $81.194 |

## Matched first attempts

The following medians use **33 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 284.3 | 315,055.0 | 280,407.0 | 14,205.0 | 329,471.0 | ≈ $0.013 |
| gpt-6.1-terra | 158.4 | 134,226.0 | 112,277.0 | 7,653.0 | 142,385.0 | ≈ $0.060 |
| gpt-6.2-sol | 292.4 | 813,561.0 | 761,860.0 | 12,694.0 | 825,424.0 | ≈ $0.268 |
| gpt-6.3-astra | 291.0 | 498,819.0 | 461,716.0 | 11,226.0 | 507,308.0 | ≈ $0.881 |

### Additional model requests

On 11 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 112 | Baseline | — |
| gpt-6.1-terra | 81 | -31 | 3 |
| gpt-6.2-sol | 247 | +135 | 11 |
| gpt-6.3-astra | 194 | +82 | 11 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 24 | 24 | 23 | 23 | 23 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 14 | 14 | 14 | 13 | 13 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 0 | 0 | 0 | 0 | 0 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 0 | 0 | 0 | 0 | 0 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 3 | 3 | 2 | 2 | 2 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 2 | 2 | 2 | 2 | 2 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 3 | 3 | 2 | 2 | 2 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 2 | 2 | 2 | 2 | 2 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 2 | 2 | 2 | 2 | 2 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 2 | 2 | 2 | 2 | 2 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 2 | 2 | 2 | 2 | 2 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 2 | 2 | 2 | 2 | 2 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
