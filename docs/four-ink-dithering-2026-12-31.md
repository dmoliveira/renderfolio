# Four-ink print: palette and dithering

[Compare all four models](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=359&grid=2%C3%972&viewport=960) · [Original prompt](../prompts/359.md) · [Batch and run costs](benchmark-batch-354-359-2026-12-31.md)

For each saved page, we turned dithering off, sampled its visible result canvas, then turned it on and sampled the same unscaled 362 × 362 canvas. Each sampled result contained exactly four distinct RGB colors in both states, with every pixel fully opaque. The table counts pixels whose RGBA value changed between the two states. The controls were exercised in a muted browser; Terra's visible switch was used because its underlying checkbox is hidden.

| Model | Result canvas | Changed pixels out of 131,044 | Dithering off | Dithering on | Record |
| --- | --- | ---: | --- | --- | --- |
| GPT-6 Luna | `view` | 39,435 | [View](observations/359/359-luna-dither-off.png) | [View](observations/359/359-luna-dither-on.png) | [JSON](observations/359/359-luna-dither.json) |
| GPT-6.1 Terra | `result` | 34,884 | [View](observations/359/359-terra-dither-off.png) | [View](observations/359/359-terra-dither-on.png) | [JSON](observations/359/359-terra-dither.json) |
| GPT-6.2 Sol | `proof` | 34,952 | [View](observations/359/359-sol-dither-off.png) | [View](observations/359/359-sol-dither-on.png) | [JSON](observations/359/359-sol-dither.json) |
| GPT-6.3 Astra | `print` | 35,690 | [View](observations/359/359-astra-dither-off.png) | [View](observations/359/359-astra-dither-on.png) | [JSON](observations/359/359-astra-dither.json) |

This checks one default palette and one toggle per page. It does not establish that the four RGB values match the displayed swatches, that the dithering algorithm is correct, or that the reported color error is accurate under other palettes. Different pixel-change totals are not quality rankings. The screenshots are full browser views; the counts come from raw canvas pixels, and the records include the source digests and canvas dimensions.

## Independently checking the displayed errors

We also decoded the registered source panel and the result canvases, then independently computed the mean per-pixel color distance for the default palette in each dithering state. Each displayed value agrees with the independent result to the precision shown. Luna and Sol report OKLab distance × 100; Terra and Astra report CIELAB ΔE76. **Do not compare those numbers as a single ranking:** the metrics use different color spaces and the models choose different palettes.

| Model | Metric | Off: displayed / calculated | On: displayed / calculated | Captured canvases |
| --- | --- | --- | --- | --- |
| GPT-6 Luna | OKLab × 100 | 8.10 / 8.0986 | 10.30 / 10.3035 | [Off](observations/359/359-luna-metric-off.png), [on](observations/359/359-luna-metric-on.png), [record](observations/359/359-luna-metric.json) |
| GPT-6.1 Terra | CIELAB ΔE76 | 17.0 / 16.9788 | 20.0 / 19.9813 | [Off](observations/359/359-terra-metric-off.png), [on](observations/359/359-terra-metric-on.png), [source](observations/359/359-terra-metric-source.png), [record](observations/359/359-terra-metric.json) |
| GPT-6.2 Sol | OKLab × 100 | 8.71 / 8.7060 | 10.50 / 10.5019 | [Off](observations/359/359-sol-metric-off.png), [on](observations/359/359-sol-metric-on.png), [source](observations/359/359-sol-metric-source.png), [record](observations/359/359-sol-metric.json) |
| GPT-6.3 Astra | CIELAB ΔE76 | 22.05 / 22.0489 | 25.75 / 25.7485 | [Off](observations/359/359-astra-metric-off.png), [on](observations/359/359-astra-metric-on.png), [source](observations/359/359-astra-metric-source.png), [record](observations/359/359-astra-metric.json) |

The Terra, Sol and Astra source canvases matched the pinned crop in all 131,044 pixels. Luna did not expose its source canvas to this capture, so that separate equality check is unavailable for Luna. This observation covers only the default palettes and saved states; it does not validate other palettes or the visual quality of the print. [Raw independent measurements](observations/359/359-independent-color-error.jsonl) and [color conversion tests](../scripts/test-color-metrics.mjs) are retained.

To reproduce the independent calculation, create `.private`, run `node scripts/replay-four-ink-metric.mjs luna` and repeat with `terra`, `sol` and `astra`, then run `node scripts/measure-four-ink-error.mjs`. These muted browser captures read the saved pages and write only to `.private`.

To repeat, create `.private` in the checkout and run `node scripts/replay-four-ink-dither.mjs luna` (or `terra`, `sol`, `astra`) after installing dependencies and Playwright Chromium. The muted replay verifies registered source and input hashes, then saves its own JSON and screenshots under `.private`. It does not alter the model submission.
