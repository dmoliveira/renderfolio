# Reproduce a challenge

[Browse the briefs](https://dmoliveira.github.io/renderfolio/?tab=Prompts) · [Four-model coverage](https://dmoliveira.github.io/renderfolio/?tab=Progress) · [Input index](../prompts/index.json)

## Start with the same inputs

1. Open a challenge, choose **View prompt**, then **Download kit**. The site verifies SHA-256 checksums before creating the ZIP. The kit contains the complete combined `prompt.md`, the pinned Three.js bundle, its license, a manifest and any required PNG or WAV. The full names, dimensions and crop instructions belong to the prompt.
2. Create a fresh working directory for each model. Put only `three.js` and the supplied input file, if any, in it. Preserve file names. Give the model the exact text of `prompt.md` as one turn. Attach the same PNG as an image when present. WAV inputs are local files that the model can inspect and process. Keep reference answers, previous submissions, assessments and example renders outside the working directory.
3. Record the model ID, reasoning effort, agent version, start time, elapsed time, token usage and timeout status. Save the unmodified `index.html`. A regenerated answer may differ even when every input byte is identical.
4. Open the extracted `viewer.html` in a browser and choose **Open HTML**. The viewer supplies the runtime and registered inputs to a scripts-only frame at 960 × 540. It works offline. Test the same viewport and the same user actions before drawing conclusions. Save a separate iteration for any change to a passing submission.

The Git files behind a prompt are `prompts/NNN.md`, a single newline and `prompts/<rules>.md`, all encoded in UTF-8. The archive records the digest of that exact concatenation. The [index](../prompts/index.json) names the default rules. For a repeat, use the exact `brief`, `rules` and `target.limitSeconds` from the run’s `manifest.json`. For example, the ten-minute iteration pairs the same brief with [benchmark-10m.md](../prompts/benchmark-10m.md) and a 600-second limit. Keep the trailing newlines. The ZIP already contains this combined text. All inline datasets and starter fragments are included there.

### Replay a submission

Open a result and choose **Download run**. Extract the ZIP and open `viewer.html`. Select **Play** to run the archived submission or **Open HTML** to inspect your own. The supplied reference and runtime are built into the viewer. **Stop** removes the active frame. The ZIP includes the unmodified HTML as inert text in `submission/index.html.txt`, alongside the measurements in `submission/metadata.json`. Verify these files with the SHA-256 hashes in `manifest.json`. Use a prompt-only kit during an independent trial.

### Assets

| Input            | Location and use                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sprites          | The [original fox and forest pack](../public/assets/015/forest.png) is the actual irregular 1536 × 1024 PNG. Suggested sound names printed on it are labels.                                |
| Reference panels | The [four contact sheets](reference-sheets.md) contain 12 panels each. `panel` in the index gives the one-based row and column for the starting panel. All models receive the entire sheet. |
| Visual reasoning | Questions 774–783 and 787 have individual PNGs. The mirror image is a synthetic photograph. The other ten diagrams come from [a vector drawing script](../scripts/diagrams.mjs).            |
| Audio            | Questions 874–883 have individual 24 kHz PCM WAVs. The [audio notes](fixtures/README.md) describe the fixed recordings and the signal generator.                                            |
| Other tasks      | Instructions contain the necessary data, constraints or directions to create original material. No separate reference asset is needed.                                                      |

Use the distributed files for repeat trials. Regenerating stochastic media can produce different images, voices or acoustics. The generation notes support inspection and further experiments.

## Run the benchmark locally

Use Node 24 or later, Python 3.10 or later and a current authenticated Codex CLI with the required models. Use a clean checkout. Only the generation commands consume model quota.

```sh
npm ci
node scripts/vendor.mjs
npx playwright install chromium
npm run check
```

The small example below starts four independent submissions for one prompt. The default iteration is 1. An existing local or published submission is skipped. Use a new positive iteration for a repeat and keep that value set while collecting.

```sh
export RENDERFOLIO_ITERATION=2
python3 scripts/record.py --live-usage --group-by-prompt --workers 4 luna,terra,sol,astra 059
python3 scripts/collect.py 059
npm run check
npm run dev
```

With `--group-by-prompt`, the recorder waits for enough idle workers to submit all missing models for the same prompt together. It checks the launch reserves and host load once per group. Use `--wait-for-load --wait-for-disk` to wait for recovery. The per-attempt disk monitor remains active. Four workers can admit one full four-model prompt, eight can overlap two. A smaller cap can handle a partial group if all missing models fit. Recorded start times can still differ due to setup and service scheduling. Omit the grouping flag to fill slots individually.

For a matched ten-minute repeat of a benchmark prompt, use a new iteration and pass `--extended-window` to the recorder. This uses [the ten-minute shared rules](../prompts/benchmark-10m.md), records the exact prompt and hash for every run, and keeps the iteration separate from the five-minute results. A retry of that attempt must also pass `--extended-window`. Run downloads include the exact prompt and time limit for the selected iteration. With the local development server running, `node scripts/test-extended-pack.mjs http://127.0.0.1:4278/` checks the extended prompt display and downloaded kit.

For a copy of the current matrix, leave the iteration at 1. For a new benchmark in a clean fork, pass an explicit list of IDs after the model keys. Process prompts in batches suited to the available quota, disk and memory. The runner skips existing attempts without issuing a second request. It pauses after repeated missing outputs or a failed stream reporting an account limit, including HTTP 429 at the time limit. Check the logs before relaunching after any interruption.

The recorder and collector use a three-GiB free-space reserve by default. Set `RENDERFOLIO_RESERVE_GIB=8` to raise it, for example when storage is fluctuating. The recorder checks the cache volume before and during an attempt. If space falls below the reserve, it stops the affected process group, holds the partial result for an explicit retry, and pauses further scheduling. Collection checks both the worktree and cache volumes before capture and before importing a result. If space is below the reserve, it logs a deferral and leaves the saved attempt available to collect later; it does not mark the model as failed. A browser check already in progress is not stopped automatically.

[Progress → All attempts and retry costs](https://dmoliveira.github.io/renderfolio/?tab=Progress&attempts=1) groups held attempts by the recorded cause. Switch between counts, elapsed time, input tokens, output tokens and estimated USD. A retry can replace a missing result while both attempts remain in the totals. A disk interruption is a recording failure and is excluded from matched timing, even when the process exits with the same code as a normal timeout. Token totals require both input and output counts. Asterisks mark incomplete coverage or partial usage. Each cell has a tooltip with coverage. Public data includes aggregate numbers and a fixed list of reasons. Private logs and withheld files stay local.

For a larger launch buffer, set `RENDERFOLIO_START_RESERVE_GIB=12` alongside `RENDERFOLIO_RESERVE_GIB=8`. With `--wait-for-disk`, the recorder waits for the 12 GiB launch buffer instead of exiting when space is low; active attempts still stop at the 8 GiB reserve and remain held for an explicit retry. Combine it with `--wait-for-load` to wait for both resources. The selected launch and stop reserves are retained in attempt metadata and the private audit. The launch reserve must be at least the stop reserve.

```sh
RENDERFOLIO_RESERVE_GIB=8 RENDERFOLIO_START_RESERVE_GIB=12 \
  python3 scripts/record.py --live-usage --wait-for-load --wait-for-disk --workers 4 luna,terra,sol,astra 059
```

### Wait for steady conditions

On a shared machine, add `--stable-start-seconds 90` to `record.py` or `retry.py`. This includes waiting for both free space and host load. A low reading, a busy reading or a gap in sampling restarts the 90 seconds. The recorder checks again before each group and uses the waiting time outside the model’s budget. The active disk guard still applies. The option is incompatible with `--allow-busy-host`.

```sh
RENDERFOLIO_START_RESERVE_GIB=8 RENDERFOLIO_RESERVE_GIB=3 \
  python3 scripts/record.py --stable-start-seconds 90 --live-usage \
  --group-by-prompt --workers 4 luna,terra,sol,astra 059
```

A retry waits before moving the previous attempt, then checks that the same record still needs a retry. An interruption during generation still ends the batch. Review the saved attempt before retrying it.

### Test a local result

To test a locally generated `index.html` without submitting it, place the file in a fresh directory called `work` inside an empty temporary folder. Run `node scripts/verify-run.mjs /path/to/temporary-folder 059` from this checkout. This writes a private preview and validation report into that temporary folder. The viewer injects the registered input and engine for the given prompt. Open the temporary folder only in a trusted local environment.

### Check for leftover test browsers

On macOS or Linux, run `python3 -B scripts/browser_audit.py` after a batch, especially after a timeout. The read-only check looks for your own headless Chromium shells that have been reparented to PID 1 in a completed recording directory. It checks both current and archived attempts. On macOS it uses `lsof`. It reports process IDs and run identifiers locally without printing paths or command lines.

Exit status 0 means the scan found no matching shell, 1 means a process deserves review, and 2 means the scan is incomplete. Other browser types, working directories and parent processes fall outside this check. A match alone does not show whether a browser is safe to close. Confirm that the recording ended, the process identity has not changed and there are no active clients or child jobs. The check never stops processes.

[Review the timing audit](browser-audit.md) to compare the original sample with the same model groups after removing possible overlap.

### Replay startup and inspect checks

Choose a result by its model name to see **Interaction checks**. A warning triangle marks a failed check. A question mark marks one the test could not resolve. These details stay hidden during a blind comparison. Some older results have only the original browser capture. A clean initial load cannot guarantee error-free playback on another device or a later visit.

On [Statistics](https://dmoliveira.github.io/renderfolio/?tab=Statistics&checks=review), choose **Interaction checks → Needs review** to find results with at least one failed or inconclusive check. Open a label beside the prompt to read the observations and replay that result. A result can appear in both individual filters. **Needs review** counts it once. **No checks** means no recorded interaction test. **All passed** requires at least one test and no failures or unresolved checks.

[Matched four-way](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1&checks=review) counts prompts. One failed or inconclusive check brings all four submissions into the review, including the CSV. **All passed** requires successful checks on every model. **No checks** requires all four to lack checks. For some prompts we tested different aspects of each interface. Use the individual observations and report before comparing behavior.

Run `node scripts/check-statistics-filters.mjs http://127.0.0.1:4173/` against a local production preview to test selection, export, pagination, small screens and blind mode.

To check for intermittent script errors, install Playwright Chromium and run the following from the repository root.

```sh
node scripts/vendor.mjs
node scripts/replay-starts.mjs 021
node scripts/replay-starts.mjs 021/terra/01
```

The first command after setup replays every playable first iteration for [Dream Machine](https://dmoliveira.github.io/renderfolio/?prompt=021&grid=2%C3%972). The second selects Terra alone. Each submission gets eight fresh documents in a muted 960 × 540 Chromium frame, one at a time. The program checks the engine, prompt, source and any input file against the archive. It listens for uncaught script errors through 700 ms after each load. It prints one JSON line per submission and exits with status 1 if any start raises an error. It never writes results back to the archive. Browser timing can change the counts.

On December 29, Luna, Sol and Astra each loaded cleanly eight times. Terra loaded cleanly five times. On starts 1, 3 and 7 its initial frame tried to read the name of a nonexistent scene. The animation uses the difference between the frame timestamp and an earlier call to `performance.now()`. When that difference is negative it can select a scene before the first one. The original successful capture remains in the archive alongside the failed repeat check. This measures startup reliability only.

During live playback a script error inside an experiment offers **Restart** or dismissal. Restart affects just that frame. The gallery receives a generic notice from the affected frame and keeps the original script and its exception intact. The viewer does not upload an error message. To test the controls against a local production preview, run `node scripts/test-interaction-checks.mjs http://127.0.0.1:4173/` with the appropriate preview port.

### Replay calendar and grid cases

Run the [boundary comparison](calendar-and-tile-boundaries-2026-12-30.md) with the archived first submissions from the repository root after browser setup.

```sh
node --test scripts/test-boundary-cases.mjs
node scripts/replay-boundary-checks.mjs 807 811
```

Use a single run ID such as `807/luna/01` for a narrower check. Each JSON line includes the source digest, default browser time zone, case counts and the first discrepancy per group. Compare the `mismatches` counts even when the command exits successfully. An unsupported interface or a browser error interrupts the check.

- **Calendar Day.** The reference enumerates possible New York clock readings minute by minute using the runtime’s time-zone database. It covers every minute of March 7 and October 31, 2026 plus 30 checks around month and year boundaries. The reference applies each program’s declared default policy for a skipped hour. For a repeated local time, the first occurrence is the default in all four programs. Repeating the cases with the browser set to UTC and Tokyo tests dependence on the machine’s local time zone.
- **Tile Boundaries.** Check the reported cells against direct positive-area overlap with each tile in a bounded grid. Compare indices without regard to order, retaining duplicates. The 3,207 boxes include exact contacts, negative positions, empty boxes, subpixel differences of 1/4 and 1/1024 and a reproducible mixed sample.

### Replay the early camera controls

Use the four explicit model names to leave other engines out. The [camera report](early-camera-controls-2026-12-30.md) gives results and limits of the checks.

```sh
node --test scripts/test-orbit-checks.mjs scripts/test-camera-pose.mjs
node scripts/world-navigation.mjs --orbit 001/{luna,terra,sol,astra}/01
```

Use Bash or Zsh for brace expansion. Replace `001` with `002` for the island or `003` for the marble machine. The replay reads the rendered perspective camera at 960 × 540. Each gesture must change its direction of motion on reversal. Both changes must exceed three times the idle change and a fixed minimum. Weak or missing responses are inconclusive. The checks do not assess scene quality or physics.

### Replay the reasoning verifiers

The [five comparisons](reasoning-verifiers-2026-12-30.md) use original Run 1 pages at 960 × 540. The independent answers live in [logic-cases.mjs](../scripts/logic-cases.mjs). The replay reads the displayed values or accessible labels after exercising the controls. For Opening Night, rehearsal and curtain changes are reported separately because the programs offer different choices.

```sh
node --test scripts/test-logic-cases.mjs
node scripts/replay-logic-checks.mjs 744 745 746 747 748
```

To repeat a single result, give a selector such as `744/sol/01`. Each JSON line records the source digest, observations and check outcomes. A completed replay may still report a failed check. A page error or unknown interface stops measurement for that submission.

### Recheck a 3D world's camera

After installing the dependencies and Playwright Chromium, run these commands from the repository root.

```sh
node scripts/vendor.mjs
node --test scripts/test-camera-pose.mjs scripts/test-shader-camera.mjs
node scripts/world-navigation.mjs 273/luna/01 278/sol/01 278/astra/01
node scripts/world-navigation.mjs 259
node scripts/world-navigation.mjs 258/astra/01 260/sol/01
```

A prompt ID tests the published first iterations. A run ID selects one model and iteration. The command verifies source and engine digests, opens each scene in a network-blocked 960 × 540 frame and prints one JSON record per result. It uses the archived files and consumes no model quota. It leaves the submission and gallery untouched.

The probe measures the rendered Three.js perspective camera in world coordinates. For the first Luna mountain-shadow run and the Sol and Astra frozen-lake runs, it reads the eye and viewing direction from the WebGL program that draws the world. These three pages steer the rays in a shader. The observer runs only during local replay and leaves the archived HTML unchanged.

The navigation check uses the same thresholds for either camera source. It samples idle drift, holds **W** for 750 ms and tries a drag if needed. After a drag it allows two seconds for momentum to settle. It then looks for a Home or reset-view button and compares both position and orientation with the opening view. Distances use each scene's own units and angles use radians. Keep these measurements within each scene.

An unrecognized camera, continuous camera motion, an unusual input or an unavailable button can produce an inconclusive check. Inspect that run manually. A passing return check does not establish a clear line of sight, collision handling or correct simulation behavior. The probe supports worlds without separate input assets. It is independent of benchmark capture and timing.

### Follow all three crowns

[Branch Paths](benchmark-batch-268-2026-12-29.md) uses four different ways to navigate the canopy. The replay checks three destinations in each model's own coordinate system. Select an individual run to repeat just one route.

```sh
node --test scripts/test-canopy-routes.mjs
node scripts/world-navigation.mjs --trails 268
node scripts/world-navigation.mjs --trails 268/sol/01
```

The replay clicks Luna’s labeled perches and waits for each arrival message. For Terra and Astra it sends directional key events to the frame, using the visible map marker or camera to steer. Sol’s squirrel follows taps in the overhead view. The test uses the nest position when the last label is hidden. It leaves the avatar, camera, map and archived source under the submission’s control.

The JSON output lists the three visits and any errors. An arrival requires the expected label for Luna, the matching location and marker for Terra, the squirrel position for Sol, or the first-person camera position for Astra. Measured positions must be within half a scene unit of the target in the horizontal plane. A timeout or incomplete route stays inconclusive. The separate visual check asks whether the map showed all three locations at 960 × 540.

### Walk both branches of Chalk and Echo

Use the cave routes from prompt 286 to find the shortcut, reach daylight and walk back to the start. The driver steers with movement keys. It reads Terra’s map marker and the first-person camera in the other three worlds.

```sh
node --test scripts/test-cavern-routes.mjs
node scripts/world-navigation.mjs --trails 286
node scripts/world-navigation.mjs --trails 286/astra/01
```

The route visits both branches, the link, the far exit and the entrance. Luna’s shortcut leads back to the entrance. In the other caves it connects the two arms. A passing visit requires every waypoint in order, the expected place label and a final position within half a scene unit of the target. Terra also needs to reveal its hidden passage on the map. The JSON output preserves the visits and any partial leg if the walker stalls. All movement happens during replay, outside generation time.

### Follow a river to its mouth

Start with Home in prompt 296. Play downstream through the rapids, pause in the farming region, travel back at least two percent of the route and then continue to the sea. The replay uses the default playback speed. Allow several minutes for all four trips.

```sh
node --test scripts/test-river-route.mjs
node scripts/world-navigation.mjs --river 296
node scripts/world-navigation.mjs --river 296/sol/01
```

Each line of JSON gives the route labels, progress, camera depth and number of frames at each stop. To confirm the pause, progress must hold steady for at least five frames. The upstream check requires the camera and progress marker to reverse together. The trace covers the trip from departure to the estuary and ends before Home. It requires one scene, at least 300 samples and a travel distance above 90% of the river’s axial extent. Each camera step must stay below 1% of that extent and each change of direction below 15 degrees. The thresholds flag large cuts in this replay. They do not measure frame rate or certify smoothness on other devices.

### Ride the gear to the workshop

Use [Clockwork Borough](benchmark-batch-293-296-2026-12-29.md#clockwork-borough) to test both the destination and the ride. The replay starts at the service hatch. On Luna, it tries to dock early and then waits for the alignment window. On Sol it queues the first trip immediately after Home and queues the second after a 1.5-second wait. The interaction uses only the original player controls.

```sh
node --test scripts/test-gear-route.mjs
node scripts/world-navigation.mjs --gear 294
node scripts/world-navigation.mjs --gear 294/sol/01
```

Each trip reports the workshop state, sampled world scale of the same mechanic, motion through the gear center and return to the hatch. `largest` is the biggest measured step in that player's scene units. `durationMs` is the time between the two samples at that step. Models use different scales, so compare departures within the same scene.

The original crossing check looks for at least three animation frames within two units of the center on the x axis and no step of two units or more. A missing actor, an unsupported route, or a sampling gap above 250 ms makes the crossing inconclusive. The final workshop message and an uninterrupted ride are separate observations.

### Find the airship from the square

Use [Airship Arrival](benchmark-batch-293-296-2026-12-29.md#airship-arrival) to check whether a flight, a landing and a walk through the streets connect to the same airship. The replay sends ordinary controls and observes the Three.js camera and scene in the local test player.

```sh
node --test scripts/test-airship-route.mjs
node scripts/world-navigation.mjs --airship 293
node scripts/world-navigation.mjs --airship 293/terra/01
```

The flight must move the camera over ten scene units at a height above 20. The dock drops the camera more than 12 units to a height below five. The walk must cover over five units, end within ten horizontal units of the square center and display the submitted square or ashore label. Home should bring the camera within 0.75 units of its starting point.

The replay identifies the ship by its opening position and checks the same group at the mooring, in the square and after turning. It aims the camera within 0.1 normalized device units of the center of the frame. For each point on a 32 × 18 grid across the view, a ray counts toward the ship only if the closest opaque mesh inside the camera’s clipping planes belongs to that group. This estimate excludes the interface, lines and translucent effects. Walking speed, the precise stopping position and camera motion can change the count. Review the linked screenshots for composition.

### Replay the summit climb

[Summit Path](benchmark-batch-289-292-2026-12-29.md#summit-path) asks for a river crossing, switchbacks, a summit shrine and a look back down the mountain. Replay all published first-iteration walks or select one model.

```sh
node --test scripts/test-summit-route.mjs
node scripts/world-navigation.mjs --summit 292
node scripts/world-navigation.mjs --summit 292/luna/01
```

The observer holds W, reads the displayed location and progress, then uses the player's look-back and Home controls. It checks the order of the crossing, winding ascent and shrine. The meter must advance from zero to 100 without falling. Fewer than 15 distinct progress values leave the progression check inconclusive. The input ends after 105 seconds, or 9.5 seconds with no change in either label.

The turn angle includes pitch. The valley cosine compares the new horizontal heading with the direction from the camera to a reference point in the valley. Positive means the camera faces that half of the scene. A roof or wall can still obscure the trail. Check the linked frames before drawing conclusions about visibility.

### Revisit streamed terrain

Prompt 291 tests whether the scenery stays consistent as the viewer leaves and returns. Walk out twice, using Home after each leg. The replay holds W for roughly 2.65 and 4.65 tile widths and uses Shift in Luna and Astra. Each model has its own tile size.

```sh
node --test scripts/test-terrain-stream.mjs
node scripts/world-navigation.mjs --terrain 291
node scripts/world-navigation.mjs --terrain 291/terra/01
```

The five stops record tile counts, shared edge heights, evictions, geometry disposal events and the terrain rebuilt on return. The observer compares the original ground positions and vertex colors element by element, excluding props appended to the same buffers. It checks shared heights to within 0.00001 scene units. Tile counts must fit each world’s configured radius, including Luna’s extra ring. Reruns can cross a different number of tile boundaries as frame rates vary.

These checks cover the sampled terrain. They cannot establish a bound on total browser memory, texture use or long-term growth. The observer runs only during replay and leaves the archived HTML unchanged.

### Test a moving sun

In [Valley Sundial](benchmark-batch-270-271-2026-12-29.md#valley-sundial), all four models use a Three.js directional light. Run the original time controls at 06:00, 12:00, 18:00 and 06:00 again.

```sh
node --test scripts/test-daylight.mjs
node scripts/world-navigation.mjs --sun 271
```

Each reading waits 1.4 seconds after moving the slider. With a vector `(x, y, z)` from the light’s target to its source, a one-unit vertical pole projects its tip to `(−x/y, −z/y)` on the horizontal plane. The replay needs an active shadow map, a visible caster and receiver, and a single shadow-casting directional light above the horizon. It checks that the measured projection shortens at noon, turns through more than 90 degrees over the day and returns within 0.01 units at the next sunrise. The camera must stay within 0.05 units and 0.05 radians of its start. This test measures the lighting setup. Inspect the images for actual terrain shadows.

### Walk through accumulating snow

Replay all seven [First Tracks submissions](first-tracks-10m-2026-12-29.md) with the same walk and pause. The five-minute set has three files and the ten-minute set has four.

```sh
node --test scripts/test-snowfall.mjs
node scripts/world-navigation.mjs --snow 270 270/luna/02 270/terra/02 270/sol/02 270/astra/02
```

The three samples show the state before the walk, after the walk and after increasing the snowfall. Terra changes the weather automatically. The replay reads each submission's own geometry, including instanced shoes, textured planes and static tracks. Compare changes within a run. The models use different scene units. `raised` reports changes in roof height, scale or morph weight. `softened` records whether the first mark lightened, faded or disappeared. Missing evidence returns `null`. A measured walk can still reveal a failed control.

### Replay a change in a 3D world

The stage replay supports Windfall, Living Lanterns, Fruit Calendar, High Marsh, Reef Divide and [Storm Front](storm-front-2026-12-29.md). A prompt ID selects the available first iterations. A full run ID also lets you replay a supported later iteration, including the [ten-minute Fruit Calendar submissions](fruit-calendar-10m-2026-12-29.md). The command checks the archived task, rules, time limit, hashes and local engine before opening the same isolated viewer as the camera replay.

```sh
node --test scripts/test-replay-inputs.mjs scripts/test-world-stages.mjs
node scripts/world-navigation.mjs --stages 261 262
node scripts/world-navigation.mjs --stages 263/terra/01 264/astra/01
node scripts/world-navigation.mjs --stages 266 272
node scripts/world-navigation.mjs --stages 263/luna/02 263/terra/02 263/sol/02 263/astra/02
```

Each run selects the first setting, the second and then the first again. This moves between damaged and recovered forest, minimum and maximum light, bloom and harvest, low and high tide, the reef edge and lagoon, or clear and rainy skies. Each step waits 1.05 to 2 seconds for a change in place or 2.5 to 5.7 seconds for a reef crossing. For a slider, `values` records its actual reading. For a pair of buttons, it records the selectors clicked.

The replay crops the central 780 × 380 pixels of a 960 × 540 JPEG and samples it at 64 × 36. `change` is the mean absolute RGB difference between the first two images on a 0–255 scale. `restore` compares the first and last to estimate movement unrelated to the control. A clear change exceeds 2.5 and exceeds 1.35 times the return difference. The forest and coastal town also require the camera to stay within 0.05 world units and 0.05 radians. The cave must start above a luma of 1 and brighten by more than 1.5. The reef camera must move over 1 world unit and return to within 0.5 units of its starting station.

Small changes stay inconclusive. Review the view, visible mesh and instance counts, camera drift and luma together. For example, saplings near a distant log may affect only a few pixels. Some scenes hide blossoms by shrinking individual instances to a point. The separate `collapsedInstances` reading counts those zero-scale matrices and has no effect on the pass threshold. These measurements depend on the browser and the renderer. They cannot tell whether the intended species grew, a branch stayed in place or the shoreline is physically accurate.

### Replay the drawing tools

Use the archived run IDs to compare the same gestures at two time limits. The replays verify the original HTML, complete prompt and runtime against the published digests. They run one at a time in isolated Chromium frames with external requests blocked.

```sh
node --test scripts/test-drawing-metrics.mjs
node scripts/drawing-replay.mjs 086/terra/01 086/terra/02
node scripts/drawing-replay.mjs 119/sol/01 119/sol/02
```

Each line of JSON identifies the run, the check outcomes and the sampled colors or image differences. The [drawing comparison](drawing-tools-10m-2026-12-29.md) explains the gestures, thresholds and limitations. A missing or low-contrast signal is inconclusive. Check the effects in the viewer before interpreting them.

### Replay the image edits

Use the PNGs and archived first attempts in this checkout to repeat the measurements in [Glass, a miniature hiker and a street panorama](benchmark-batch-325-327-2026-12-29.md) and [Window light, print on stone and rain on glass](benchmark-batch-328-330-2026-12-29.md). After the local setup above, run from the repository root.

```sh
node --test scripts/test-image-measures.mjs
node scripts/replay-image-checks.mjs 327 328
```

Omit the numbers to replay all supported submissions from prompts 305, 322–323 and 325–333. The script checks the model ID and the digests of the complete brief, engine, source sheet and reconstructed HTML. It opens one submission at a time in a 960 × 540 Chromium frame with only scripts allowed and network requests blocked. It reads raw pixels and writes one JSON line per result to standard output. It makes no model calls and leaves the gallery unchanged. A missing result, integrity mismatch or failed interaction makes the command exit unsuccessfully.

| Prompt | How to read the measurements |
| --- | --- |
| 305 | In the [room comparison](room-tile-and-train-2026-12-30.md), `blueGain` measures the mean change in blue minus green. `drift` measures mean absolute luma change. `changed` counts pixels with an RGB channel change above 18. |
| 322 | `blue` counts pixels with more blue than red in the 70 × 70 center of the repaired tile. `grout` and `outside` count changes above 18 in the adjacent seams and beyond the repair margin. `closest` locates the best luma correlation with seven intact blue tiles within a three-pixel shift. |
| 323 | Compare strength at 0 and 100%. `responsive` counts pixels that change, `profileChanged` tracks the edge display, `ratio` compares mean horizontal luma differences to the source, and `overshoot` counts samples more than 12 levels outside the source range within six pixels horizontally. |
| 325–326 | `changed` counts destination pixels where an RGB channel changed by more than 18. `border` counts those in the outer 15 pixels. |
| 327 | `leftDiff` and `rightDiff` count mismatched RGBA bytes in each view. `matches` lists exact overlap widths in pixels. `blendDiff` and `displayDiff` count pixels differing from the original before and after any visible guides. |
| 328 | `sourceDiff` counts input pixels that differ. `maxError` gives the largest channel discrepancy against the two reference exposures or Terra’s fixed blend. `meanChange` is per RGB channel. `before255` and `after255` count saturated channel values. |
| 329 | `dark` counts low-brightness samples near the railing. `changed` counts edits to those pixels. `crossing` counts samples with edits both six pixels above and six below. |
| 330 | `strong` counts source edges. `inPlace` and `shifted` count similar edges in the result at the original position and seven pixels to the right. |
| 331 | Look at the differences in motion between patches, the sampled frame times, and whether the image holds still during Pause and changes on resume. `unfilled` counts translucent backing pixels in each sample. |
| 332 | The Alpha view shows the matte. `retained` counts bright, narrow samples still visible. `neighbors` counts visible samples on their flanks and `isolated` counts visible centers with both flanks clear. |
| 333 | `above`, `under` and `front` count changes in three horizontal bands. `feet` compares 34 pixels inside each front foot and neighboring strips. `shade` and `light` give average brightness before and after in two floor patches. |

For the treehouse scene the script samples six frames, averaging 2 × 2 blocks for the two double-resolution canvases. It tracks the same five patches in each frame and checks Pause and Play. Each offset is the largest difference in movement between a reliable patch and the distant village. A zero can also mean that there was no confident match. The pointer test for Terra pauses the scene and increases depth before hovering at 5%, 95% and 5% of the canvas width. The relative motion and sample times can vary on each replay. Consult the [treehouse, bicycle and rug comparison](benchmark-batch-331-333-2026-12-29.md) for the patch positions, assumptions and full first-attempt record.

For 327 Terra the replay also reads the blend before the guides are painted. For 330 Luna it reads the full-resolution result before display scaling. For 332 Luna it captures the 362 × 362 Alpha canvas drawn into the native-scale view. The checks use the interfaces of these specific submissions. A large edit, unchanged pixels or a close match can each be desirable in a different part of a picture. See the reports for example frames and limitations.

### Replay the sprite checks

In **View prompt → Inspect image**, select **Breakables**, **Collectibles** or **Blue slashes** and turn on **Markers**. Use the arrows or choose an item by name. A marker gives a source pixel on the original image. At high zoom the view follows the selected point. The [21 item markers](../src/forest-items.js) are only used for review. The model receives the original artwork without labels or guides added by the gallery.

In a built checkout, open **View prompt → Inspect image** to inspect the artwork supplied with an experiment. Choose a region and use **1:1**, **2×** or **4×**. Drag or use the arrow keys in the focused image to pan. On the fox sheet, **Markers** shows the poses we counted by eye in the selected row. The [landmarks](../src/forest-poses.js) belong to the viewer and the checks. Models receive only the benchmark inputs.

```sh
node --test scripts/test-{forest-reference,sheet-observer,strip-matching,fox-controls,walk-metrics,arc-metrics,atlas-metrics,prop-drag,sprite-path}.mjs
node scripts/replay-sprite-checks.mjs 063 115 334 335 336 337 338 339 340 341
node --test scripts/test-pickup-metrics.mjs scripts/test-scarf-metrics.mjs
node scripts/replay-sprite-checks.mjs 341 | node scripts/plot-scarf-checks.mjs > scarves.svg
node scripts/check-image-inspector.mjs
node scripts/replay-sprite-checks.mjs 339 | node scripts/plot-sprite-paths.mjs > paths.svg
```

The replay verifies the archived prompt, implementation, image and engine against their digests. It opens one 960 × 540 sandboxed frame at a time in Chromium with network requests blocked. Each line of JSON describes a single five-minute submission. Use a full run ID such as `334/sol/01` to narrow the check. The final command exercises the viewer in a local production build from `npm run build`.

- **Source.** `sheetConfirmed` identifies the exact supplied image in observed canvas reads. `coverage.single` counts each marked pose once if a source rectangle includes that point and no other. Whole-sheet loads do not count. Scaled copies and private intermediate buffers can hide crops. A missing observation is inconclusive.
- **Embedded strips.** [The earlier repairs](forest-sources-2026-12-29.md) also use PNG strips embedded in the source. The script checks a bounded set of small, literal PNGs and their observed cells. Each supported match needs a unique source location and an exact RGB match for **every** pixel with alpha ≥ 128 in that cell. `unchanged` counts those where alpha also matches. `embeddedCoverage` applies the same landmarks.
- **Masks.** `partialWrites` counts small canvas writes (up to 65,536 pixels, first 128 writes observed) with more than 20 transparent and 100 nontransparent pixels. `masks` totals transparent, partially transparent and opaque pixels across those writes. Writes can repeat. `truncated` flags more than 512 distinct source rectangles.
- **Playback.** For supported [Fox Frames](benchmark-334-2026-12-29.md) controls the script selects all nine rows and steps the Walk preview forward and back. Frame indices, distinct images and pixel differences are separate observations. `changed` counts changed RGBA pixels once each, `above18` requires a channel difference greater than 18, and `max` is the largest absolute channel difference. Automatic playback can start on another frame. Readback and browser differences can affect individual color values.
- **Ground Contact.** The replay uses the seven frame buttons and reads the masks drawn into each lane. It checks for seven different masks and requires both lanes to draw the same bytes for each pose. In `walk.spans`, 128 and 192 are alpha thresholds on a 0–255 scale. Each measurement uses the lowest row with at least two qualifying pixels. `canvas` is the vertical range of these edges in the preview buffer. `source` divides by the shared scale within a lane, or remains unknown if the scale changes. The measure includes shadows and any surviving background.
- **Energy Arc.** `arcs.unique` groups byte-identical masks, counting how often each was written. The sampling limit is 32 writes of 40–512 × 40–128 pixels. `edge32` and `edge128` count border pixels at or above each alpha threshold, counting each corner once. `arcs.common` compares the same four regions in each entry using the observed source rectangles in extraction order. It is omitted from interpretation when the dimensions or frame counts disagree. A dark sample uses an original maximum color channel ≤ 50. A bright sample uses original green ≥ 180 and blue ≥ 190. The samples come from source colors. No hand-labeled masks are available.
- **Packed Atlas.** Look for the canvas with the dimensions shown by the submission. The replay lists candidate canvases with at least ten unscaled, integer-aligned image writes, including offscreen canvases. A candidate can also be a source map or a preview. An exact two-pass sequence of draws followed by mask writes in the same order occupies one set of rectangles. The replay retains the first pass under `beforeMask`. Compare the candidate with `inventory`, which reads the controls or exported data. The `matched` count records exact positions and sizes observed in a single pass. A clip path may leave a position unmatched. For a valid layout, `waste` is the percentage of atlas pixels outside all content rectangles, including empty space reserved for padding. It ignores transparent pixels inside the rectangles. A `minimumGap` of 2 allows a shared two-pixel gap. Two independent borders require a gap of at least 4 and a `minimumEdge` of at least 2. Overlap or clipping makes the waste calculation unavailable.
- **Props and items.** `items` counts the marked objects read individually from the source. A single read around one landmark can include stray edges. Reading a broad area and splitting it later may leave no individual rectangles. Inspect the resulting masks and motion separately.
- **Fox thumbnails.** In Luna the script selects individual frames from the strip. `displayedBoxes` uses the source coordinates and dimensions shown by the player. Selecting the first thumbnail again tests reproducibility independently of the automatic loop.
- **Prop Separation.** With edge overlays off, the observer records the positions of small image canvases drawn onto the stage. It aims at a visible pixel near the center of each, drags about 40 CSS pixels with the mouse, compares every position and presses Reset. A null observation or an incomplete trial list needs review. The result cannot establish the fidelity of every cut edge.
- **Four Directions.** The route probe follows the ground shadow in Luna, Terra and Astra, and the sprite anchor two source pixels above the bottom in Sol. The four corners are the extremes along the diagonals after normalizing each axis independently. Lengths and angles use the original CSS pixel coordinates. A closed cycle must visit the corners in sequence within three pixels and return to the first. The square check allows a longest-to-shortest ratio of 1.05 and a three-degree angle tolerance. It also checks the distance from each sample to the nearest side and rejects jumps longer than a quarter of the shortest side. This measures the visible projection at 960 × 540.
To repeat the control observations, run the following scripts after installing the project dependencies. They use the saved submissions and pinned artwork, open one local browser at a time and put screenshots and JSON in the chosen output directory. The terrain movement result requires visual review of the screenshots.

```bash
export RENDERFOLIO_EVIDENCE_DIR=.private/forest-review
node scripts/replay-terrain-controls.mjs
node scripts/replay-animation-controls.mjs
node scripts/replay-turn-controls.mjs
node scripts/replay-equipment-controls.mjs
```

- **Terrain pieces.** In the source-image inspector choose **Blocks and falls** or **Ledges**, then enable markers to locate 13 visible points on the supplied sheet. The replay counts a point only when a valid source rectangle contains that marked piece without another marked object. A full-sheet read, shared crop or absent rectangle cannot establish separate extraction. This does not count how many times a piece appears on the canvas.
- **The Pickup.** Compare the center of the last visible crystal rectangle with the marker on the first draw without a visible crystal. The replay also checks the bounds of the blue pixels in that rectangle. A source pixel counts if alpha is at least 128, blue is at least 130, green is at least 65, blue exceeds red by at least 35 and green exceeds red by at least 20. At least 100 samples must agree. Compare `ink.gap` and `ink.normalized` with the values for the whole rectangle. The frame before contact is one slider step earlier where a timeline is available. For Terra, which has no seek control, the replay follows the fade through its first zero-alpha draw. `gap` is in scene pixels and `normalized` divides by the crystal width. `paintedDistance` is the distance from the anchor to the nearest fox pixel center with alpha at least 128. This can identify a marker over empty space. Confirm which body part is under the marker visually. Playback estimates use each program’s own time-step cap. Terra has a single speed, so the replay estimates its cycle duration.
- **Scarf Variants.** Choose violet (`#7b31dc`) and green (`#24dd85`) and step through eight Run and six Jump poses at both settings. Inspect unscaled canvas inputs to the comparison. For each pose, [five points](../scripts/scarf-points.mjs) mark the scarf, two fur details, a highlight and a dark facial feature. At least three of the four non-scarf points must match. A direct, unscaled crop can resolve a tie between two possible rows. Missing or ambiguous poses stay unmeasured. A transparent facial point in the extracted original is reported separately from changes made during recoloring. A palette response requires the same original image both times, an RGB channel shift over 18 from the original for both selections and over 18 between selections. The other points allow a difference of three per channel. Alpha changes are counted across every paired pixel, including transparent backgrounds.

## Measurements

For new runs, the recorder samples the one-minute host load at launch and approximately every five seconds while a model works. The gallery and CSV show the starting load and highest observed sample when available. If a sample exceeds three times the logical CPU count, the recorder retains the result and marks its timing as ineligible for matched summaries. Older runs may only have a launch sample or a manual timing note.

The recorder retains monotonic elapsed time and, for new attempts, wall-clock elapsed time. A substantial gap can indicate sleep or a clock adjustment; wall time is unavailable if the clock moved backward. The gallery and CSV show both when available. Older attempts may lack wall time; an explicitly estimated value identifies its source in the timing note.

[Resumption notes](resumption-2026-12-27.md) describe the 27 December retries, audio checks and concurrency change.

- The four-model track uses GPT-6 Luna, GPT-6.1 Terra, GPT-6.2 Sol and GPT-6.3 Astra at xhigh. Display order is a browsing preference. The specific model IDs are in the [runner](../scripts/record.py) and per-run metadata. Future provider changes behind an ID can affect exact reproducibility.
- Original prompts 001–003 have no fixed clock. 004–014 have five minutes and 015 has ten. Grand Challenges 016–027 have ten minutes. 028–893 have five minutes. A time limit is a ceiling. A model may finish early.
- Expanded runs use a single independent Codex turn, with isolated files and no web search, saved memories or subagents. The initial recordings use `codex exec`. The live-usage option uses the same Codex CLI over stdio, checks the requested model and xhigh, and saves incremental usage counters. The run details identify this recorder. Newer live records include the exact CLI version reported at initialization. Older records omit the version when it was unavailable. Sessions can finish between reports.
- The timer starts at process launch. Inputs are pinned before launch. The browser check occurs after generation. A file saved before a timeout can be displayed if it passes. A partial usage figure is marked with an asterisk and can exclude the unfinished request. Missing counts stay empty. Costs use [the rate card](../public/prices-2026-12-25.json) and are estimates of API equivalents.
- Source, prompt, engine and input digests support content verification. The collector compares each archived GPT working copy with the registered bytes before importing a result. The HTML is stored as JSON and displayed inside a scripts-only frame with no same-origin access. For PNGs and WAVs the viewer replaces quoted local file names with data URLs. The capture browser aborts external requests.
- Most `source.json` files contain an HTML string. When a model embeds the exact input as base64, the file contains `assetBase64Parts`. Join those strings with the base64 encoding of the registered input, without a prefix or line breaks. This reconstructs the submitted HTML byte for byte. The [decoder](../src/source.js) is shared by the checks and gallery. Every source is checked against the original SHA-256.
- The collector holds submissions with incomplete script tags before browser capture. The browser loads each new render at 960 × 540, checks for exceptions and a nonblank preview, and exercises basic game input. For Audio-Only Adventure, Visual Synthesizer, Acoustic Architecture and Musical Ecosystem, it also checks sound startup and stopping when it finds recognizable controls; the result records whether the audio and stop checks ran. If the capture browser is busy, rerun the check with `python3 scripts/collect.py --refresh --workers 1 049` using the affected prompt ID. This reopens the saved file without asking the model for a new answer. Browser setup and screenshot timeouts are separate from generation limits. If the 180-second browser check expires, the collector allows up to 15 seconds for Playwright to close Chromium. Late output stays on hold even if cleanup succeeds. A passing render can still have incorrect calculations, incomplete interactions, a poor composition or missing sounds. Evaluate the actual result against the prompt.
- Public progress is a timestamped snapshot of the first four-model matrix. A held attempt has no playable submission. Prior historical records may include failed runs in History and Statistics. The public comparison grid excludes those errors. A retry uses the same task in a fresh folder. Its attempt number is shown separately from the iteration. A selected result’s time and cost describe that attempt.

Frame-rate samples reflect the capture browser and machine, not just the submission. When capture conditions make those samples unreliable, the gallery omits FPS from comparisons and retains the raw observation with a reliability flag in the run metadata.

Run `node scripts/test-audio-transport.mjs` after installing Playwright Chromium to check the sound detector against a working tone, a silent failure and an unrecognized control. The browser is muted.
To repeat a saved run's sound check, pass its ID to `node scripts/check-audio-run.mjs 100/luna/01`. The command reports when it cannot identify the controls and leaves the saved submission and metadata unchanged.

### Matched measurements

The [matched view](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1) uses the first iteration and first attempt of each exact model. Every model must have the same prompt and asset digests, time limit, agent, recorder and xhigh setting. All four must exit normally, pass browser checks and have complete usage and cost estimates. Runs with a recorded wall-clock gap over five seconds or a backward clock adjustment are excluded; older runs without wall time remain eligible. This subset can overrepresent easier tasks. Read it with the attempt totals on the Progress page.

The [measurement exporter](../scripts/matched.py) uses the subset recorded with incremental counters. Run `python3 scripts/report.py` for the [current Markdown report](measurement-summary.md). Run `python3 scripts/matched.py --baseline luna --candidate sol` for comparison JSON. The unit in `turns` is a distinct cumulative usage update, an estimate of model requests within one user turn. Counts can differ from tool calls. The pass flag measures browser eligibility only. A model that uses more requests at the same pass rate warrants further inspection of the actual work. Costs are API equivalents for the selected attempt.

A submission may contain the entire input encoded inline. For a supplied contact sheet, the harness can also identify an embedded panel by comparing each decoded pixel against the registered region. The result viewer marks this delivery mode. An exact precomputed panel can pass a load test even when the brief asks for cropping at runtime. Such instruction-following details still need review.

## Reading retries

Open a published first-iteration result and expand the attempt count to see why earlier tries were held, how long each ran, and the input, output and estimated cost reported for each try. The combined time adds recorder seconds across attempts. It excludes queue and review time. A combined cost is shown only when each try has a price. The estimate is marked partial if any usage report was incomplete.

The Statistics CSV keeps the displayed submission in the original columns. Columns beginning with `prior` cover only earlier attempts. A missing price or token count leaves the corresponding prior total blank. The progress snapshot includes these summaries only when a published result has a complete sequence of earlier attempts. It uses fixed outcome labels and keeps the held sources, previews and error logs private. Matched comparisons still exclude retries.

## Private review

The **First attempts** chart on Progress uses expanded five-minute prompts only. All four initial attempts need the recorded xhigh setting, matching recorder and CLI version fields, original prompt and input digests, and the pinned engine. A missing version can match only another missing version. Groups with a CLI failure, an unresolved browser capture or a pending first attempt are excluded. A normal exit and a saved file at the deadline count separately when they pass the browser check. Held first attempts remain in the denominator after retries. The public snapshot lists the eligible prompt IDs and aggregate outcomes. Statistics uses a stricter sample for token and cost comparisons because time-limited runs can have incomplete usage.

`python3 scripts/progress.py` records per-attempt status in `.private/runs.csv` and produces a sanitized first-iteration snapshot in `public/progress.json`. After stopping the workers and collecting saved files, use `python3 scripts/progress.py --paused` to mark a checkpoint. This flag labels the snapshot and checks for unfinished work. It does not control the workers. A normal collection refreshes the status when runs resume. Keep the CSV, command logs and working folders outside the public archive. Inspect validation errors locally before choosing a retry.

```sh
python3 scripts/collect.py --refresh 059
python3 scripts/retry.py --models sol --workers 1 --live-usage 059
python3 scripts/collect.py 059
```

Retrying only applies to held attempts or attempts that saved no file. It moves the original into the private attempts directory. Never edit a submission by hand. A different prompt, different asset or feedback intervention belongs in a separately identified benchmark.

## Tracing sheet panels

For the four-by-three reference sheets, run `node scripts/replay-asset-panels.mjs 329/luna/01` to inspect an existing result, or pass a published prompt or run ID from 354–373. The replay checks the registered prompt, source, runtime and input hashes, then reports the expected panel and observed direct source reads as JSON lines. It runs the saved submission in a muted sandbox and does not edit it. Run `node --test scripts/test-panel-reference.mjs` to check the panel coordinates and intersection arithmetic.

A direct read of a broad rectangle can include the intended panel without proving which pixels were used. Conversely, canvas copies and other transformations may hide later reads from the observer. This trace does not grade the edit, its visual accuracy, or its controls; inspect those separately.

## One-dimensional collision reference

For prompt 377, `scripts/collision-reference.mjs` provides a reference for two point masses already at contact on one axis, with body 1 on the left. Use kilograms, meters per second and restitution from zero to one. For example:

```sh
node --input-type=module -e 'import {collision1D} from "./scripts/collision-reference.mjs"; console.log(collision1D({m1:2,m2:3,u1:4,u2:-1,e:1}))'
node --test scripts/test-collision-reference.mjs
```

The reference reports velocities, center-of-mass frame, impulse, momentum and kinetic energy immediately before and after impact. Its tests also check conservation, restitution, energy loss and changes of reference frame across 250 deterministic unequal-mass cases. It applies no impulse to separating or co-moving bodies. Compare it only with equivalent conditions: no external impulse during the impact and no tangential, rotational or friction effects. A time-stepped simulation can differ with time step and contact treatment; record those settings and avoid treating a mismatch as proof of failure before checking the assumptions.

## Differential speed spot check

Run `node scripts/replay-differential.mjs` to replay the four published prompt 401 submissions in a muted, network-isolated viewer and recalculate their displayed wheel-speed averages at three radii. Run `node scripts/check-differential-geometry.mjs` to independently compare the saved wheel speeds with the submissions’ stated turning geometry. The [review](differential-speed-check-2027-01-01.md) explains the units, corrected reference labels, rounding tolerance and limits of these checks. Prepare the pinned engine with `node scripts/vendor.mjs` first.

## Slider-crank geometry spot check

Run `node --test scripts/test-crank-reference.mjs` and `node scripts/replay-crank.mjs` to compare displayed position, velocity and stroke with an independent in-line crank reference for the four prompt 395 submissions. The [review](crank-geometry-check-2027-01-01.md) describes the angle and display rounding allowances, differing position conventions and limits. Prepare the pinned engine with `node scripts/vendor.mjs` first.
