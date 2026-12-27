# Benchmark resumption on 27 December 2026

The first iteration resumed with the same model IDs, xhigh setting, pinned inputs and five-minute limit used for the expanded suite. The first four prompts ran with up to eight workers. Later work used four workers after one unfinished stream reported HTTP 429. Concurrency and service load can affect timing, so compare run times with that context in mind.

Seven earlier submissions contained scripts cut off before their closing tags. Their original files, previews and measurements were preserved in the private attempt archive. All seven passed clean retries. A previously held Sol shader also passed a retry. The gallery records these as second attempts and retains the first-attempt outcomes in the progress statistics.

The first Luna Visual Synthesizer submission rendered but failed to produce sound when started. It was held and preserved as an earlier attempt. Its retry passed a muted browser test for sound output and stopping. The same test passed for the other seven Audio-Only Adventure and Visual Synthesizer submissions. Their run details record the separate audio checks. These checks do not evaluate the musical or listening experience.

The collector now holds unfinished script tags, and the recorder stops scheduling after a failed or timed-out stream reports an account limit. It also stops after repeated missing files. Missing files and temporary service errors remain visible as attempts. They do not establish a model's overall ability.

The first Sol Shadow Crossing result failed in the browser because of a duplicate global identifier. It was retained privately and a second attempt passed; the public run records the attempt number. Recent gamepad profiles are applied only by the gallery. Automated checks exercise movement, undo, choices, trade, trial playback and rewind on selected games; they are not complete playthroughs or physical-controller tests.

The room-acoustics comparison passed muted playback and stop checks for all four models. The musical-ecosystem comparison uses the same transport check where a recognizable control is available. A Luna physics-drawing result remained incomplete after three attempts and stays held; these checks do not grade audio quality or scientific correctness.

Under heavy local load, the browser capture deadline was lengthened and 3D captures were retried one at a time. Capture time is separate from the model generation limit.

The recorder also stops scheduling new timed attempts when the one-minute host load exceeds three times the logical CPU count. Already-started attempts finish normally. This avoids launching comparisons during severe local saturation; the guard does not change a model’s time limit.

The recorder can also use `--wait-for-load` to retain the next queued attempt and resume after load falls. It still stops for account limits, repeated missing outputs and low disk space; it does not publish results automatically.

For an explicitly chosen bounded pilot, `--allow-busy-host` overrides the load guard. Each new attempt records the worker limit, logical core count, one-minute host load at start and whether the guard was overridden. Elevated load or a different worker count can affect generation time and should be considered when comparing results.

The two Luna retries on prompts 181 and 182 were run with two workers under an explicitly recorded busy-host override. Both saved incomplete scripts and remain held. A separate matched ten-minute repeat uses an exact, separately stored prompt for all four models; it does not replace the five-minute results.

The [matched ten-minute violin report](violin-10m-2026-12-27.md) records each model’s partial usage, estimated cost and host conditions.

The [matched ten-minute fountain-pen report](fountain-pen-10m-2026-12-27.md) records the four models' timings, token usage, estimated costs and host conditions.

The first-iteration queue ran prompts 182–186 with up to two workers and an explicitly recorded busy-host override. These attempts use the original five-minute prompt; failures stay held and the ten-minute repeat remains separate. The public progress matrix is a dated snapshot. After validation, the queue paused because free disk space was below the three-GiB reserve.

The [five-minute batch report](benchmark-batch-182-186-2026-12-27.md) records the 18 verified results, host conditions, partial token counts and API-equivalent costs. Validation used a recorded GPU-assisted capture mode after software captures timed out under heavy load.

To retry held browser captures on macOS with the alternative capture path, set `RENDERFOLIO_CAPTURE_GPU=1` and run `python3 scripts/collect.py --refresh --workers 1` with the selected prompt IDs. The capture mode is recorded, and its frame-rate sample is marked not comparable. This setting does not change model generation.

After disk space recovered above ten GiB, the first-iteration queue continued with prompts 187–190, two workers and the recorded busy-host override.

A progress-only Pages deployment timed out while syncing the growing site. The deployment timeout is now 30 minutes; the previously published results remained available.

The [187–190 batch report](benchmark-batch-187-190-2026-12-27.md) records all 16 verified results and the preserved Luna retry. Expression and wing-cover controls were exercised for each model.

The queue continued with prompts 191–194 after the 187–190 batch was validated.

The [191–194 batch report](benchmark-batch-191-194-2026-12-27.md) records the 16 verified results and the preserved Luna turtle retry. All four locks passed a targeted blocked-versus-aligned interaction check; the check is recorded in each run's metadata.

The queue continued with prompts 195–198 after the 191–194 batch was validated.

The [195–198 batch report](benchmark-batch-195-198-2026-12-27.md) records the 16 verified mechanism studies. All four typewriters passed a two-press accumulation check, recorded in each run's metadata.

The queue continued with prompts 199–202 at four workers after host load fell; the normal host-load guard remains enabled.
