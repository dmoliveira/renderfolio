# Were any test browsers still running?

[All matched prompts](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1) · [Exclude possible browser overlap](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1&overlap=exclude) · [Check a local batch](reproducing.md#check-for-leftover-test-browsers)

**Nine of 82 matched prompts** coincided with an earlier experiment’s browser that may still have been running. Removing those nine changes the median time by up to 5.1 seconds. The order of the four medians stays the same. These figures use the [29 December 2026 catalog](https://github.com/dmoliveira/renderfolio/blob/c0819f567913f7fd4c7efa69594a79c3a2b7b515/public/catalog.json). The live links update as the gallery grows.

## What changes when you exclude them?

Each cell compares the original 82 prompts with the remaining 73. Times are recorder seconds. Costs are median API estimates in US dollars. The gallery keeps the original sample by default and applies the filter to the totals, medians and CSV together.

| Model | Time | Input tokens | Output tokens | Est. cost |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 279.34 → 274.24 | 264,805.5 → 255,245 | 14,132 → 13,931 | $0.0119 → $0.0113 |
| GPT-6.1 Terra | 158.87 → 161.42 | 130,887.5 → 122,982 | 6,878 → 6,686 | $0.0564 → $0.0561 |
| GPT-6.2 Sol | 292.11 → 291.29 | 652,665 → 627,245 | 11,852.5 → 11,863 | $0.2411 → $0.2377 |
| GPT-6.3 Astra | 289.45 → 289.31 | 421,599.5 → 394,662 | 10,790.5 → 10,823 | $0.7950 → $0.7904 |

The excluded prompts are [206](https://dmoliveira.github.io/renderfolio/?prompt=206), [213](https://dmoliveira.github.io/renderfolio/?prompt=213), [220](https://dmoliveira.github.io/renderfolio/?prompt=220), [223](https://dmoliveira.github.io/renderfolio/?prompt=223), [228](https://dmoliveira.github.io/renderfolio/?prompt=228), [231](https://dmoliveira.github.io/renderfolio/?prompt=231), [234](https://dmoliveira.github.io/renderfolio/?prompt=234), [236](https://dmoliveira.github.io/renderfolio/?prompt=236) and [238](https://dmoliveira.github.io/renderfolio/?prompt=238). In all four models the task mix changes together. This comparison cannot establish how much a browser slowed any single attempt. That would require recording the same prompt again under controlled load.

### Additional model requests

Of the 60 matched prompts with incremental usage reports, 51 remain. All of these runs passed the browser check. Terra recorded more updates than Luna on 4 of those 51 prompts, Sol on 51 and Astra on 46. Updates approximate model requests within a single user turn. A successful browser check tells us the submission opened. It does not establish that it solved the task.

## How the windows were identified

Models could launch browsers during their five-minute recordings. Several headless tests survived their parent process. The cleanup checks found each one in the working directory of a completed recording with no connected clients or child jobs. The observers used for the gallery's separate replays run after recording.

| Recording that launched a browser | Recorder ended (UTC) | Last browser closed (UTC) | Browsers |
| --- | --- | --- | ---: |
| [116 · Astra](../prompts/116.md) | Dec 27 02:58:13 | Dec 28 01:35:47 | 1 |
| [188 · Sol](../prompts/188.md) | Dec 27 12:10:34 | Dec 28 01:35:48 | 1 |
| [280 · Sol](../prompts/280.md) | Dec 29 06:27:25 | Dec 29 16:02:44 | 1 |
| [281 · Sol](../prompts/281.md) | Dec 29 06:28:49 | Dec 29 16:02:48 | 2 |

The check uses the [documented closing times](browser-overlap.json) and matches each source by both run ID and start timestamp. This keeps the filter from applying old incidents to new recordings of the same prompt. The window starts at the end of the source recording, using its wall time when available and its recorder time otherwise. A mere touch at either boundary does not count. Any overlap with one of the four attempts removes the entire prompt once.

We do not have continuous CPU measurements for those browsers. Treat each window as a conservative estimate of possible overlap. The nine matched prompts all fall in the first two windows. None fall in the 29 December windows. During those later windows 123 published recordings started, including 16 from [prompts 285–288](benchmark-batch-285-288-2026-12-29.md) and [Sol’s Summit Path retry](benchmark-batch-289-292-2026-12-29.md#summit-path). Their original times and usage remain in the records.

## Reproduce the comparison

Open the matched view above, choose **Export CSV**, then enable **Exclude possible browser overlap**. The command-line exporter requires incremental usage reports. Run the exporter with and without the optional flag to compare 51 prompts with the full 60.

```sh
python3 scripts/matched.py --baseline luna --candidate sol
python3 scripts/matched.py --baseline luna --candidate sol --exclude-browser-overlap
node --test scripts/test-overlap.mjs
```

For the full set, call `matches(archive, require_reports=False)` in [matched.py](../scripts/matched.py), then add `exclude_browser_overlap=True`. Use the pinned catalog above to reproduce the historical table.
