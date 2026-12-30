# Calendar days and tile edges

[Calendar Day](https://dmoliveira.github.io/renderfolio/?prompt=807&iteration=Run%201&grid=2%C3%972&viewport=960) · [Tile Boundaries](https://dmoliveira.github.io/renderfolio/?prompt=811&iteration=Run%201&grid=2%C3%972&viewport=960) · [Run the checks](reproducing.md#replay-calendar-and-grid-cases)

The two problems ask when a boundary belongs to the next interval. Advance to the same local hour tomorrow and the hour might occur twice or never. Move a rectangle to the edge of a tile and there may be no area in the next cell.

These checks call each saved program’s JavaScript directly in a network-blocked iframe. The [adapters](../scripts/replay-boundary-checks.mjs) translate the inputs and normalize the return types. The [reference functions](../scripts/boundary-cases.mjs) run separately. Each complete replay uses **36,108 calls** across the eight programs.

## Calendar Day

Check all 1,440 local minutes on March 7 and October 31, 2026 in New York plus 30 times near month and year boundaries. Repeat the same inputs in browsers set to UTC and Tokyo. The reference looks up all possible instants by enumerating New York clock readings minute by minute. The comparison uses exact timestamps, including the choice of offset in November.

For example, the next day after March 7 at 02:30 would land in the missing hour. Luna, Sol and Astra move it forward to 03:30 by default. Terra reports a range error. Both policies can satisfy the [prompt](../prompts/807.md) when specified. For November 1 at 01:30, each implementation selects the first occurrence.

| Next day in New York | Cases per browser zone | Fixed 24-hour step, errors | Errors in each model |
| --- | ---: | ---: | ---: |
| Unique times on March 8 | 1,380 | 1,260 | 0 |
| Skipped hour | 60 | 0 with shift forward, 60 with rejection | 0 |
| Unique times on November 1 | 1,380 | 1,320 | 0 |
| Repeated hour | 60 | 0 | 0 |
| Month and year boundaries | 30 | 0 | 0 |

A fixed 24-hour step misses **2,580 ordinary minutes**. For example, noon on March 7 becomes 13:00 on March 8. Noon on October 31 becomes 11:00 on November 1. All four programs return noon in both cases. Changing the browser’s time zone did not change any result.

## Tile Boundaries

A 16 × 16 box starting at the origin fills cell (0, 0). The formula in the [prompt](../prompts/811.md) also picks the three neighbors touching its right or bottom edge when used on both axes. A box needs positive overlap on **both** axes to occupy a tile. The reference intersects each box with each tile on a bounded grid. All test inputs fit within that grid.

| Test | Boxes | Original inclusive rule, errors | Errors in each model |
| --- | ---: | ---: | ---: |
| Edge exactly on a tile | 196 | 196 | 0 |
| Width or height of zero | 147 | 147 | 0 |
| Corner contact or crossing | 196 | 98 | 0 |
| Negative positions ending on an edge | 32 | 32 | 0 |
| Just inside or outside a boundary | 588 | 0 | 0 |
| Mixed boxes at eighth-pixel precision | 2,048 | 30 | 0 |
| **All boxes** | **3,207** | **503** | **0** |

The original column uses floor at both ends and visits the upper tile inclusively. Even after discarding empty boxes it misses **356 cases**. Testing only the mixed boxes would expose 30. The four implementations agree with the reference down to offsets of 1/1,024 pixel in the targeted cases.

## Repeatability

| Model | Calendar in UTC | Calendar in Tokyo | Tiles | Same counts on replay |
| --- | ---: | ---: | ---: | --- |
| GPT-6 Luna | 2,910/2,910 | 2,910/2,910 | 3,207/3,207 | Yes |
| GPT-6.1 Terra | 2,910/2,910 | 2,910/2,910 | 3,207/3,207 | Yes |
| GPT-6.2 Sol | 2,910/2,910 | 2,910/2,910 | 3,207/3,207 | Yes |
| GPT-6.3 Astra | 2,910/2,910 | 2,910/2,910 | 3,207/3,207 | Yes |

Both replays returned the same [calendar](observations/807/checks.jsonl) and [tile](observations/811/checks.jsonl) summaries, including the archived program digests. The [tests](../scripts/test-boundary-cases.mjs) also verify the baseline counts. For the calendar test we used the default policy in each submission. For the grid test we compared lists of coordinates after sorting, retaining duplicates. These results cover the called functions on these inputs. They do not score interface design, embedded test quality, invalid dates or performance.

## Original generation records

These first submissions ran on December 26, 2026 UTC at xhigh. Each prompt used one shared brief and engine. All four models had the same five-minute allowance. All finished normally.

The browser replays used the saved programs. Their time is excluded below. Input includes cached tokens. USD estimates use the [archived API prices](../public/prices-2026-12-25.json). They do not measure subscription charges. Select a prompt number for its brief or a model for the original measurements.

| Prompt | Model | Seconds | Input | Cached | Output | Est. USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [807](../prompts/807.md) Calendar Day | [GPT-6 Luna](../public/runs/807/luna/01/metadata.json) | 282.12 | 182,381 | 162,549 | 14,391 | $0.0108 |
| [807](../prompts/807.md) Calendar Day | [GPT-6.1 Terra](../public/runs/807/terra/01/metadata.json) | 139.81 | 88,641 | 78,858 | 5,769 | $0.0426 |
| [807](../prompts/807.md) Calendar Day | [GPT-6.2 Sol](../public/runs/807/sol/01/metadata.json) | 297.81 | 486,404 | 466,203 | 11,557 | $0.2026 |
| [807](../prompts/807.md) Calendar Day | [GPT-6.3 Astra](../public/runs/807/astra/01/metadata.json) | 294.29 | 413,733 | 390,963 | 9,863 | $0.7331 |
| [811](../prompts/811.md) Tile Boundaries | [GPT-6 Luna](../public/runs/811/luna/01/metadata.json) | 282.18 | 250,204 | 220,936 | 14,522 | $0.0124 |
| [811](../prompts/811.md) Tile Boundaries | [GPT-6.1 Terra](../public/runs/811/terra/01/metadata.json) | 213.46 | 123,141 | 106,330 | 7,273 | $0.0585 |
| [811](../prompts/811.md) Tile Boundaries | [GPT-6.2 Sol](../public/runs/811/sol/01/metadata.json) | 294.20 | 613,854 | 585,800 | 13,076 | $0.2454 |
| [811](../prompts/811.md) Tile Boundaries | [GPT-6.3 Astra](../public/runs/811/astra/01/metadata.json) | 299.85 | 230,123 | 212,903 | 11,508 | $0.6832 |
