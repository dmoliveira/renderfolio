# Differential speed spot check

[Compare the four submissions](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=401). In an isolated, muted Chromium viewer, the [replay](../scripts/replay-differential.mjs) loads the archived source and pinned runtime, presses each page's playback control once, then samples the minimum, midpoint and maximum available turn-radius settings. It independently averages the displayed inner and outer wheel speeds and compares that result with the page's displayed reference. The [raw readings](observations/401-differential-replay.jsonl) retain each source hash, selected radius, units, rounding tolerance and browser errors.

| Model | Sampled radii, m | Reference | Largest difference from average of displayed wheel speeds |
| --- | --- | --- | --- |
| GPT-6 Luna | 3, 11.5, 20 | Carrier speed, rpm | 0.05 rpm |
| GPT-6.1 Terra | 5, 10.5, 16 | Mean displayed linear speed, m/s | 0.00 m/s |
| GPT-6.2 Sol | 2, 11, 20 | Carrier speed, rpm | 0.00 rpm |
| GPT-6.3 Astra | 2.5, 5.8, 9 | Carrier speed, rpm | 0.00 rpm |

All 12 sampled values matched within the replay's allowance for displayed rounding: 0.11 rpm for one-decimal rpm values, or 0.015 m/s for Terra's two-decimal linear speeds. Astra's slider rounds its requested midpoint to 5.8 m. Terra reports linear wheel speeds and a mean linear speed; the other three report rotational wheel speeds and a carrier speed. These are different quantities and should not be compared numerically across models.

This is an arithmetic consistency check of the displayed values at three settings. It does not establish that wheel speeds follow the correct turning geometry, that the simulated gears transmit torque correctly, or that every input and control behaves as intended. The replay does not alter the archived submissions.

## Reproduce

Install the project dependencies, run `node scripts/vendor.mjs` to prepare the pinned engine, then run `node scripts/replay-differential.mjs`. The command emits one JSON line per sampled model and radius, verifies archive hashes and blocks network requests. It fails if a displayed average differs beyond the rounding tolerance or a browser page error occurs.
