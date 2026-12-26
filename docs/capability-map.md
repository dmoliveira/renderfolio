# Renderfolio capability map

*Working document · [Prompt library](https://dmoliveira.github.io/renderfolio/?tab=Prompts) · [Implementation coverage](https://dmoliveira.github.io/renderfolio/?tab=Progress)*

**What can a model produce, how well does it work, and how reliably can it revise the result?** Renderfolio can answer those questions with a gallery of artifacts and a capability profile for each model.

The original 15 prompts gave us three 3D scenes, seven games and five animated landmark illustrations. They show how models combine skills. The expanded suite adds 878 prompts, including 770 mapped to the eleven areas below. Use this document to refine how each skill is evaluated.

## 1. How to organize the gallery

Keep the existing class and subclass for browsing. Add a **capability** view that brings together evidence from different kinds of work.

| View | Question it answers | How it works |
| --- | --- | --- |
| Gallery | What do I want to see or play? | Browse by artifact, such as a world, illustration, application or game. |
| Capabilities | Which model is better at a particular skill? | Pick one primary area and compare results from the same conditions. |
| Model profile | Where does this model excel or struggle? | Show results by area, evidence, coverage and changes across versions. |
| Run details | How did it get there? | Show model version, tools, input types, reasoning setting, time, tokens, cost and revision history. |

For each future prompt, choose **one primary area** and any relevant secondary skills. A game can demonstrate physics and sprite handling. Its game score belongs to gameplay. Physics and sprite scores need their own evidence.

## 2. Capability areas

The first four areas cover visual creation. The next four cover behavior and communication. The final three cover reasoning, engineering and sound. The [idea index](challenge-ideas.md) maps each area to its prompts.

| Area | Subareas | What we want to learn |
| --- | --- | --- |
| **01 · Visual art and motion** | Illustration, graphic design, typography, animation, visual storytelling | Can the model compose a striking image with a clear focal point, consistent style and purposeful motion? |
| **02 · 3D objects and materials** | Geometry, anatomy and proportions, mechanical assemblies, textures, lighting, cameras | Can it build a convincing object that holds up from several angles, with coherent parts and believable surfaces? |
| **03 · 3D worlds** | Terrain, architecture, interiors, vegetation, atmosphere, navigation, scale | Can it create a coherent place that rewards exploration? Check what happens beyond the opening camera view. |
| **04 · Image editing and asset handling** | Selective edits, restoration, compositing, masking, sprite extraction, animation alignment | Can it change the intended region, preserve the rest and reuse supplied artwork cleanly? Separate fidelity from creative interpretation. |
| **05 · Physical simulation** | Rigid bodies, collisions, constraints, gravity, fluids, cloth, particles, numerical stability | Does the system behave predictably under changing inputs? Check the underlying motion against measurable physical expectations. |
| **06 · Visual applications** | Interface design, forms, editors, dashboards, responsive layout, accessibility, state and recovery | Can someone complete a useful workflow with clear feedback, keyboard access and understandable errors? |
| **07 · Games and interactive systems** | Controls, game feel, rules, level design, difficulty, AI behavior, progression, replay | Is it enjoyable and responsive? Do the mechanics work together, and can the player reach an ending and restart? |
| **08 · Diagrams and data visualization** | Logical diagrams, spatial relationships, explanatory animations, charts, maps, interactive models | Can the model turn structured information into a readable 2D or 3D explanation while preserving relationships, values and units? |
| **09 · Reasoning and problem solving** | Deduction, mathematics, planning, spatial reasoning, image understanding, evidence and uncertainty | Can the model derive a correct answer from text, an image or both? Can it identify missing information and explain its conclusion? |
| **10 · Software engineering** | Algorithms, debugging, refactoring, APIs, testing, performance, maintainability | Can it write or repair code that works on unseen inputs, preserves existing behavior and stays understandable? Include code-only work. |
| **11 · Audio and music** | Sound design, synthesis, composition, mixing, spatial audio, audio analysis, audiovisual timing | Can it create an intentional listening experience, understand sound and synchronize audio with events? |

### Boundaries worth keeping

- **Objects and worlds** measure different spatial skills. An object needs accurate construction. A world needs continuity, landmarks, scale and a sense of place.
- **Simulation and animation** can look alike. A simulation should respond correctly when conditions change. An animation can succeed through timing, expression and visual continuity.
- **Applications and games** both need interaction. Judge an application by whether people can accomplish a goal. Judge a game by whether the rules, controls and decisions make play rewarding.
- **Diagrams and reasoning** overlap when a model explains a solution visually. Judge the reasoning against the answer and the diagram against the information it should convey.
- **Image understanding and image editing** are distinct. A model might recognize what needs changing but struggle to preserve the original pixels when it edits them.

## 3. Audio deserves its own area

Sound has several independent skills. A model can produce a pleasant musical phrase and still struggle with timing or mixing.

| Subarea | What to listen or measure for |
| --- | --- |
| Sound effects and synthesis | Distinct attacks, believable decay, recognizable material, variation and clean playback. |
| Original music | Rhythm, melody, harmonic development, structure, instrumentation and emotional continuity. |
| Ambience and spatial audio | Depth, direction, distance, movement and natural loops. |
| Mixing and editing | Balance, clarity, transitions, clipping, unwanted noise and preservation of the source. |
| Audio understanding | Recognition of events, timing, pitch, rhythm and changes in a supplied recording. |
| Interactive audio | Event latency, synchronization, transitions between states and response to user actions. |

For the web gallery, compare generated Web Audio or instrument code under common playback conditions. Keep dedicated audio generators in a separate group. Use original or supplied material. Start muted, let listeners choose a track, and match playback loudness for blind comparisons. Keep original levels available for evaluating the mix.

## 4. Mixed work

Mixed tasks show whether the model can connect capabilities. Use combinations as filters and report the component skills separately.

| Combination | What the combination reveals |
| --- | --- |
| 3D worlds + physics | Whether the environment responds coherently to actions and changes. |
| Image editing + applications | Whether the model can turn supplied assets into a usable visual tool. |
| Sprites + games + audio | Whether character movement, contact, effects and sound feel synchronized. |
| Reasoning + diagrams | Whether a correct solution becomes an accurate visual explanation. |
| Coding + applications | Whether a polished interface has dependable behavior and maintainable internals. |
| Music + motion | Whether visual timing follows musical structure and changes. |

## 5. Original coverage

| Existing collection | Strongest evidence | What remains open |
| --- | --- | --- |
| Mechanical Watch · 001 | Object construction, materials, lighting and camera | Mechanical correctness and visibility from multiple viewpoints. |
| Tropical Island · 002 | World design, atmosphere and procedural scenery | Navigation, spatial continuity and environmental interaction. |
| Marble Machine · 003 | Physical mechanisms and motion | Quantitative accuracy and stability over repeated cycles. |
| Games · 004–009 | Interaction, rule design and game feel | Independent measures of usability, reasoning and simulation accuracy. |
| Famous places · 010–014 | Animated illustration and composition | Other styles, visual communication and editing supplied images. |
| Vesper · 015 | Sprite extraction and integration into gameplay | Independent assessment of asset fidelity and animation alignment. |

**First coverage priorities** are visual applications, image editing, diagrams, standalone reasoning, software engineering and audio. Expand the 3D collection in parallel with a stronger distinction between object quality, world design and physical accuracy.

## 6. How to compare fairly

- **Match the work.** Use the same prompt, assets, available tools, feedback, revision opportunities and evaluation conditions. Record actual model settings and limits. Compare coding agents, chat completions and specialized media tools within their own groups.
- **Measure the right thing.** Use blind visual or listening preferences for aesthetics, scripted interactions for behavior, reference answers for logic, hidden tests for code and physical measurements for simulations.
- **Compare draft and revision.** Preserve both. Record which problems were fixed, which appeared during revision and what the additional attempt cost.
- **Report reliability separately.** Show attempted, completed, validated and published counts. Keep model failures distinct from interrupted requests and unsupported inputs. A browser pass establishes basic rendering. Visual quality needs its own assessment.
- **Show efficiency beside quality.** Compare time, input, output, reasoning and cost for matched runs. Flag additional turns when a shorter run reaches equal or better quality. Keep unavailable figures unknown.
- **Keep a stable reference set.** Reuse frozen prompts and assets across model generations. Add fresh work alongside it to test generalization. Display sample sizes and avoid ranking an area from one example.

## 7. Decisions for the next edit

- [x] Establish 11 areas with browsable subareas.
- [x] Keep image editing and sprite handling under one area with separate topics.
- [ ] Decide which capabilities need a standalone track and which also belong in mixed work.
- [x] Define a common four-model track with fixed vision and audio inputs.
- [ ] Agree on evidence and scoring within each area for future evaluations.

**Suggested starting point** — keep the 11 areas, use subareas for specialized skills, and show a profile with coverage and confidence for each model. A single overall rank would hide the differences that make the comparisons interesting.
