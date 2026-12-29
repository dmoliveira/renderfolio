# Fruit Calendar · ten minutes in the orchard

[Compare the four orchards](https://dmoliveira.github.io/renderfolio/?prompt=263&iteration=Run%202&grid=2%C3%972) · [Five-minute observations](benchmark-batch-263-264-2026-12-29.md#orchard-observations) · [Prompt](../prompts/263.md)

Pick a tree, choose **Bloom**, then follow it through **Fruit set**, **Ripening** and **Harvest**. Watch the fruit on the selected tree and the rows behind it. All four submissions kept the new tree selected throughout the four stages, responded to keyboard movement and returned to their opening viewpoints.

## Same tree, different season

Each pair below comes from one continuous visit in a 960 × 540 browser frame. The coordinates are measured in pixels from the top left of the frame. Open a capture to see the full scene.

| Model and selection | Bloom | Harvest |
| --- | --- | --- |
| **GPT-6 Luna**<br>C05 → A05<br>(291, 253) | [![Luna’s apple rows and the selected tree A05 at bloom](observations/263/luna-bloom.jpg)](observations/263/luna-bloom.jpg) | [![Luna’s orchard and A05 at harvest](observations/263/luna-harvest.jpg)](observations/263/luna-harvest.jpg) |
| **GPT-6.1 Terra**<br>15 → 22<br>(616, 258) | [![Terra’s tree 22 in bloom](observations/263/terra-bloom.jpg)](observations/263/terra-bloom.jpg) | [![Terra’s tree 22 with boxes at the base](observations/263/terra-harvest.jpg)](observations/263/terra-harvest.jpg) |
| **GPT-6.2 Sol**<br>Row A, 1 → Row B, 1<br>(195, 232) | [![Sol’s flowering tree with a ladder in view](observations/263/sol-bloom.jpg)](observations/263/sol-bloom.jpg) | [![Sol’s tree and crate at harvest](observations/263/sol-harvest.jpg)](observations/263/sol-harvest.jpg) |
| **GPT-6.3 Astra**<br>C01 → B01<br>(136, 190) | [![Astra’s B01 with pink blossoms](observations/263/astra-bloom.jpg)](observations/263/astra-bloom.jpg) | [![Astra’s B01 with orange foliage and a full crate](observations/263/astra-harvest.jpg)](observations/263/astra-harvest.jpg) |

- **Luna** shows the orchard from a distance. Its day counter follows the whole field. The stage buttons look up the day for the selected tree, so a late row can still show bloom when other trees already have fruit.
- **Terra** brings the blossoms and harvest boxes close. At this size the right panel covers some foliage and the bottom controls overlap part of the lower text.
- **Sol** keeps the tree, ladder and path in view. The first five-minute attempt had a startup error. Its retry opened inside the canopy. This separate run gives a clear view from the start.
- **Astra** changes the nearest tree from pink to orange while the surrounding rows are still at different stages. The crate fills at harvest.

## A second look from the opening camera

A separate replay opened a fresh copy with the default selection, chose bloom, harvest, then bloom again, and measured mean absolute RGB difference in the central crop on a 0–255 scale. The camera held still in all four scenes. All four crops returned to the initial appearance.

| Model | Five-minute bloom → harvest | Ten-minute bloom → harvest | Ten-minute return to bloom | Ten-minute visual check |
| --- | ---: | ---: | ---: | --- |
| GPT-6 Luna | 0.20 | 0.41 | 0.00 | Inconclusive |
| GPT-6.1 Terra | 15.43 | 9.01 | 0.00 | Passed |
| GPT-6.2 Sol | Both attempts held | 21.26 | 0.00 | Passed |
| GPT-6.3 Astra | 3.27 | 15.47 | 0.00 | Passed |

Luna’s distant fruit and flowers occupy little of the crop. The measured change stays below the 2.5 threshold. In this version the code shrinks petals and apples to a minimum scale of 0.00001, so the count of completely collapsed instances stays at zero. The check remains inconclusive. The images and values describe visibility from these viewpoints. They cannot establish botanical accuracy or confirm that every branch stayed fixed.

Run the [local replay](reproducing.md#replay-a-change-in-a-3d-world) on the archived submissions to repeat the fixed-camera test.

```sh
node scripts/world-navigation.mjs --stages 263/luna/02 263/terra/02 263/sol/02 263/astra/02
```

## What happened after five minutes?

Every model saved changes in the second half of its ten-minute window. A read-only snapshot about 329 seconds after launch found that all four files still had modification times before the five-minute mark. Their final hashes all differed from those snapshots. Only the final files were tested. The snapshots belong to the ten-minute runs and are separate from the original five-minute attempts.

| Model | Five-minute first attempt output tokens | Ten-minute output tokens | Snapshot bytes → final bytes | Last save, seconds from start |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 12,660 † | 20,314 † | 17,419 → 38,934 | 526.24 |
| GPT-6.1 Terra | 10,616 | 10,470 | 16,421 → 17,718 | 488.68 |
| GPT-6.2 Sol | 6,371 † | 11,982 † | 5,041 → 21,748 | 547.81 |
| GPT-6.3 Astra | 8,109 † | 10,582 † | 9,111 → 19,112 | 497.33 |

Terra finished early and reported slightly fewer output tokens in this repeat. Luna, Sol and Astra each reported more before the cutoff. A longer window allowed later edits. One fresh run per model under different host loads cannot isolate its effect on quality.

## Run record

The four independent xhigh sessions began within 356 milliseconds of one another, starting at 03:57:25.998 UTC on December 29, 2026. They used Codex CLI 0.180.0 and the same local Three.js r188 runtime. The [ten-minute rules](../prompts/benchmark-10m.md) change only the time allowance in the [original rules](../prompts/benchmark.md). No work from the first iteration was supplied.

This group used a four-worker limit and an explicit host load override. The one-minute load was 578.46 on 18 logical CPUs at launch. All four timings are excluded from speed comparisons. Reported usage adds up to about **$1.14** at the published API rates, with three incomplete usage reports.

| Model | Compare | Try | Outcome | Recorder | Wall | Last save | Input | Output | Reasoning | Est. USD | Workers | Load at start / highest |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6 Luna | [Fruit Calendar](https://dmoliveira.github.io/renderfolio/?prompt=263&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.46 s | 600.48 s | 526.24 s | 177,319 | 20,314 | 6,554 | $0.0154 | 4 | 578.46 / 578.46 |
| GPT-6.1 Terra | [Fruit Calendar](https://dmoliveira.github.io/renderfolio/?prompt=263&iteration=Run%202) | 1 | Verified ‡ | 570.23 s | 570.24 s | 488.68 s | 386,808 | 10,470 | 2,419 | $0.0922 | 4 | 578.46 / 578.46 |
| GPT-6.2 Sol | [Fruit Calendar](https://dmoliveira.github.io/renderfolio/?prompt=263&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.37 s | 600.39 s | 547.81 s | 398,485 | 11,982 | 1,438 | $0.2047 | 4 | 578.46 / 578.46 |
| GPT-6.3 Astra | [Fruit Calendar](https://dmoliveira.github.io/renderfolio/?prompt=263&iteration=Run%202) | 1 | Verified at limit † ‡ | 600.19 s | 600.21 s | 497.33 s | 345,974 | 10,582 | 1,139 | $0.8287 | 4 | 578.46 / 578.46 |

† The recorder received partial usage before the cutoff. Input includes cached tokens. Reasoning tokens are included in output. Estimates use the [API-equivalent rate card](../public/prices-2026-12-25.json). Subscription charges are unknown.

‡ Elapsed times are preserved for review but excluded from matched timing comparisons. Load is the one-minute host average at launch and the highest value sampled during each attempt. The [measurement report](measurement-summary.md) compares only eligible groups. Usage updates approximate requests, and browser checks do not measure accuracy.
