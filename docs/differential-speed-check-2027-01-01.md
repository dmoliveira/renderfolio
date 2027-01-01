# Differential speed and turning-geometry spot check

[Compare the four submissions](https://dmoliveira.github.io/renderfolio/?iteration=Run%201&prompt=401). The [browser replay](../scripts/replay-differential.mjs) loads the archived source and pinned runtime in an isolated, muted Chromium viewer. It presses each playback control once, then samples the minimum, midpoint and maximum available turn-radius settings. The [captured readings](observations/401-differential-replay.jsonl) retain source hashes, selected radii, units and browser errors.

The replay checks that the displayed inner and outer speeds average to a displayed reference within rounding tolerance. **Correction:** the earlier version of this review called Luna's and Astra's displayed references carrier speeds. Those fields actually show mean wheel speeds; Terra's field shows a mean linear wheel speed, and only Sol's sampled reference field displays carrier speed. The raw numeric readings have not changed, and their labels have been corrected. Averaging a pair and comparing it to a mean derived from that same pair is an arithmetic consistency check, not an independent test of the carrier.

A separate [geometry check](../scripts/check-differential-geometry.mjs) independently calculates the inner and outer wheel speeds from each page's stated inputs. For axle-midpoint turn radius `R`, track width `T`, and midpoint linear speed `V`, it uses `V × (1 − T/(2R))` for the inner wheel and `V × (1 + T/(2R))` for the outer wheel. For the rpm displays, it converts those linear speeds using the stated tire radius. All four submissions state a 1.6 m track. The [computed comparisons](observations/401-geometry-reference.jsonl) retain each expected and observed speed.

| Model | Sampled turn radii, m | Stated midpoint speed | Stated tire radius | Largest wheel-speed difference from computed geometry |
| --- | --- | --- | --- | --- |
| GPT-6 Luna | 3, 11.5, 20 | 6 m/s | 0.32 m | < 0.013 rpm |
| GPT-6.1 Terra | 5, 10.5, 16 | 8 m/s | Not needed for linear speeds | < 0.0005 m/s |
| GPT-6.2 Sol | 2, 11, 20 | 3 m/s | 0.33 m | < 0.040 rpm |
| GPT-6.3 Astra | 2.5, 5.8, 9 | 2 m/s | 0.32 m | < 0.050 rpm |

All 24 displayed wheel speeds across the 12 settings match the independent geometry calculation within display rounding: 0.051 rpm for the one-decimal rpm displays and 0.0051 m/s for Terra's two-decimal linear speeds. Astra's slider rounds its requested midpoint to 5.8 m. These inputs and units differ by model, so the raw speeds and small residuals are not model rankings.

This spot check evaluates displayed speeds at three radii, assuming the stated no-slip geometry and equal tire radii. It does not establish that gears transmit torque correctly, that the animation matches the numbers, or that every input and control behaves as intended. The archived submissions remain unchanged.

## Reproduce

Install the project dependencies and prepare the pinned engine with `node scripts/vendor.mjs`. Run `node scripts/replay-differential.mjs` for a new muted, network-isolated capture. The archived capture is stored separately; run `node scripts/check-differential-geometry.mjs` to recalculate the published geometry comparisons against it. Both commands verify archive hashes; the geometry command fails on out-of-tolerance speeds.
