# Weather Vignette: selecting modes

[Compare the four scenes](https://dmoliveira.github.io/renderfolio/?prompt=353&iteration=Run%201&grid=2%C3%972&viewport=960) · [Original prompt](../prompts/353.md) · [Full batch and run costs](benchmark-batch-348-353-2026-12-30.md)

Each saved page was opened in a muted browser. We clicked Calm, Rain and Windy in sequence. In all four pages, each clicked control reported `aria-pressed="true"` and no page exception was recorded during the observation. Screenshots were captured after each click.

| Model | Calm | Rain | Windy | Observation record |
| --- | --- | --- | --- | --- |
| GPT-6 Luna | [View](observations/353/353-luna-weather-calm.png) | [View](observations/353/353-luna-weather-rain.png) | [View](observations/353/353-luna-weather-windy.png) | [JSON](observations/353/353-luna-weather.json) |
| GPT-6.1 Terra | [View](observations/353/353-terra-weather-calm.png) | [View](observations/353/353-terra-weather-rain.png) | [View](observations/353/353-terra-weather-windy.png) | [JSON](observations/353/353-terra-weather.json) |
| GPT-6.2 Sol | [View](observations/353/353-sol-weather-calm.png) | [View](observations/353/353-sol-weather-rain.png) | [View](observations/353/353-sol-weather-windy.png) | [JSON](observations/353/353-sol-weather.json) |
| GPT-6.3 Astra | [View](observations/353/353-astra-weather-calm.png) | [View](observations/353/353-astra-weather-rain.png) | [View](observations/353/353-astra-weather-windy.png) | [JSON](observations/353/353-astra-weather.json) |

The screenshots show individual moments in animated scenes, so pixel differences cannot by themselves be attributed to the selected weather mode. This check does not establish that the effects exclusively use isolated fragments from the supplied image, nor does it assess visual quality. The records include the source digest and screenshot hashes.

To repeat, create `.private` in the checkout and run `node scripts/replay-weather-controls.mjs luna` (or `terra`, `sol`, `astra`) after installing the project's dependencies and Playwright Chromium. The replay verifies registered inputs, mutes playback and saves screenshots and JSON under `.private`; it leaves model submissions unchanged.
