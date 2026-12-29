# Contributing to Renderfolio

## A new prompt

1. Add `prompts/NNN.md` and register the stable numeric ID, name, collection, class, subclass and rules in [prompts/index.json](prompts/index.json). Use a fresh ID if you change an existing question or input. Keep the previous version intact.
2. Use [benchmark](prompts/benchmark.md) for a five-minute challenge or [grand](prompts/grand.md) for ten minutes. Existing prompts preserve their original rules. Set `controls` for keyboard interaction, and `game` for a playable game.
3. Keep required images and WAVs in `public/assets`. Include their relative path in `asset` and SHA-256 in `assetHash`. Name a new per-task file `assets/NNN/input.png` or `assets/NNN/input.wav`. Specify the exact quoted relative filename in the brief. A reference sheet also records its one-based row and column in `panel`. Document provenance and make sure the input can be distributed publicly.
4. Run `npm ci`, `node scripts/vendor.mjs`, `node scripts/prompt-index.mjs`, `python3 scripts/catalog.py` and `npm run check`. Inspect the prompt and download kit locally with `npm run dev`. No model account is needed to test the gallery.

## A model submission

Follow the [reproduction guide](docs/reproducing.md) to generate, verify and collect a single run. The generation step consumes quota. The default matrix uses explicit model keys. The runner's separate `all` option includes additional providers.

- Review the source and preview for unexpected code, network requests, identifying data and resource use. Keep failures in the private ledger. Preserve the model’s exact HTML.
- Keep successful results in `public/runs/<prompt>/<model-key>/<iteration>/` with a unique ID, model version, UTC start, reasoning, elapsed time, nullable usage, digests and browser checks. The source in `source.json` is a string, or `assetBase64Parts` when an exact input is embedded. Use [sourceText](src/source.js) to reconstruct it. Include the preview, metadata, refreshed catalog and progress snapshot. Refresh the Markdown report with `python3 scripts/report.py > docs/measurement-summary.md`.
- For a later iteration, set `RENDERFOLIO_ITERATION` to the next positive integer before recording and collecting. Never overwrite an earlier success. The progress page tracks iteration one. Additional ledgers stay in `.private/`.
- Run `npm run check && npm run build`. With Chromium installed and the app running locally, use the browser tests under `scripts/` including `models.mjs`, `compare.mjs`, `resources.mjs`, `replay.mjs`, `measure.mjs`, `browse.mjs`, `controls.mjs`, `game-controls.mjs`, `sprites.mjs`, `audit.mjs` and `smoke.mjs`. Supply the local base URL with its trailing slash as the first argument. Append `--all` to the resources test to exercise every ZIP download, including the offline viewer and associated media.
- Describe any departures from the protocol in your pull request. Keep account details, private logs, session identifiers, credentials and personal machine paths out of commits.

## Controller support after generation

Games automatically get viewer controls. Check the finished submission with **Controller** after collection. Try movement, a primary action, held inputs and restart. If it needs different controls, add a prompt default or a result ID override in [profiles.ts](src/gamepad/profiles.ts). Use the input the original game already handles. Face bindings run from bottom to right, left and top. Keep controller code out of the prompt, collected HTML, capture, scoring and offline export.

With Node 24 and a local preview, run the following checks.

```sh
node scripts/folds.mjs http://127.0.0.1:4173/
node scripts/gamepad.mjs http://127.0.0.1:4173/
node scripts/gamepad-setup.mjs http://127.0.0.1:4173/
node scripts/gamepad-audit.mjs http://127.0.0.1:4173/
```

The first three also accept `firefox` or `webkit` as the second argument. The local Chromium audit sends simulated controller input to each available game. Pass a result pattern such as `'^015/'` as its second argument for a smaller check. This tests input delivery. Verify gameplay and device pairing separately.

## Experiment reports

To link a report from the result dialog, save it as a dated Markdown file such as `docs/storm-front-2026-12-29.md`. Use a lowercase, hyphenated name. Include a [comparison link](https://dmoliveira.github.io/renderfolio/?prompt=272&iteration=Run%201) for each prompt and iteration the report covers. Keep `?prompt=272&iteration=Run%201` at the start of the query and change the numbers as needed.

Run `python3 scripts/catalog.py` and `npm run check`. The catalog indexes each combination once. For follow-ups, link related reports to each other with relative Markdown links. The result dialog hides report links during blind comparisons.

## Further checks

Run `node scripts/sound-check.mjs` from the repository root to test **Splinter** and **Footfall Library** across all four models. It uses a muted browser and measures the Web Audio signal before Play, during playback and after Stop. No microphone, server, model quota or audible playback is required. This checks transport behavior only. Listen separately to judge the material and timing.

With a local site running, use `node scripts/studio.mjs http://localhost:5173/` to test theme persistence, motion, keyboard and touch swaps, previews, fullscreen and mobile layouts. `node scripts/touch.mjs http://localhost:5173/` checks key delivery, concurrent contacts and landscape sizing. The tests use Chromium emulation. Test a real touch device for browser-specific gesture behavior.

Run `node scripts/network.mjs http://localhost:5173/` to simulate an interrupted connection while loading the catalog, engine, image and submission. It also tests recovery of ZIP downloads, the one-retry limit and manual restarts for missing or rate-limited resources.

After installing Playwright’s WebKit and Firefox builds, use `node scripts/portable.mjs http://localhost:5173/` to verify library navigation, appearance, quick previews, restart and blind comparisons in both engines. Add `webkit` or `firefox` as a second argument to run one engine.

## Release notes

When publishing a batch or a gallery change, add a dated entry to [the release notes](docs/releases/README.md). Group related checks and link the report, a comparison and any important limitations. Note retries and changes to the timing policy. Keep the results for each time limit separate.

The **Progress → Release notes** panel reads that index at build time. After refreshing the catalog and progress snapshot, preview a one-line update from the repository root. Include a link to a result someone can try or a section that explains the change.

```sh
python3 scripts/release_snapshot.py --dry-run --note 'Inspect the [coverage table](../measurement-summary.md#coverage) for first attempts and retries.'
```

Replace the sample sentence with your own. Remove `--dry-run` to save the row, then review `git diff -- docs/releases/README.md`. The command reads the latest tag from the index, adds the UTC date and fills in complete sets, verified results and held slots from the local files. It checks the candidate before replacing the index. Running the same command twice on the same day with unchanged counts leaves a single row. The command only edits the local index.

Keep the newest changes first. Use paths relative to the index for Markdown reports and full Renderfolio URLs for comparisons. The gallery opens those comparisons locally when running a preview. `npm run check` checks dates, current counts, links to playable iterations and report headings. To check just the release notes, run `node --test scripts/test-release-notes.mjs`. After building, use `node scripts/check-image-inspector.mjs` to check the layout.

Run `python3 scripts/release_snapshot.py --since v0.2.0` from the repository root to compare the local catalog with the last release. Replace the tag as new releases ship. To check older release numbers, specify a commit or tag before `--since`. This reads Git history and local files without calling any models.

At a release, move the highlights into a versioned Markdown file, link the snapshot in the index and README, and use that same text for GitHub Releases. Keep earlier release files intact. The gallery links remain live, so use tag or commit links for frozen measurements.
