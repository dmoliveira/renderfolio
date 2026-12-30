# When the idle motion stops

[Layered Hero comparison](benchmark-batch-342-347-2026-12-30.md#layered-hero) · [Replay the measurement](../scripts/replay-wind-independence.mjs) · [Raw observations](observations/347/wind-independence.jsonl)

The first check used the global Pause control. That stopped both wind and idle, so it could not determine whether the two motions were independent. In this follow-up, playback stays on while the base idle control is set to zero. We sample the result canvas twice at zero wind, then twice at full wind. Each pair is at least 1.1 seconds apart. We count a pixel as changed when any RGBA channel differs by more than four.

| Model | Canvas size | Zero wind, changed pixels | Full wind, changed pixels | Views |
| --- | ---: | ---: | ---: | --- |
| GPT-6.1 Terra | 310 × 230 | 0, 0 | 7,603, 14,183 | [Calm](observations/347/terra-independent-calm-first.jpg) → [Wind](observations/347/terra-independent-wind-first.jpg) → [Later](observations/347/terra-independent-wind-later.jpg) |
| GPT-6.3 Astra | 643 × 450 | 0, 0 | 27,116, 29,295 | [Calm](observations/347/astra-independent-calm-first.jpg) → [Wind](observations/347/astra-independent-wind-first.jpg) → [Later](observations/347/astra-independent-wind-later.jpg) |

Both samples support wind-driven canvas changes while the base idle control is off. The numbers vary with the captured animation phase and canvas size. They are not comparable scores, and the measurement does not establish that each tuft, scarf and tail layer was independently extracted. Luna’s idle-speed control has a minimum of 0.25×, so we could not run the same zero-idle test through its interface. Sol’s original attempt is held after a startup error and its retry is queued.

The prior [six-prompt comparison](benchmark-batch-342-347-2026-12-30.md) retains the first check, source observations, generation times, token counts and cost estimates. To reproduce this follow-up, install the repository dependencies and run `node scripts/replay-wind-independence.mjs terra` or `node scripts/replay-wind-independence.mjs astra`. Set `RENDERFOLIO_EVIDENCE_DIR` to choose where screenshots and JSON are saved.
