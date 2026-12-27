# Fountain pen: matched ten-minute iteration

[Compare the four results](https://dmoliveira.github.io/renderfolio/?prompt=182&iteration=Run%202) · [Challenge](../prompts/182.md) · [Ten-minute rules](../prompts/benchmark-10m.md)

This is iteration 2 of prompt 182. Each model received the same prompt and pinned 3D runtime, xhigh reasoning, a 600-second limit and a two-worker limit. The recorder's host-load guard was explicitly overridden. The host has 18 logical cores; the one-minute loads at the start of each run appear below. The different host loads can affect timings, so these are not identical machine conditions.

All four saved pages passed browser startup and nonblank preview checks. Each assemble control was clicked and its resulting view inspected; this is not a full geometric accuracy test. Frame-rate samples were captured under heavy host load and are flagged as unreliable; the raw samples remain in each run's metadata.

| Model | Elapsed | Input | Cached input | Output | Reasoning | Estimated API cost | Host load |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 556.84 s | 578,857 | 533,021 | 24,802 | 10,193 | ≈ $0.0223 | 195.86 |
| GPT-6.1 Terra | 267.35 s | 263,291 | 238,040 | 9,764 | 2,854 | ≈ $0.0860 | 195.86 |
| GPT-6.2 Sol | 600.65 s | 1,924,924 | 1,873,934 | 17,579 | 3,649 | ≈ $0.4652 (partial) | 311.00 |
| GPT-6.3 Astra | 587.74 s | 656,573 | 624,047 | 18,260 | 2,910 | ≈ $1.2402 | 70.98 |

Luna, Terra and Astra completed normally. Sol reached the time limit, so its usage and API-equivalent cost are **partial** and may omit the unfinished request. Cached tokens are part of input; reasoning tokens are part of output. Costs use the dated [API-equivalent rate card](../public/prices-2026-12-25.json), not subscription billing. The earlier five-minute attempts and this ten-minute iteration have different prompts and limits and are not a matched timing comparison.
