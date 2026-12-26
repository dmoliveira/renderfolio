# Four-model benchmark

Snapshot from 2026-12-26 03:53 UTC. **637 of 3,572 verified** across 893 prompts. [Compare the 154 complete sets](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) or inspect the [full matrix](https://dmoliveira.github.io/renderfolio/?tab=Progress).

## Coverage

Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.

| Model | Verified | On first try | Awaiting check | Running | Held | Queued |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 160 | 159 | 3 | 4 | 1 | 725 |
| gpt-6.1-terra | 162 | 161 | 2 | 3 | 0 | 726 |
| gpt-6.2-sol | 158 | 154 | 2 | 5 | 0 | 728 |
| gpt-6.3-astra | 157 | 152 | 4 | 4 | 0 | 728 |

## Work across all finished attempts

Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.

| Model | Finished | Retries | Held attempts | At limit | Hours | Tokens | Partial | Missing usage | Priced | Est. USD |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpt-6-luna | 166 | 2 | 3 | 93 | 13.88 | 41,211,451 | 84 | 8 | 158 | ≈ $1.818 |
| gpt-6.1-terra | 165 | 1 | 1 | 4 | 8.14 | 29,085,981 | 4 | 0 | 165 | ≈ $10.635 |
| gpt-6.2-sol | 168 | 7 | 8 | 75 | 15.29 | 114,778,102 | 67 | 4 | 164 | ≈ $40.861 |
| gpt-6.3-astra | 166 | 5 | 5 | 65 | 14.92 | 70,504,195 | 59 | 8 | 158 | ≈ $135.029 |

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
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | 42 | 42 | 41 | 42 | 41 |
| [Visual art and motion](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20art%20and%20motion) | 50 | 30 | 30 | 30 | 29 | 29 |
| [3D objects and materials](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20objects%20and%20materials) | 50 | 0 | 0 | 0 | 0 | 0 |
| [3D worlds](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=3D%20worlds) | 80 | 0 | 0 | 0 | 0 | 0 |
| [Image editing and asset handling](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Image%20editing%20and%20asset%20handling) | 70 | 8 | 10 | 9 | 9 | 8 |
| [Physical simulation](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Physical%20simulation) | 100 | 5 | 5 | 5 | 5 | 5 |
| [Visual applications](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Visual%20applications) | 70 | 10 | 10 | 10 | 10 | 10 |
| [Games and interactive systems](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Games%20and%20interactive%20systems) | 150 | 9 | 9 | 8 | 9 | 8 |
| [Diagrams and data visualization](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Diagrams%20and%20data%20visualization) | 50 | 5 | 5 | 5 | 5 | 5 |
| [Reasoning and problem solving](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Reasoning%20and%20problem%20solving) | 50 | 10 | 10 | 9 | 9 | 9 |
| [Software engineering](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Software%20engineering) | 50 | 9 | 9 | 9 | 8 | 8 |
| [Audio and music](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Audio%20and%20music) | 50 | 5 | 5 | 5 | 4 | 4 |

See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py).
