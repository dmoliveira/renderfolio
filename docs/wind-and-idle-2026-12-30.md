# When the idle motion stops

[Layered Hero comparison](benchmark-batch-342-347-2026-12-30.md#layered-hero) · [Replay the measurement](../scripts/replay-wind-independence.mjs) · [Raw observations](observations/347/wind-independence.jsonl)

The first check used the global Pause control. That stopped both wind and idle, so it could not determine whether the two motions were independent. In this follow-up, playback stays on while the base idle control is set to zero. We sample the result canvas twice at zero wind, then twice at full wind. Each pair is at least 1.1 seconds apart. We count a pixel as changed when any RGBA channel differs by more than four.

| Model | Canvas size | Zero wind, changed pixels | Full wind, changed pixels | Views |
| --- | ---: | ---: | ---: | --- |
| GPT-6.1 Terra | 310 × 230 | 0, 0 | 7,603, 14,183 | [Calm](observations/347/terra-independent-calm-first.jpg) → [Wind](observations/347/terra-independent-wind-first.jpg) → [Later](observations/347/terra-independent-wind-later.jpg) |
| GPT-6.2 Sol | 710 × 410 | 0 | 39,587 | [Calm](observations/347/sol-independent-calm-first.jpg) → [Wind](observations/347/sol-independent-wind-first.jpg) → [Later](observations/347/sol-independent-wind-later.jpg) |
| GPT-6.3 Astra | 643 × 450 | 0, 0 | 27,116, 29,295 | [Calm](observations/347/astra-independent-calm-first.jpg) → [Wind](observations/347/astra-independent-wind-first.jpg) → [Later](observations/347/astra-independent-wind-later.jpg) |

The samples support wind-driven canvas changes while the base idle control is off. The numbers vary with the captured animation phase and canvas size. They are not comparable scores, and the measurement does not establish that each tuft, scarf and tail layer was independently extracted. Luna’s idle-speed control has a minimum of 0.25×, so we could not run the same zero-idle test through its interface. Sol’s original attempt was held after a startup error. Its retry passed startup and contributed one aggregate sample per setting.

## One control at a time

We repeated the check with idle off and full wind, first disabling all three controls, then enabling only the tuft, scarf or tail. Each pair is at least 1.1 seconds apart. Each cell lists two independent samples. Terra keeps a disabled layer visible and stops its movement. Sol and Astra hide disabled layers. Their canvas sizes differ, so compare the two samples within each model rather than comparing counts between models.

| Model | All three off | Tuft only | Scarf only | Tail only | Views |
| --- | ---: | ---: | ---: | ---: | --- |
| GPT-6.1 Terra | 0, 0 | 2,667, 3,499 | 1,844, 5 | 943, 11,610 | [Tuft](observations/347/terra-layer-tuft-first.jpg) → [Later](observations/347/terra-layer-tuft-later.jpg) · [Scarf](observations/347/terra-layer-scarf-first.jpg) → [Later](observations/347/terra-layer-scarf-later.jpg) · [Tail](observations/347/terra-layer-tail-first.jpg) → [Later](observations/347/terra-layer-tail-later.jpg) |
| GPT-6.2 Sol | 0, 0 | 3,882, 3,797 | 7,733, 8,101 | 28,677, 29,745 | [Tuft](observations/347/sol-layer-tuft-first.jpg) → [Later](observations/347/sol-layer-tuft-later.jpg) · [Scarf](observations/347/sol-layer-scarf-first.jpg) → [Later](observations/347/sol-layer-scarf-later.jpg) · [Tail](observations/347/sol-layer-tail-first.jpg) → [Later](observations/347/sol-layer-tail-later.jpg) |
| GPT-6.3 Astra | 0, 0 | 3,628, 3,599 | 2,211, 1,996 | 22,613, 21,627 | [Tuft](observations/347/astra-layer-tuft-first.jpg) → [Later](observations/347/astra-layer-tuft-later.jpg) · [Scarf](observations/347/astra-layer-scarf-first.jpg) → [Later](observations/347/astra-layer-scarf-later.jpg) · [Tail](observations/347/astra-layer-tail-first.jpg) → [Later](observations/347/astra-layer-tail-later.jpg) |

Each named control produced a change with the other two off. The five-pixel Terra scarf sample is small and timing-dependent. These tests do not prove that the moving pixels match the anatomical boundary or preserve every unrelated detail. The [individual-control observations](observations/347/wind-layers.jsonl) and [replay script](../scripts/replay-wind-layers.mjs) are available for inspection.

The prior [six-prompt comparison](benchmark-batch-342-347-2026-12-30.md) retains the first check, source observations, generation times, token counts and cost estimates. To reproduce this follow-up, install the repository dependencies and run `node scripts/replay-wind-independence.mjs terra`, `node scripts/replay-wind-independence.mjs sol` or `node scripts/replay-wind-independence.mjs astra`. Set `RENDERFOLIO_EVIDENCE_DIR` to choose where screenshots and JSON are saved.
