# Campfire Dialogue: pause and replay

[Compare the four scenes](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=350&grid=2%C3%972&viewport=960) · [Original prompt](../prompts/350.md) · [Full batch and run costs](benchmark-batch-348-353-2026-12-30.md)

The initial review covers Luna, Terra, Sol and Astra. In each saved page, we clicked pause and captured the full viewport twice, with an 800 ms wait between captures. All four image pairs were byte-identical, and each displayed timeline remained at the same time. We then clicked replay; all four displayed timelines returned to the beginning. The replay click raised no recorded page exception. This is a brief control observation, not proof that the whole animation stays paused or that speech cues are synchronized.

| Model | Paused displayed time | Replay displayed time | Evidence |
| --- | --- | --- | --- |
| GPT-6 Luna | 0:03 / 0:18, unchanged | 0:00 / 0:18 | [First](observations/350/350-luna-paused-first.png), [later](observations/350/350-luna-paused-later.png), [replay](observations/350/350-luna-replay.png), [record](observations/350/350-luna-dialogue.json) |
| GPT-6.1 Terra | 00:04 / 00:16, unchanged | 00:00 / 00:16 | [First](observations/350/350-terra-paused-first.png), [later](observations/350/350-terra-paused-later.png), [replay](observations/350/350-terra-replay.png), [record](observations/350/350-terra-dialogue.json) |
| GPT-6.2 Sol | 0:02 / 0:16, unchanged | 0:00 / 0:16 | [First](observations/350/350-sol-paused-first.png), [later](observations/350/350-sol-paused-later.png), [replay](observations/350/350-sol-replay.png), [record](observations/350/350-sol-dialogue.json) |
| GPT-6.3 Astra | 0:01 / 0:16, unchanged | 0:00 / 0:16 | [First](observations/350/350-astra-paused-first.png), [later](observations/350/350-astra-paused-later.png), [replay](observations/350/350-astra-replay.png), [record](observations/350/350-astra-dialogue.json) |

The first Sol browser review timed out under host load; a subsequent review completed. The recordings include the source digest, screenshots' SHA-256 hashes, visible text and control values. To repeat an observation, create `.private` in the checkout and run `node scripts/replay-dialogue-controls.mjs luna` (or `terra`, `sol`, `astra`) after installing the project's dependencies and Playwright Chromium. Playback is muted. The script reads the registered source and input, verifies their hashes and saves its own screenshots and JSON under `.private`; it does not change the model's submission. Repeat under an idle host, and distinguish a browser timeout from a result error.
