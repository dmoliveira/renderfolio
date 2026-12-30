<p align="center"><a href="https://dmoliveira.github.io/renderfolio/"><img src="hero.png" alt="Renderfolio — One prompt. Many models. Every iteration."></a></p>

<p align="center">
<a href="https://dmoliveira.github.io/renderfolio/"><img alt="Open Matrix" src="https://img.shields.io/badge/▶_Open_Matrix-bdfb76?style=for-the-badge&labelColor=101114"></a>
<a href="https://github.com/dmoliveira/renderfolio/actions/workflows/pages.yml"><img alt="Pages" src="https://github.com/dmoliveira/renderfolio/actions/workflows/pages.yml/badge.svg"></a>
<img alt="Three.js r188" src="https://img.shields.io/badge/Three.js-r188-17181c?logo=threedotjs">
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white">
</p>

# Renderfolio

What does a model do when you ask for a working escapement in one sentence? Compare the geometry, watch the gears move, then open the run to see how much time and how many tokens it took.

**[📚 893 prompts](https://dmoliveira.github.io/renderfolio/?tab=Prompts) · [🧭 Progress](https://dmoliveira.github.io/renderfolio/?tab=Progress) · [🎛 Compare](https://dmoliveira.github.io/renderfolio/) · [🎮 Games](https://dmoliveira.github.io/renderfolio/?prompt=015&family=gpt&browse=games) · [🖼 Explore](https://dmoliveira.github.io/renderfolio/?tab=Explore) · [📊 Statistics](https://dmoliveira.github.io/renderfolio/?tab=Statistics) · [⏳ History](https://dmoliveira.github.io/renderfolio/?tab=History)**

[📦 Latest release · v0.3.0](https://github.com/dmoliveira/renderfolio/releases/tag/v0.3.0) · [What’s new](https://dmoliveira.github.io/renderfolio/?tab=Progress&updates=1) · [Release notes and history](docs/releases/README.md) · [First release](docs/releases/v0.1.0.md)

## 🗺 Explore the benchmark

The four-model track pairs **Luna, Terra, Sol and Astra** with 893 prompts at **xhigh**. Follow the [3,572-cell progress table](https://dmoliveira.github.io/renderfolio/?tab=Progress) for the latest published snapshot. Select [complete four-way comparisons](https://dmoliveira.github.io/renderfolio/?tab=Prompts&status=complete) to skip prompts still in progress.

| Collection | Prompts | Examples |
| --- | ---: | --- |
| [Originals](https://dmoliveira.github.io/renderfolio/?tab=Prompts&collection=Original) | 15 | A watch, an island, a marble machine, seven games and five landmarks |
| [Grand Challenges](https://dmoliveira.github.io/renderfolio/?prompt=016) | 12 | A miniature planet, a growing city and a clockmaker's workshop |
| [Creative challenges](https://dmoliveira.github.io/renderfolio/?tab=Prompts&class=Creative%20challenges) | 96 | Adaptive creatures, reverse engineering and broken animations |
| [Capability map](docs/capability-map.md) | 770 | Eleven areas from visual art and physical simulation to software engineering and sound |

Press **/** to jump to a prompt by name, number, idea ID or keyword. Use the library to switch areas and topics. Open **View prompt → Download kit** to get the exact combined prompt, input files, a SHA-256 manifest, Three.js, its license and a portable viewer. Use **Download run** in the result viewer to include a verified submission, its measurements and offline playback. [Reproduction guide](docs/reproducing.md) · [Prompt and file directory](prompts/README.md) · [Images](https://dmoliveira.github.io/renderfolio/?tab=Prompts&inputs=image) · [Audio files](https://dmoliveira.github.io/renderfolio/?tab=Prompts&inputs=audio) · [All 770 idea IDs](docs/challenge-ideas.md).

### Compare results

- Select two or more cards in [Models](https://dmoliveira.github.io/renderfolio/?tab=Models), then choose a shared prompt and a grid. The selection follows you across prompts with a playable result for each model. Try [Luna and Astra on Mount Fuji](https://dmoliveira.github.io/renderfolio/?tab=Compare&prompt=011&versus=gpt-6-luna,gpt-6.3-astra&grid=2%C3%971).
- [Matched four-way statistics](https://dmoliveira.github.io/renderfolio/?tab=Statistics&matched=1) compare the same questions and first-attempt conditions across all four GPT models. Use **Export CSV** for every filtered run. The medians describe delivery time, output tokens and estimated API cost among successful runs with complete usage.
- Open [**All attempts and retry costs**](https://dmoliveira.github.io/renderfolio/?tab=Progress&attempts=1) to include failed and superseded attempts. A verified submission passed a browser smoke test. Check the actual output to assess quality and correctness.

### Reading the clock

New Codex CLI runs show three offsets from the start of the recorder in run details and CSV exports. **CLI accepted turn** measures how long it took to start the CLI and receive its acknowledgement. **First output report** and **Last output report** mark usage updates with a positive cumulative output count. The first report can arrive well after the first token. A quiet interval at the end can include work that never appeared in a report.

These offsets use the same clock as the run limit. The countdown starts before CLI startup. Blank fields mean no measurement was available. If the file timestamp falls outside the measured run, the final save time stays blank. Check the timing note before comparing durations.

### A few starting points

| Comparison | What to inspect |
| --- | --- |
| [Gear train from a reference](https://dmoliveira.github.io/renderfolio/?prompt=059&family=gpt&viewport=960) | Compare the tooth counts, axle placement and motion to the supplied picture. |
| [Sketch to Reality](https://dmoliveira.github.io/renderfolio/?prompt=061&family=gpt&viewport=960) | Return each 3D lantern to the camera angle in the original sketch. |
| [Vector Workshop](https://dmoliveira.github.io/renderfolio/?prompt=086&iteration=Run%202&grid=2%C3%972&viewport=960) | Subtract overlapping rectangles, undo, join them and drag one corner. |
| [Visual Physics Editor](https://dmoliveira.github.io/renderfolio/?prompt=119&iteration=Run%202&grid=2%C3%972&viewport=960) | Connect two boxes, run, pause and add a third. Does Reset bring back just the original two? |
| [Fruit Calendar](https://dmoliveira.github.io/renderfolio/?prompt=263&iteration=Run%202&grid=2%C3%972&viewport=960) | Pick one tree and watch its row change from bloom to harvest. Compare the [paired screenshots and run times](docs/fruit-calendar-10m-2026-12-29.md). |
| [Plaid to Linen](https://dmoliveira.github.io/renderfolio/?prompt=304&family=gpt&viewport=960) | Zoom in on buttons, sleeves and fabric shading after the plaid is removed. |
| [Break Point](https://dmoliveira.github.io/renderfolio/?prompt=374&family=gpt&viewport=960) | Step through the first collision and inspect momentum transfer. |
| [Updraft Valley](https://dmoliveira.github.io/renderfolio/?prompt=545&family=gpt&viewport=960) | Enter a thermal, stall the glider, recover and attempt a landing. |
| [Five Chairs](https://dmoliveira.github.io/renderfolio/?prompt=744&family=gpt&viewport=960) | Check the seating order and the argument for uniqueness. |
| [Splinter](https://dmoliveira.github.io/renderfolio/?prompt=844&family=gpt&viewport=960) | Listen to the impact, fracture and settling sounds separately. |

The [model report](docs/measurement-summary.md) includes work across all attempts and matched first deliveries. The [drawing tool comparison](docs/drawing-tools-10m-2026-12-29.md) pairs five-minute and ten-minute results with reproducible interaction checks, token counts and estimated costs.

For sprite animation, [compare the fox frames](https://dmoliveira.github.io/renderfolio/?prompt=334&iteration=Run%201&grid=2%C3%972&viewport=960). Open **View prompt → Inspect image**, select **Walk** and enable **Markers**. The sheet says eight. [See which seven poses are visible](docs/benchmark-334-2026-12-29.md) and [how the earlier repairs used them](docs/forest-sources-2026-12-29.md).

For image editing, [slide from rain to sunset](https://dmoliveira.github.io/renderfolio/?prompt=330&iteration=Run%201&grid=2%C3%972&viewport=960) and follow a single drop across the change. See the [composites and panorama](docs/benchmark-batch-325-327-2026-12-29.md), [light, poster and rain comparisons](docs/benchmark-batch-328-330-2026-12-29.md), or [repeat the pixel measurements locally](docs/reproducing.md#replay-the-image-edits).

In [Bicycle Matte](https://dmoliveira.github.io/renderfolio/?prompt=332&iteration=Run%201&grid=2%C3%972&viewport=960), switch each view to **Alpha** and compare the gaps between the spokes. The [image study](docs/benchmark-batch-331-333-2026-12-29.md) also follows the treehouse lantern in motion and checks where a rug meets the feet of a sofa.

## 🔍 Same prompt, four watches

| **[Luna](https://dmoliveira.github.io/renderfolio/?detail=001/luna/01)** | **[Terra](https://dmoliveira.github.io/renderfolio/?detail=001/terra/01)** |
| --- | --- |
| [![Luna mechanical watch](public/runs/001/luna/01/preview.jpg)](https://dmoliveira.github.io/renderfolio/?detail=001/luna/01) | [![Terra mechanical watch](public/runs/001/terra/01/preview.jpg)](https://dmoliveira.github.io/renderfolio/?detail=001/terra/01) |
| **[Sol](https://dmoliveira.github.io/renderfolio/?detail=001/sol/01)** | **[Astra](https://dmoliveira.github.io/renderfolio/?detail=001/astra/01)** |
| [![Sol mechanical watch](public/runs/001/sol/01/preview.jpg)](https://dmoliveira.github.io/renderfolio/?detail=001/sol/01) | [![Astra mechanical watch](public/runs/001/astra/01/preview.jpg)](https://dmoliveira.github.io/renderfolio/?detail=001/astra/01) |

[Open this 2×2 comparison ↗](https://dmoliveira.github.io/renderfolio/?grid=2%C3%972&pick=001/luna/01,001/terra/01,001/sol/01,001/astra/01) · [Full watch gallery ↗](https://dmoliveira.github.io/renderfolio/?prompt=001&grid=3%C3%973)

## 🧪 First collection

| Challenge | What to look for |
| --- | --- |
| [⌚ Mechanical Watch](https://dmoliveira.github.io/renderfolio/?prompt=001) · [prompt](prompts/001.md) | Do the teeth mesh? Does the balance wheel drive an escapement? |
| [🏝 Tropical Island](https://dmoliveira.github.io/renderfolio/?prompt=002) · [prompt](prompts/002.md) | Where do the waves meet the beach? How does the light change? |
| [🔵 Marble Machine](https://dmoliveira.github.io/renderfolio/?prompt=003) · [prompt](prompts/003.md) | Can you follow one marble through a full cycle without a jump? |

## 🧭 Using the gallery

- Choose **Appearance** in the header for [Night, Day, Tide or Bloom](docs/gallery-art.md). Follow the device theme, hide the illustrations or reduce motion. These preferences apply to the gallery and stay on your device.
- In the left library, use the chevrons to open or fold sections and topics without interrupting a running comparison. The double chevron beside **Library** folds or opens every section. Your choices stay in this browser.
- In **Prompts**, switch between [cards](https://dmoliveira.github.io/renderfolio/?tab=Prompts) and a [compact list](https://dmoliveira.github.io/renderfolio/?tab=Prompts&view=list). Choose **With results** to skip empty tasks or **All four verified** to find complete GPT sets. On phones, open the sliders for more filters.
- Bookmark a prompt with **B** or its bookmark icon. Find it again under **Saved** in Prompts or quick search. Bookmarks stay in this browser. Switching tabs in the gallery keeps your comparison and prompt list.
- Select the counter between the prompt arrows to browse a group, available results, games with results, complete sets or saved prompts. **Random complete set** opens a finished comparison. Use **[** and **]** to step through the list.
- Use the eye on a thumbnail to preview a full-sized still. Swipe or use the arrows to move between results. In Compare, **Split view** overlays two static previews of the same prompt. Choose a pair, swap sides and drag the divider, or focus it and use the arrow keys. Blind mode keeps both labels anonymous.
- In **Compare**, open the grid icon to choose one of nine layouts, from a single result to 3×3, including 4×1 and 4×2. Phones stack cards for reading. Fullscreen keeps the selected grid. Use the menu on a small screen to jump directly to any section.
- Drag the dotted handle next to a name onto another card to swap them. You can also tap two handles, or focus one and press an arrow key. Use the undo icon to restore the starting order. **Share** copies the URL with the arrangement.
- Choose **Blind** to shuffle results and hide model names. **Reveal** restores labels without moving the cards. Pick a sort order to return to the normal sequence.

Cards show static previews until you press play. **Play all** starts the visible frames together. Independent scripts can load at different speeds. Stop releases the frames. Select the model name to inspect statistics. Use the buttons below each image to play, stop, preview, restart or open that experiment in fullscreen. In fullscreen, swipe the bottom toolbar to change results without dragging the scene. A desktop GPU helps with larger grids.

## 🎨 Famous places

[Browse the five animated illustrations](https://dmoliveira.github.io/renderfolio/?prompt=010&subclass=Famous%20places) by Luna, Terra, Sol and Astra. Each model had five minutes per place, using the same [art instructions](prompts/art.md).

| Place | Style | Look for |
| --- | --- | --- |
| [Venice](https://dmoliveira.github.io/renderfolio/?prompt=010) | Watercolor and ink | Ripples in the gondola’s wake |
| [Mount Fuji](https://dmoliveira.github.io/renderfolio/?prompt=011) | Ukiyo-e | Mist drifting across the foothills |
| [Machu Picchu](https://dmoliveira.github.io/renderfolio/?prompt=012) | Paper cutout | Shadows moving across the terraces |
| [Times Square](https://dmoliveira.github.io/renderfolio/?prompt=013) | Neon screen print | Taxi lights reflected in wet pavement |
| [Petra](https://dmoliveira.github.io/renderfolio/?prompt=014) | Art Deco | Sunlight revealing the Treasury |

Choose a class and subclass to narrow the prompt list. Use **[** and **]** to move between prompts while keeping the grid and available model filters. Arrow keys move between results for the current prompt. [View the prompt index](prompts/index.json).

## 🦊 Vesper and the Hollow Bell

[Compare the four games](https://dmoliveira.github.io/renderfolio/?prompt=015&subclass=2D%20sprites) under Games → 2D sprites. Vesper must recover the forest bell’s last note from a crystal and return it to the rune tree.

Luna, Terra, Sol and Astra each received the [same story and gameplay brief](prompts/015.md), [ten-minute delivery rules](prompts/sprites.md) and [original DM Studio Forest Adventurer Asset Pack](public/assets/015/forest.png). The models chose how to extract the artwork and animate it. The archive stores one copy of the sheet with its SHA-256 digest in the [prompt index](prompts/index.json).

| Move | Jump | Attack | Interact | Restart |
| --- | --- | --- | --- | --- |
| A/D or arrows | Space | J | E | R |

Click a game to play. Hold Shift for viewer shortcuts. The sheet contains suggested sound filenames and no audio files.

For games and keyboard-driven demos, open a result and choose **Touch controls**. The hand icon opens the same controls in fullscreen. Touch controls pause controller input. Close them or choose **Use controller** in the guide to switch back. Switch between arrows and WASD, then use the settings icon to change the four action keys. Vesper starts with the bindings above, plus Enter. The optional pad sends keyboard events into the sandbox. Games that require trusted hardware input, pointer lock or a different control scheme may need a keyboard or mouse.

## 🕹️ Play with an 8BitDo controller

[Open the games collection](https://dmoliveira.github.io/renderfolio/?prompt=015&family=gpt&browse=games), connect a controller by USB or Bluetooth and press a button to wake it. Look for the green dot on **Controller**. Select a game card or open the guide to see the moves for that exact result. In a live grid, only the highlighted game receives controller input. Click another game or switch cards from the pad.

| Control | What it does |
| --- | --- |
| **Select** + bottom face button | Open the highlighted game from the idle grid. |
| Bottom face button | Use the primary action in play, such as jumping in Vesper. |
| D-pad or left stick | Moves, steers or aims. In [Twin Motors](https://dmoliveira.github.io/renderfolio/?prompt=553&family=gpt&browse=games), push each stick up or down to drive its wheel. |
| Right stick or hold **L** and steer | Moves the pointer. Use **L** on a pad without sticks or when both sticks drive wheels. |
| **R** or **RT** | Click, or hold and steer to drag. Hold **LT** for precision. Try drawing a field in [Gravity Painter](https://dmoliveira.github.io/renderfolio/?prompt=066&family=gpt&browse=games). |
| **Start** | Opens or closes the guide. Test inputs here without sending moves to the game. |
| Hold **Select** and press **← / →** | Switch cards in the grid or results in the viewer. |
| Hold **Select** and press **L / R** | Browse previous or next games with results from the idle comparison grid. |
| Hold **Select** and press **↓** | Toggle fullscreen for the selected game. |
| Hold **Select** and press **↑** or **Start** | **↑** restarts the game. **Start** stops the active card or closes the viewer, including fullscreen. |

The viewer recognizes the raw 8BitDo Pro 2 USB layout, including its eight-way D-pad. The default labels put **B** below and **A** on the right. Choose **A below** for Xbox-style labels. In **Customize controls**, set the stick dead zone, change movement or rebind the four face buttons for this result. If the live diagram lights up the wrong control, use **Match buttons**. Release between steps and skip any controls your pad lacks. Device calibration and game preferences stay in your browser. Uncheck **Enable** to turn controller input off.

Support depends on your browser exposing the device through the Gamepad API. Some games require a real click to start sound or activate a browser feature. Earlier incomplete game attempts are preserved in the private audit, and successful retries identify their attempt number. The viewer adds controls after generation and keeps verified submissions, previews, measurements and downloads intact.

## 🎮 Five-minute games

Each model had 300 seconds to build each game. [The six game prompts](prompts/) share [the game rules](prompts/game.md). Click inside a scene to play. Hold **Shift** for viewer shortcuts during play. Use **Shift + ← / →** to switch results, **Shift + F** for fullscreen and **Shift + X** to close.

| Challenge | Try it |
| --- | --- |
| [Neon Stack](https://dmoliveira.github.io/renderfolio/?prompt=004) | Press Space to drop a platform. Check how the game cuts away overhangs and handles a miss. |
| [Echo Chamber](https://dmoliveira.github.io/renderfolio/?prompt=005) | Move onto a pressure plate and wait for the five-second loop. Watch whether the ghost holds the door open. |
| [Polarity Rush](https://dmoliveira.github.io/renderfolio/?prompt=006) | Switch polarity with Space to move between floor and ceiling. Watch the score and try a restart after a collision. |
| [Mirror Heist](https://dmoliveira.github.io/renderfolio/?prompt=007) | Turn a mirror 45° and follow both branches of the beam to the sensors. |
| [Tether Trouble](https://dmoliveira.github.io/renderfolio/?prompt=008) | Steer with WASD around a rock, then reverse and watch the tether unwind. |
| [Moonshot](https://dmoliveira.github.io/renderfolio/?prompt=009) | Drag to aim, then release. Compare the predicted arc with the ball’s flight. |

The game previews show the first second of play. A time-limit label means the runner stopped the CLI and preserved the last saved file. An asterisk indicates usage from the latest available Codex token report. These counts and their cost estimates can omit the final in-progress request.

## ⌨️ Comparison shortcuts

Open **Library** to find a prompt, then **Compare** to inspect its results. Use **Queue** to move through nearby prompts in the current browsing group or **All areas** for the complete directory. On phones, open **Library** above the prompt to reach the queue. The **More** menu opens Models, Explore, Statistics, History and Progress.

Switch between **Renders** and **Measurements** to inspect the same selection visually or by generation time, tokens and cost. **Save view** keeps the prompt, model filters, grid, card order and display mode on this device. Restore or remove the comparison under **Saved views** in the queue.

The default **Model capacity** order groups vendors, starting with OpenAI (Luna, Terra, Sol, Astra), then Google (Hydrogen, Helium) and xAI. Use **Sort by** for cost, tokens, generation time, date or playable results first. The viewer follows the selected order.

[Open the four GPT watches in 2×2](https://dmoliveira.github.io/renderfolio/?family=gpt&grid=2%C3%972). Switch prompt tabs to keep this filter and layout. Use **Share** to copy the current comparison.

| Key | Action |
| --- | --- |
| **/** or **⌘/Ctrl + K** | Find a prompt anywhere in the library |
| **B** | Save or remove the current prompt on this device |
| **[** or **]** | Go to the previous or next prompt in the selected list |
| **S** | Open or close split view for the current prompt |
| **Q** or **Space** | Quick preview of the focused or first card |
| **P** | Play or stop the visible cards, or launch a preview |
| **G** | Toggle GPT models while keeping your layout |
| **Shift + G** | Show GPT models in 2×2 and clear run filters |
| **L** | Cycle through layouts |
| **V** | Switch between responsive cards and a fixed 960 × 540 rendering area |
| **R** | Restart the open viewer or all playing cards from the grid |
| **Shift + R** | Restart the focused game or interactive card |
| **1–9** | Open a card by its number on the current page |
| **F** | Toggle fullscreen for the current result. From the grid, use the focused card or first playable result |
| **Shift + F** | Toggle fullscreen for the whole grid |
| **← / →** | Step through playable results in the current selection, wrapping across pages |
| **X** | Close the result and return directly to the grid, including from fullscreen |
| **Esc** | Leave fullscreen, then close the viewer |
| **?** | Show shortcuts |

When an editor slider has focus, **← / →** adjust the slider. Click outside the control to step between results again. Try the [train comparison](https://dmoliveira.github.io/renderfolio/?prompt=323&iteration=Run%201&grid=2%C3%972&viewport=960).

The viewer keeps a live card running across fullscreen changes on browsers with state-preserving DOM moves. Other browsers can reload the experiment when switching between the grid and the viewer. Opening one result stops other running cards.

The result viewer also has previous and next buttons. The arrows skip missing files and script errors. Older incomplete records remain available in History and Statistics.

## 📊 First benchmark · 25 December 2026

The parallel batch produced 18 files from 21 attempts. Fifteen scenes opened without an uncaught page error. Three files had JavaScript errors. Antigravity reached its weekly quota during the batch, interrupting all six Gemini runs. Three of those attempts saved files. Results include interrupted usage and exclude setup retries.

| Model | Playable | Combined agent time | Reported tokens | Est. API USD |
| --- | ---: | ---: | ---: | ---: |
| `gemini-4-hydrogen-xhigh` | 1/3 | 15m 50s | 463,975 | $1.947 |
| `gemini-helium-xhigh` | 0/3 | 15m 44s | 437,875 | $2.058 |
| `gpt-6-luna` | 3/3 | 21m 45s | 1,206,211 | $0.057 |
| `gpt-6.1-terra` | 3/3 | 8m 03s | 576,955 | $0.221 |
| `gpt-6.2-sol` | 3/3 | 52m 37s | 11,782,886 | $3.055 |
| `gpt-6.3-astra` | 3/3 | 53m 25s | 7,243,697 | $9.827 |
| `grok-4.7` | 2/3 | 11m 10s | 3,149,633 | $2.727 |

The batch took about 25 minutes of wall time, with an estimated **$19.89** in API-equivalent usage. [See the per-run statistics](https://dmoliveira.github.io/renderfolio/?tab=Statistics) and [cost methodology](#-cost-estimates).

## Model comparisons through the chat API

The [model statistics](https://dmoliveira.github.io/renderfolio/?tab=Statistics) group results by model. A model family can have multiple weight variants. The archived model ID identifies the variant that produced each result. Infrastructure addresses and routing details stay private.

Chat models receive the same prompt and assets. Each model gets one draft and one follow-up at requested **xhigh**. A working draft gets a review. An incomplete draft gets a repair. A rejected HTTP request can be retried once. The viewer displays the last version that passed browser checks. Time and tokens include both stages even when the draft is retained. Missing usage stays unknown.

The output allowance per stage is up to 65,536 tokens for 3D and sprites and 49,152 for games and art, including reasoning. The runner reserves space for input and respects the reported context limit. The reasoning budget is up to 24,576 tokens for the draft and 8,192 for the follow-up. Each stage gets time based on observed throughput. Check the run details for the actual limits and displayed version.

Use **All variants** to compare matched runs. The watch and island trials use the same task, assets, output cap and two stages. **Lower reasoning** changes the draft reasoning budget to 8,192 tokens. **Browser feedback** reuses the standard draft and gives the reviewer brightness, motion and contrast measurements across nine regions of the rendered scene. **Screenshot feedback** adds the actual frames for models with confirmed image support. Each variant includes its draft in the reported totals. Only revisions that pass browser checks appear as separate variants.

Compare chat runs with the same protocol for a matched test. Earlier single-response runs and coding agents used different opportunities for revision. **Direct** means the request disabled reasoning. Costs require a published billable rate.

## Methodology

- Each run receives its challenge followed by the shared instructions for [scenes](prompts/common.md), [games](prompts/game.md), [art](prompts/art.md) [sprite games](prompts/sprites.md), [Grand Challenges](prompts/grand.md) or [the expanded suite](prompts/benchmark.md) and the same locally bundled Three.js r188 with OrbitControls. Each starts in a fresh working directory. No manual repairs are applied to generated HTML.
- The first collection requests **xhigh** from Codex (Luna, Terra, Sol, Astra), Grok Build (Grok 4.7) and Antigravity (Gemini Helium and Hydrogen). See [the runner](scripts/record.py) for exact IDs. Reasoning labels, system prompts, permissions, token accounting and tools differ among providers. These are model-and-agent results.
- Elapsed time is wall time from CLI launch to exit, including tool use, checks and service delays. The final save time records the last HTML modification relative to launch when available. Runs can overlap, so summed elapsed time measures combined agent time. An unsuccessful setup attempt without a file is excluded from the completed run's duration and tokens.
- Token counts come from the CLI. Total uses the reported total when available, otherwise input plus output. Cached and reasoning counts are shown separately and may already be included. A dash means unavailable, including when a subscription exposes no per-run price. No fictional zero-dollar runs.
- The capture harness checks a 960×540 Chromium frame. A capture-only probe samples WebGL draws during a short startup window, excluding the first two intervals. FPS is based on animation frames with draw calls. Minimum FPS reflects the slowest interval. Triangles and draw calls include additional render passes. Browser load, software rendering and parallel work can affect these samples. Canvas visibility and uncaught page errors are diagnostic signals. They do not establish visual quality or physical accuracy.
- Each run has a prompt hash, source hash, UTC start time, versioned model ID and iteration. The exact HTML is stored as [reversible JSON](docs/reproducing.md#measurements) to prevent direct execution as a page on the site origin. The viewer supplies the local library and runs the scene in a sandboxed frame without same-origin privileges. Treat submissions as untrusted code and review before publishing.

## 💵 Cost estimates

Prices marked ≈ use [the archived rate card](public/prices-2026-12-25.json). They measure the API equivalent of reported usage. A subscription, promotional credit or enterprise contract may have a different actual cost.

| Provider | Input accounting | Rate source |
| --- | --- | --- |
| OpenAI | Subtract cache reads from reported input. Apply standard short-context rates per call. | [OpenAI API](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true) |
| Google | Antigravity reports input and total excluding cache reads. Price the separate cache count as well. | [Vertex AI global](https://cloud.google.com/vertex-ai/generative-ai/pricing) |
| xAI | Normalize streaming counts to Grok Build session totals including cache reads, then subtract those reads for regular input. | [Grok 4.7](https://docs.grok.com/developers/models/grok-4.7) |

Multiply the three counts (uncached input, cached input and output) by their respective USD rates per million and divide the sum by one million. Reasoning is already part of output. Token totals are provider-specific. Estimates exclude separate tool fees, cache storage, setup retries, long-context premiums and taxes. Interrupted attempts include only reported usage up to interruption.

### Reading failures

The original 2026 benchmark retains its historical failure records in History and Statistics. New attempts with missing output, a disallowed dependency or a failed browser check stay out of the playable gallery. The progress table shows held attempts. A saved file that passes after a timeout carries a time-limit label. An attempt number above one identifies a retry.

## 🛠 Run locally

Use Node 24+ and Python 3.10+. No model login is needed to browse.

```sh
npm ci
npm run dev
# Validate the archive and build the static site
npm run check
npm run build
npm run preview
```

To test the preview, install Chromium with `npx playwright install chromium` and run `node scripts/smoke.mjs` while the preview server is running. Test bookmarks, split view, navigation and mobile controls with `node scripts/gallery.mjs http://127.0.0.1:4173/`. Pass `webkit` or `firefox` after the URL to check another installed browser.

## 🌱 Add a run

See [CONTRIBUTING.md](CONTRIBUTING.md). The [catalog](public/catalog.json) powers the public site. GitHub Actions checks changes, then publishes the static build from main. CI never calls a model.

Optional Google Analytics 4 page views use the GitHub Actions repository variable `GA_MEASUREMENT_ID`. Leave it unset to disable analytics. The site respects Do Not Track. No credentials or raw generation logs belong in this repository.

Three.js is distributed under its [MIT license](public/three-LICENSE.txt).
