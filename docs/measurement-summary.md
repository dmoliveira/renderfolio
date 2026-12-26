# Four-model benchmark

Snapshot from 2026-12-26 03:04 UTC. **478 of 3,572 verified** across 893 prompts. [Compare the 118 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 120 | 119 | 6 | 4 | 0 | 763 |
| gpt-6.1-terra | 122 | 121 | 4 | 3 | 0 | 764 |
| gpt-6.2-sol | 118 | 115 | 4 | 4 | 0 | 767 |
| gpt-6.3-astra | 118 | 113 | 4 | 4 | 0 | 767 |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 127 | 1 | 1 | 58 | 10.70 | 34,410,105 | 49 | 8 | 119 | ≈ $1.475 |
| gpt-6.1-terra | 127 | 1 | 1 | 1 | 5.94 | 22,622,535 | 1 | 0 | 127 | ≈ $8.365 |
| gpt-6.2-sol | 127 | 5 | 5 | 37 | 11.88 | 100,744,159 | 30 | 4 | 123 | ≈ $34.606 |
| gpt-6.3-astra | 127 | 5 | 5 | 31 | 11.69 | 61,527,441 | 25 | 8 | 119 | ≈ $112.677 |

## Matched first attempts

The following medians use **41 common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1).

| Model | Seconds | Input | Cached input | Output | Total tokens | Est. USD |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 276.6 | 283,523.0 | 245,070.0 | 13,959.0 | 305,095.0 | ≈ $0.012 |
| gpt-6.1-terra | 151.1 | 129,881.0 | 110,999.0 | 7,368.0 | 138,225.0 | ≈ $0.059 |
| gpt-6.2-sol | 292.4 | 744,244.0 | 720,038.0 | 12,155.0 | 755,842.0 | ≈ $0.257 |
| gpt-6.3-astra | 289.6 | 469,775.0 | 439,794.0 | 10,929.0 | 481,154.0 | ≈ $0.851 |

### Additional model requests

On 19 of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.

| Model | Usage updates | Difference from Luna | Prompts with extra steps |
| --- | --- | --- | --- |
| gpt-6-luna | 187 | Baseline | — |
| gpt-6.1-terra | 124 | -63 | 3 |
| gpt-6.2-sol | 415 | +228 | 19 |
| gpt-6.3-astra | 318 | +131 | 18 |

## Verified by area

| Area | Prompts | Luna | Terra | Sol | Astra | Complete sets |
| --- | --- | --- | --- | --- | --- | --- |
| [3D scenes](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20scenes) | 3 | 3 | 3 | 3 | 3 | 3 |
| [Games](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games) | 7 | 7 | 7 | 7 | 7 | 7 |
| [Art](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Art) | 5 | 5 | 5 | 5 | 5 | 5 |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Grand%20Challenges) | 12 | 12 | 12 | 12 | 12 | 12 |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 36 | 38 | 36 | 36 | 36 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 22 | 22 | 21 | 21 | 21 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 0 | 0 | 0 | 0 | 0 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 0 | 0 | 0 | 0 | 0 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 6 | 6 | 6 | 6 | 6 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 2 | 2 | 2 | 2 | 2 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 6 | 6 | 6 | 6 | 6 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 6 | 6 | 5 | 5 | 5 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 2 | 2 | 2 | 2 | 2 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 6 | 6 | 6 | 6 | 6 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 5 | 5 | 5 | 5 | 5 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 2 | 2 | 2 | 2 | 2 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
