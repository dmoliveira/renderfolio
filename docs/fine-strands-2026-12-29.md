# Fine Strands

[Compare all four cutouts](https://dmoliveira.github.io/renderfolio/?prompt=324&iteration=Run%201&grid=2%C3%972&viewport=960) · [Prompt](../prompts/324.md) · [Original sheet](../public/assets/references/sheet-1.png)

Select **1×** or **1:1**, choose the dark blue background and inspect three edges. Look at the hairline above the forehead, the thin curls against the background and the two shoulders. Set Terra's divider to 0 to see the whole cutout. Click Astra's percentage to set native scale.

| GPT-6 Luna | GPT-6.1 Terra |
| --- | --- |
| [![Luna compares the original portrait with a soft edge against dark blue](observations/324/luna-strands-blue.jpg)](observations/324/luna-strands-blue.jpg) | [![Terra shows a blue gap along the forehead](observations/324/terra-strands-blue.jpg)](observations/324/terra-strands-blue.jpg) |
| **GPT-6.2 Sol** | **GPT-6.3 Astra** |
| [![Sol keeps bands of the old background near the shoulders](observations/324/sol-strands-blue.jpg)](observations/324/sol-strands-blue.jpg) | [![Astra shows individual curls against dark blue](observations/324/astra-strands-blue.jpg)](observations/324/astra-strands-blue.jpg) |

Luna keeps the forehead intact and softens the outer strands. Terra keeps fine loops but removes some skin at the hairline. Sol retains a rectangular band of the original wall along the bottom and a hard edge beside the neck. Astra separates many of the curls on the left and right of the face.

## What the browser measured

The supplied 1,448 × 1,086 image has four columns and three rows. All four pages called Canvas with a 362 × 362 crop beginning at (362, 362), matching the second row and second column. Each displayed the crop at native scale and let the viewer reveal the source. The browser observed alpha values in the processed image before compositing with the chosen background.

| Model | Transparent | Partial alpha | Opaque |
| --- | ---: | ---: | ---: |
| GPT-6 Luna | 32,070 | 34,728 | 64,246 |
| GPT-6.1 Terra | 37,811 | 24,670 | 68,563 |
| GPT-6.2 Sol | 8,261 | 43,234 | 79,549 |
| GPT-6.3 Astra | 33,388 | 25,323 | 72,333 |

Each row adds up to 131,044 pixels. Partial alpha covers values 1 through 254. A high count can reflect preserved strands or background residue. No reference mask is available for an accuracy score.

White, dark blue and checkerboard produced three distinct previews for Luna, Terra and Sol. Astra [opened on a checkerboard](observations/324/astra-overlay-opening.jpg). After switching to blue and then [selecting checkerboard again](observations/324/astra-overlay-trial3.jpg), Chromium showed the blue backdrop even though the button and computed CSS both indicated a checkerboard. The same issue appeared after a white background and two more switches. The gallery marks the background test inconclusive because the cause could be in browser rendering.

## Run record

The four five-minute xhigh sessions shared the same prompt, sheet and engine. Luna and Terra ran on December 26. Sol and Astra ran December 29 and reached the time limit with working pages. The host was under heavy load for the latter pair. Neither generation speed nor token counts give a controlled comparison across these two dates. All four were inspected together on December 29.

| Model | Compare | Try | Outcome | Recorder | Wall | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Fine Strands](https://dmoliveira.github.io/renderfolio/?prompt=324&iteration=Run%201) | 1 | Verified | 291.99 s | — | 311,297 | 14,455 | 6,425 | $0.0123 | — | — / — |
| GPT-6.1 Terra | [Fine Strands](https://dmoliveira.github.io/renderfolio/?prompt=324&iteration=Run%201) | 1 | Verified | 236.49 s | — | 333,971 | 8,229 | 2,523 | $0.0788 | — | — / — |
| GPT-6.2 Sol | [Fine Strands](https://dmoliveira.github.io/renderfolio/?prompt=324&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.06 s | 300.07 s | 118,345 | 3,800 | 570 | $0.1039 | 3 | 414.59 / 496.34 |
| GPT-6.3 Astra | [Fine Strands](https://dmoliveira.github.io/renderfolio/?prompt=324&iteration=Run%201) | 1 | Verified at limit † ‡ | 300.08 s | 300.08 s | 84,105 | 5,726 | 676 | $0.3965 | 3 | 414.59 / 496.34 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
