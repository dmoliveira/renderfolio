# Two-color stencil: raw pixels and connectivity

[Compare all four stencils](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=368&grid=2%C3%972&viewport=960) · [Original prompt](../prompts/368.md) · [Batch and run costs](benchmark-batch-366-371-2026-12-31.md)

We captured each page's native 362 × 362 printable stencil at its default settings. All four contained exactly two RGB values—black and white—with fully opaque pixels. For Sol, the colored inspection overlays were turned off before reading the result. The other samples use their clean or print canvas.

We then counted connected components of the **kept material** within the cropped image, using both four-neighbor and eight-neighbor pixel connectivity. Luna, Sol and Astra treat white as material; Terra explicitly labels black as material. The two conventions make comparing raw white-region counts misleading.

| Model | Kept color | 4-neighbor components | 8-neighbor components | 4-neighbor components touching border | Native stencil | Record |
| --- | --- | ---: | ---: | ---: | --- | --- |
| GPT-6 Luna | White | 6 | 5 | 6 | [PNG](observations/368/368-luna-stencil-native.png) | [JSON](observations/368/368-luna-stencil.json) |
| GPT-6.1 Terra | Black | 1 | 1 | 1 | [PNG](observations/368/368-terra-stencil-native.png) | [JSON](observations/368/368-terra-stencil.json) |
| GPT-6.2 Sol | White | 1 | 1 | 1 | [PNG](observations/368/368-sol-stencil-native.png) | [JSON](observations/368/368-sol-stencil.json) |
| GPT-6.3 Astra | White | 1 | 1 | 1 | [PNG](observations/368/368-astra-stencil-native.png) | [JSON](observations/368/368-astra-stencil.json) |

Luna's six four-neighbor white components all touch the image boundary; none is completely enclosed within the crop. Material outside that crop is not represented, so these counts alone do **not** establish whether a physical stencil with an added margin would stay connected. Nor do they grade bridge width, the quality of the doorway, or the accuracy of each interface's own disconnected-piece indicator. The JSON records also retain black and white component counts under both connectivity rules and the PNG hash.

To repeat, create `.private` in the checkout and run `node scripts/replay-stencil-368.mjs luna` (or `terra`, `sol`, `astra`) after installing the project dependencies and Playwright Chromium. The muted replay verifies the registered source and input hashes and writes its own record and native PNG to `.private`. Run `node --test scripts/test-stencil-components.mjs` to check the connectivity counter. The replay does not modify the submissions.
