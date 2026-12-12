# Castle Reborn classroom guide

> **Historical document:** this guide accompanied v1.1. The current Castle 2030 TV edition retains the same 100-room classroom material and adds a two-player/WebRTC systems-design case.

## Purpose

This guide turns the remake into a teachable experiment rather than a finished game shown without context. It is suitable for upper-secondary, undergraduate or professional classes in game design, software engineering, digital heritage, human-computer interaction or product management.

## Suggested session

**Length:** 90 minutes  
**Group size:** 8–40  
**Equipment:** one Android device per 2–4 learners, projector, source package, printed observation sheet  
**Prior knowledge:** none required for the design track; basic JavaScript helps for the engineering track

## Learning objectives

By the end of the session, learners should be able to:

1. distinguish emulation, remastering, porting and clean-room reimplementation;
2. identify how hardware constraints shape interface and game mechanics;
3. explain coyote time, jump buffering and input abstraction;
4. describe a tile-based room representation and deterministic content generation;
5. evaluate autosave, fast travel and assist mode as design choices rather than neutral conveniences;
6. inspect an Android manifest for privacy and permission implications;
7. discuss the intellectual-property boundary between mechanics, assets, identity and distribution;
8. propose evidence for deciding whether a remake remains faithful.

## Before class

1. Install the APK on at least one test Android device.
2. Confirm landscape rotation and touch controls.
3. Put the four preview images on the projector.
4. Give learners the historical-mechanics page from the technical report, not the ROM.
5. Decide whether learners will inspect source code or stay on the product/design track.

## 90-minute lesson plan

| Time | Activity | Instructor role | Learner output |
|---:|---|---|---|
| 0–10 min | Historical framing | Explain MSX limits, cartridge size and 100-room premise | Two predicted modernisation priorities |
| 10–20 min | Define the transformation | Contrast emulator wrapper, port, remaster and clean-room remake | Classification with justification |
| 20–35 min | Paired play | Assign rooms 1–5; ask learners to notice invisible assistance | Observation notes on movement, feedback and failure |
| 35–45 min | Visual-era A/B test | Toggle modern/1986 palette without changing state | List of rules that did and did not change |
| 45–60 min | System inspection | Show the 10×10 map, tile legend and save schema | One architecture diagram or data flow |
| 60–72 min | Privacy and packaging | Inspect verified manifest fields and zero permissions | Permission/risk assessment |
| 72–84 min | Redesign challenge | Teams improve one room or accessibility decision | Annotated room proposal |
| 84–90 min | Reflection | Ask what “faithful” should mean | One-minute written position |

## Core demonstration script

1. Start a new journey and identify the HUD, key colours, hearts and shard count.
2. Tap and hold jump, then tap briefly to show variable height.
3. Move off a ledge and jump just after departure to demonstrate coyote time.
4. Press jump just before landing to demonstrate jump buffering.
5. Collect an azure key and open its door; note that the key is consumed.
6. Open the 100-room map and explain the serpentine numbering.
7. Pause and toggle reduced motion, high contrast and assist mode.
8. Switch to the 1986 palette and ask which changes are aesthetic versus systemic.
9. Background the app and return; show lifecycle pause behaviour.
10. Inspect the Android manifest: no permissions and no clear-text traffic.

## Discussion prompts

### Design

- If coyote time makes a historical game easier, is it less faithful or more faithful to the designer’s likely intention?
- Does fast travel damage the spatial meaning of a 100-room castle?
- Should a remake reproduce frustration when frustration was partly caused by old storage and input limits?
- Which feedback is functional and which is decorative?

### Engineering

- Why use a fixed simulation step while rendering on requestAnimationFrame?
- What failure could occur if a long background pause were passed directly into physics?
- Why keep authoritative level data separate from rendering code?
- What advantages and risks follow from a WebView shell instead of a native game engine?
- Why version and migrate a local save object?

### Ethics and rights

- Which evidence was legitimately derived from a supplied ROM?
- How is copying a mechanic different from copying a sprite or level map?
- Why is excluding the ROM from the APK important but not the whole rights analysis?
- What further permission would be needed for a public store release?

## Student exercise A: classify the work

Give teams these four options:

1. embed the ROM and run an emulator;
2. translate the original Z80 code;
3. copy the original room maps but redraw the art;
4. rebuild the premise and mechanics with new code, rooms, art and audio.

Ask each team to classify each option as emulation, port, remaster or clean-room adaptation and list one technical and one legal implication.

## Student exercise B: design room 101

Use the 30×15 tile grid and the documented symbols. Requirements:

- one spawn;
- one memory shard;
- one exit;
- at least one mechanism;
- no more coloured doors than matching keys;
- a safe route that does not depend on a blind jump;
- one accessibility note.

Teams should submit the tile map, intended solution, failure states and the automated invariant they would add.

## Student exercise C: alter feel without altering geometry

Change only these parameters:

- gravity;
- jump impulse;
- coyote window;
- jump buffer;
- horizontal speed.

Ask learners to create “precise”, “floaty” and “accessible” presets, then explain the trade-offs. They should not change a room map. This isolates control feel from content.

## Student exercise D: audit the APK

Learners inspect:

- package and version;
- minimum and target SDK;
- orientation;
- requested permissions;
- clear-text traffic setting;
- signature type;
- bundled assets.

They should decide whether the APK is appropriate for classroom sideloading and what prevents immediate Play Store publication.

## Assessment rubric

| Criterion | Excellent | Competent | Developing |
|---|---|---|---|
| Historical reasoning | Connects several constraints to design consequences | Identifies major constraints | Describes surface differences only |
| System design | Explains data, input, physics and persistence interactions | Explains two or more systems | Treats features independently |
| Evidence | Uses source, tests and manifest evidence precisely | Uses some concrete evidence | Relies mainly on opinion |
| Accessibility | Integrates access needs into mechanics and feedback | Adds a plausible setting | Treats accessibility as optional polish |
| Rights analysis | Separates code, data, assets, identity and distribution | Recognises clean-room and attribution issues | Assumes “educational” removes all concerns |
| Communication | Clear recommendation with trade-offs | Understandable proposal | Unstructured or unsupported proposal |

## Differentiation

### Non-programming learners

Focus on play observation, modernisation taxonomy, accessibility, product decisions and rights.

### Introductory programming learners

Inspect `levels.js`, add a room, run `npm test` and explain a failed invariant.

### Advanced learners

Extract the pure physics state into a replayable deterministic test, add controller remapping or implement a formal reachability solver.

## Instructor cautions

- Do not distribute the supplied ROM to learners unless rights and institutional policy permit it.
- Present the remake as an educational prototype, not an authorised commercial sequel.
- Do not imply that “clean-room” automatically resolves trademark, passing-off or broader rights questions.
- The APK is debug-signed. Keep release signing credentials outside teaching repositories.
- If using personal devices, explain sideloading and let learners opt out.

## Exit ticket

Complete this sentence in no more than 50 words:

> A faithful modern remake should preserve ________, deliberately change ________, and prove the decision by measuring ________.
