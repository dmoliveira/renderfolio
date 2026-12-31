# Four-ink print: palette and dithering

[Compare all four models](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=359&grid=2%C3%972&viewport=960) · [Original prompt](../prompts/359.md) · [Batch and run costs](benchmark-batch-354-359-2026-12-31.md)

For each saved page, we turned dithering off, sampled its visible result canvas, then turned it on and sampled the same unscaled 362 × 362 canvas. Each sampled result contained exactly four distinct RGB colors in both states, with every pixel fully opaque. The table counts pixels whose RGBA value changed between the two states. The controls were exercised in a muted browser; Terra's visible switch was used because its underlying checkbox is hidden.

| Model | Result canvas | Changed pixels out of 131,044 | Dithering off | Dithering on | Record |
| --- | --- | ---: | --- | --- | --- |
| GPT-6 Luna | `view` | 39,435 | [View](observations/359/359-luna-dither-off.png) | [View](observations/359/359-luna-dither-on.png) | [JSON](observations/359/359-luna-dither.json) |
| GPT-6.1 Terra | `result` | 34,884 | [View](observations/359/359-terra-dither-off.png) | [View](observations/359/359-terra-dither-on.png) | [JSON](observations/359/359-terra-dither.json) |
| GPT-6.2 Sol | `proof` | 34,952 | [View](observations/359/359-sol-dither-off.png) | [View](observations/359/359-sol-dither-on.png) | [JSON](observations/359/359-sol-dither.json) |
| GPT-6.3 Astra | `print` | 35,690 | [View](observations/359/359-astra-dither-off.png) | [View](observations/359/359-astra-dither-on.png) | [JSON](observations/359/359-astra-dither.json) |

This checks one default palette and one toggle per page. It does not establish that the four RGB values match the displayed swatches, that the dithering algorithm is correct, or that the reported color error is accurate. Different pixel-change totals are not quality rankings. The screenshots are full browser views; the counts come from raw canvas pixels, and the records include the source digests and canvas dimensions.

To repeat, create `.private` in the checkout and run `node scripts/replay-four-ink-dither.mjs luna` (or `terra`, `sol`, `astra`) after installing dependencies and Playwright Chromium. The muted replay verifies registered source and input hashes, then saves its own JSON and screenshots under `.private`. It does not alter the model submission.
