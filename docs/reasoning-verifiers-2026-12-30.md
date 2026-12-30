# What changes when you remove a clue?

[Five Chairs](https://dmoliveira.github.io/renderfolio/?prompt=744&iteration=Run%201&grid=2%C3%972&viewport=960) · [Witness Log](https://dmoliveira.github.io/renderfolio/?prompt=745&iteration=Run%201&grid=2%C3%972&viewport=960) · [Opening Night](https://dmoliveira.github.io/renderfolio/?prompt=746&iteration=Run%201&grid=2%C3%972&viewport=960) · [Compatible Claims](https://dmoliveira.github.io/renderfolio/?prompt=747&iteration=Run%201&grid=2%C3%972&viewport=960) · [The Hidden Test](https://dmoliveira.github.io/renderfolio/?prompt=748&iteration=Run%201&grid=2%C3%972&viewport=960)

Each of the five prompts asks for an answer and a way to test it. We operated the controls on 20 archived pages. The [driver](../scripts/replay-logic-checks.mjs) compares each displayed result with [answers computed separately](../scripts/logic-cases.mjs). The [replay instructions](reproducing.md#replay-the-reasoning-verifiers) describe how to repeat the checks.

## Five Chairs

**Turn off Eli’s clue.** You can now put Eli at the left end. All four verifiers showed exactly these orders across the two settings and restored the unique answer when the clue was turned back on.

| Active clues | Orders shown from left to right |
| --- | --- |
| All four | Ana, Ben, Eli, Dev, Cy |
| First three | Ana, Ben, Eli, Dev, Cy and also Eli, Ana, Ben, Dev, Cy |

Dev needs a seat immediately to the left of Cy. That puts them in seats 4 and 5. The Ana–Ben pair takes seats 1–2 or 2–3. Only the first option keeps Eli off both ends. The independent check tried all 120 permutations. [Read the observed seats and counts.](observations/744/checks.jsonl)

## Witness Log

**Move the train through 10:12.** Kit says the train arrived *after* the bell. An arrival exactly at the bell still contradicts that claim.

| Arrival | Witnesses contradicted | Exactly one wrong? |
| --- | --- | --- |
| 10:09 | Kit | Yes |
| 10:10, 10:11 or 10:12 | Ira, Jo, Kit | No |
| 10:13 | Ira, Jo | No |

All four pages reproduced this [sequence of verdicts](observations/745/checks.jsonl). With the log fixed at 10:12, both Ira and Jo require 10:09. Checking all 1,440 minutes of the same day independently gives one solution.

## Opening Night

**Change the rehearsal start or the curtain.** The finish at 21:40 fixes the curtain at 19:50 because the two acts and interval take 110 minutes. Doors open at 19:15. Rehearsal ends at 19:25. Intermission runs from 20:35 to 20:55.

A ten-minute overlap assumes the rehearsal is already underway when the doors open. The [prompt](../prompts/746.md) does not specify its start. All four pages showed those six times and the ten-minute case. The controls let you test two different assumptions.

| Model | Rehearsal starts at 19:20 | Curtain moves to 19:55 |
| --- | --- | --- |
| GPT-6 Luna | 5 min overlap | 21:45 finish |
| GPT-6.1 Terra | 5 min overlap | No curtain control |
| GPT-6.2 Sol | 5 min overlap | No curtain control |
| GPT-6.3 Astra | No rehearsal control | 21:45 finish |

Only the changes offered by each page count as interaction checks. [Inspect the timeline observations.](observations/746/checks.jsonl)

## Compatible Claims

**Select the four rows.** All four verifiers highlighted the selected assignment. The table entries and the two stated maximum subsets with their witnesses agreed with the independent enumeration of all 16 subsets.

| P | Q | True statements | Count |
| --- | --- | --- | ---: |
| 0 | 0 | B, C | 2 |
| 0 | 1 | C, D | 2 |
| 1 | 0 | A, B, D | 3 |
| 1 | 1 | A, C, D | 3 |

To satisfy A and B together, P must be true and Q false. That makes C false, ruling out all four together. [Read the truth values, conclusions and row selections.](observations/747/checks.jsonl)

## The Hidden Test

**Select each candidate.** All four pages marked the same mismatches against the twelve examples.

| Rule | Mismatching numbers | Matches |
| --- | --- | ---: |
| Odd | 1, 9 | 10/12 |
| Prime | 2 | 11/12 |
| Odd prime | None | 12/12 |
| Not divisible by 3 | 1, 2, 3, 4, 8, 10 | 6/12 |

Odd prime is the unique match among the four choices. A rule accepting exactly 3, 5, 7 and 11 also fits the data, but would reject 13. This last example explains the limit of the evidence. The [replay](observations/748/checks.jsonl) tests only the twelve displayed inputs.

## How to read the checks

Two replays agreed on the reported observations. The checks cover the named interactions and displayed answers. They do not grade writing, proof quality or visual design. The pages present different controls, so raw check counts should not be used as model scores.

## Original generation records

These first submissions ran on December 26, 2026 UTC at xhigh. Each prompt used one shared brief and engine. All four models had the same five-minute allowance. All finished normally.

The browser replays used the saved programs. Their time is excluded below. Input includes cached tokens. USD estimates use the [archived API prices](../public/prices-2026-12-25.json). They do not measure subscription charges. Select a prompt number for its brief or a model for the original measurements.

| Prompt | Model | Seconds | Input | Cached | Output | Est. USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [744](../prompts/744.md) Five Chairs | [GPT-6 Luna](../public/runs/744/luna/01/metadata.json) | 179.56 | 214,706 | 190,613 | 9,003 | $0.0088 |
| [744](../prompts/744.md) Five Chairs | [GPT-6.1 Terra](../public/runs/744/terra/01/metadata.json) | 93.21 | 65,926 | 57,634 | 4,592 | $0.0341 |
| [744](../prompts/744.md) Five Chairs | [GPT-6.2 Sol](../public/runs/744/sol/01/metadata.json) | 261.43 | 653,543 | 618,760 | 10,622 | $0.2377 |
| [744](../prompts/744.md) Five Chairs | [GPT-6.3 Astra](../public/runs/744/astra/01/metadata.json) | 279.90 | 500,761 | 461,716 | 10,848 | $0.9310 |
| [745](../prompts/745.md) Witness Log | [GPT-6 Luna](../public/runs/745/luna/01/metadata.json) | 192.14 | 262,451 | 245,070 | 8,405 | $0.0084 |
| [745](../prompts/745.md) Witness Log | [GPT-6.1 Terra](../public/runs/745/terra/01/metadata.json) | 93.53 | 105,464 | 92,984 | 4,255 | $0.0384 |
| [745](../prompts/745.md) Witness Log | [GPT-6.2 Sol](../public/runs/745/sol/01/metadata.json) | 290.56 | 713,513 | 685,145 | 11,401 | $0.2393 |
| [745](../prompts/745.md) Witness Log | [GPT-6.3 Astra](../public/runs/745/astra/01/metadata.json) | 298.69 | 375,401 | 345,279 | 11,650 | $0.8451 |
| [746](../prompts/746.md) Opening Night | [GPT-6 Luna](../public/runs/746/luna/01/metadata.json) | 181.68 | 169,301 | 146,948 | 8,344 | $0.0079 |
| [746](../prompts/746.md) Opening Night | [GPT-6.1 Terra](../public/runs/746/terra/01/metadata.json) | 102.99 | 84,804 | 76,125 | 4,821 | $0.0366 |
| [746](../prompts/746.md) Opening Night | [GPT-6.2 Sol](../public/runs/746/sol/01/metadata.json) | 237.43 | 359,351 | 336,043 | 9,725 | $0.1775 |
| [746](../prompts/746.md) Opening Night | [GPT-6.3 Astra](../public/runs/746/astra/01/metadata.json) | 279.19 | 390,451 | 356,807 | 10,929 | $0.8490 |
| [747](../prompts/747.md) Compatible Claims | [GPT-6 Luna](../public/runs/747/luna/01/metadata.json) | 106.96 | 64,473 | 55,385 | 5,315 | $0.0041 |
| [747](../prompts/747.md) Compatible Claims | [GPT-6.1 Terra](../public/runs/747/terra/01/metadata.json) | 74.94 | 64,006 | 56,702 | 3,556 | $0.0279 |
| [747](../prompts/747.md) Compatible Claims | [GPT-6.2 Sol](../public/runs/747/sol/01/metadata.json) | 237.54 | 530,226 | 503,231 | 9,499 | $0.1993 |
| [747](../prompts/747.md) Compatible Claims | [GPT-6.3 Astra](../public/runs/747/astra/01/metadata.json) | 250.15 | 296,757 | 269,660 | 9,183 | $0.6920 |
| [748](../prompts/748.md) The Hidden Test | [GPT-6 Luna](../public/runs/748/luna/01/metadata.json) | 175.37 | 123,371 | 112,856 | 6,079 | $0.0052 |
| [748](../prompts/748.md) The Hidden Test | [GPT-6.1 Terra](../public/runs/748/terra/01/metadata.json) | 99.01 | 81,815 | 69,967 | 3,605 | $0.0334 |
| [748](../prompts/748.md) The Hidden Test | [GPT-6.2 Sol](../public/runs/748/sol/01/metadata.json) | 287.55 | 545,142 | 518,553 | 9,295 | $0.1980 |
| [748](../prompts/748.md) The Hidden Test | [GPT-6.3 Astra](../public/runs/748/astra/01/metadata.json) | 262.28 | 249,766 | 232,963 | 9,062 | $0.5901 |
