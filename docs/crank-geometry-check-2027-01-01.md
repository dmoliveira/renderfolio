# Slider-crank geometry spot check

[Compare the four submissions](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=395). The [replay](../scripts/replay-crank.mjs) loads the archived source and pinned engine in a muted, network-isolated Chromium viewer. It clicks each playback control, confirms that the page reports a paused state, and reads the displayed angle, position, velocity and stroke at three crank-radius settings. The [raw readings](observations/395-crank-replay.jsonl) include source hashes, inputs, reference ranges, tolerances and page errors.

The independent [reference](../scripts/crank-reference.mjs) uses rigid in-line geometry with crank radius `r`, rod length `l > r`, angle `θ` and angular speed `ω`:

- Position from top dead center: `r + l − (r cos θ + √(l² − r² sin² θ))`.
- Velocity: `ω (r sin θ + r² sin θ cos θ / √(l² − r² sin² θ))`.
- Full stroke: `2r`.

For each displayed angle, the replay evaluates 101 reference samples across the angle's rounding interval. It allows an additional 0.11 mm for position and stroke rounding. Velocity uses a 0.11 mm/s allowance except for Luna, which displays m/s to two decimal places and therefore gets 5.1 mm/s. Sol's displayed position is measured from the opposite dead center, so its position and velocity signs are converted before comparison.

| Model | Radii sampled, mm | Rod, mm | Speed, rpm | Largest position difference outside reference interval, mm | Largest velocity difference outside reference interval, mm/s | Largest stroke difference, mm |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 15, 40, 65 | 160 | 120 | 0.000 | 1.899 | 0.000 |
| GPT-6.1 Terra | 20, 50, 80 | 180 | 60 | 0.040 | 0.000 | 0.000 |
| GPT-6.2 Sol | 15, 38, 60 | 140 | 20 | 0.045 | 0.024 | 0.000 |
| GPT-6.3 Astra | 20, 38, 55 | 150 | 15 | 0.042 | 0.028 | 0.000 |

All 12 samples passed their stated tolerances. The displayed starting angles differ because each page was paused after loading; the measured angles are retained in the raw data. The error columns are distances from the sampled reference interval, not direct model rankings: models use different radii, rod lengths, speeds, displayed precision and angles.

This check covers the displayed numbers at three radii and one paused angle per page. It does not establish that every angle, control, plot or animation is correct, or that the mechanism includes friction, forces or other effects outside its stated idealized model. Replays may pause at different angles and produce different readings. The archived submissions are unchanged.

## Reproduce

Install the project dependencies and prepare the pinned engine with `node scripts/vendor.mjs`. Run `node --test scripts/test-crank-reference.mjs` for reference properties and `node scripts/replay-crank.mjs` for the isolated browser check. The replay verifies archive hashes, blocks network requests and emits one JSON line per sample. It fails on out-of-tolerance measurements or browser page errors.
