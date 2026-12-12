# Castle Reborn: technical transformation report

> **Historical document:** this report records the offline v1.1 classroom prototype. The current Castle 2030 v2.0 release adds WebRTC phone pairing, two-player co-op and an Android internet permission for signalling. See `README.md` and `docs/TV_ARCHITECTURE.md` for the current architecture.

**Project:** Castle Reborn: The Clockwork Keep  
**Purpose:** classroom experiment in modernising an MSX-era game for Android  
**Date:** 6 August 2026  
**Release:** 1.1 classroom prototype  
**Package:** `com.castlelab.reborn`

## 1. Outcome

The supplied 32 KB MSX cartridge image was transformed into a new, offline Android puzzle-platform game with a complete 100-room campaign. The Android APK uses original source code, vector-drawn graphics and synthesised audio. It does not contain or execute the supplied ROM.

The remake deliberately retains the design grammar that makes the historical game recognisable: a prince explores discrete castle rooms, gathers colour-coded keys, unlocks matching doors, manipulates blocks and mechanisms, evades enemies and hazards, consults a map and reaches a captive princess. It modernises the experience through multitouch input, forgiving platform physics, autosave, fast travel, accessibility settings and responsive presentation.

## 2. Source artefact identification

### 2.1 Local inspection

The supplied file was inspected as a binary artefact before any implementation work.

| Property | Result |
|---|---|
| Supplied name | `Castle-1.rom` |
| File type | MSX ROM cartridge image |
| Size | 32,768 bytes |
| Initialisation address | `0x4010` |
| SHA-256 | `b4678f81e6b9e03f59f1fef8cd0488e3bb524143285364ce69ec02fff1cce828` |
| MD5 | `5ae339850b9ee628a9326c95dcab040c` |

Readable strings embedded in the ROM included:

- `1985 ISAO YOSHIDA`
- `1986 KEISUKE IWAKURA`
- `PRESENTED BY ASCII CORPORATION`
- `DEMO GAME`
- `GAME OVER`
- `MAP`, `LOAD`, `SAVE`, `KEY` and `LIFE`

The header, credits and external catalogue records identify the artefact as the 1986 MSX release of *The Castle*. Japan’s Media Arts Database records the same copyright string. Generation MSX identifies the title, developer, year, MSX platform, puzzle genre, keyboard/joystick input and 16/32 KB start at `&H4000`.

### 2.2 Historical mechanics used as design evidence

The historical references describe a 100-room castle in which the player rescues Princess Margarita, uses matching coloured keys to open doors, pushes objects to solve room puzzles, avoids enemies and obtains a map. The original version also exposed save/load commands associated with period storage constraints.

Reference links:

- Japan Media Arts Database: <https://mediaarts-db.artmuseums.go.jp/id/M727721>
- Generation MSX catalogue: <https://generation-msx.nl/software/ascii-corporation/the-castle/752>
- Scanned original manual: <https://msxosaure.wifeo.com/documents/castex.pdf>

### 2.3 Clean-room boundary

The ROM informed provenance and broad mechanic selection only. The following were not copied into the remake:

- Z80 machine code or data tables;
- original room layouts or the original 100-room map;
- sprites, tiles, title artwork or interface graphics;
- PSG music or sound data;
- cassette save format;
- original text or dialogue.

The ROM is absent from the project source, web assets and APK. Automated smoke checks reject any runtime reference to `.rom` or `Castle-1.rom`.

## 3. Product definition

### 3.1 Design objective

The objective was not to wrap the ROM in an emulator. It was to demonstrate how the same design premise can be reconstructed for a contemporary Android classroom audience while retaining an explicit historical comparison layer.

### 3.2 Campaign scope

The campaign contains exactly 100 rooms on a serpentine 10×10 automap:

- Rooms 1–18 are hand-authored signature rooms that introduce mechanics in a controlled order.
- Rooms 19–100 are deterministic, source-defined rooms assembled from ten puzzle families.
- Every ten rooms form a district with its own lighting palette and escalating mechanic combinations.
- Every room contains one persistent memory shard.
- Room 100 replaces the normal exit with Princess Mira and the completion trigger.

The deterministic system is not random at runtime. A given release always produces the same maps, names, mechanics and coordinates, so teaching, testing and bug reports remain reproducible.

### 3.3 Ten districts

| District | Rooms | Visual identity | Mechanical emphasis |
|---|---:|---|---|
| Dawn Bastion | 1–10 | midnight blue and cool stone | movement, keys, crates, first enemies |
| Azure Archive | 11–20 | cyan and deep teal | ladders, water, multi-stage routes |
| Verdigris Works | 21–30 | green oxidised metal | machinery and pressure gates |
| Crimson Gallery | 31–40 | burgundy and rose | red keys and timing |
| Flooded Underkeep | 41–50 | aquatic blue | water crossings and aerial enemies |
| Moonlit Cloister | 51–60 | violet and silver | wisps, vertical navigation |
| Gilded Vaults | 61–70 | gold and umber | gold locks and constrained routes |
| Astral Belfry | 71–80 | indigo and purple | airborne threats and precision |
| Clockwork Crown | 81–90 | steel and amber | combined machinery |
| Heart of the Keep | 91–100 | magenta and royal violet | full-mechanic synthesis and rescue |

## 4. Modernisation decisions

| Historical constraint or convention | Modern implementation | Teaching rationale |
|---|---|---|
| Keyboard or joystick | Simultaneous touch, keyboard and gamepad layers | Separates game intent from input hardware |
| Hard-edged jumping | Coyote time, jump buffering and variable jump height | Demonstrates invisible usability improvements |
| Tape-oriented save/load | Local automatic checkpoints | Contrasts period storage with modern persistence |
| Fixed, low-colour sprites | Resolution-independent canvas drawing and lighting | Shows how style can change without changing rules |
| No standard mobile accessibility layer | Assist mode, high contrast and reduced motion | Treats accessibility as system design |
| Manual navigation memory | 10×10 map and completed-room fast travel | Reduces repetition while preserving spatial structure |
| PSG sound budget | Procedural Web Audio synthesis | Avoids external assets while teaching generative audio |

The pause menu’s “1986 palette” switch provides an immediate A/B comparison. It changes the renderer and interface geometry while leaving physics, room data and game state untouched.

## 5. Technical architecture

### 5.1 Runtime model

The project is an HTML5 Canvas game packaged in a minimal, hardware-accelerated Android WebView shell.

```text
Android launcher activity
        ↓
Local WebView (file:///android_asset/index.html)
        ↓
HTML interface + Canvas renderer
        ↓
Fixed-step game loop and deterministic level data
        ↓
localStorage save + Web Audio + optional vibration
```

No web server or network connection is used at runtime.

### 5.2 Source organisation

| File | Responsibility |
|---|---|
| `web/index.html` | menus, touch controls, overlays, guide, map and accessibility controls |
| `web/styles.css` | responsive landscape layout, touch hit areas and interface themes |
| `web/game.js` | loop, physics, collision, entities, rendering, audio, input and persistence |
| `web/game.bundle.js` | generated classic runtime for reliable execution from Android’s local `file:` origin |
| `web/levels.js` | tile vocabulary, room builder, 18 signature rooms and deterministic room families |
| `web/core.js` | pure helpers and save migration |
| `web/assets/icon.svg/png` | original adaptive launcher artwork |
| `tests/*.mjs` | structural, behavioural and offline smoke checks |
| `scripts/bundle-runtime.mjs` | bundles authored modules into the offline Android runtime |
| `scripts/prepare-android-build.mjs` | reproducible offline/fullscreen manifest correction |
| `scripts/generate-room-catalogue.mjs` | documentation generated from authoritative level data |

### 5.3 Coordinate and rendering model

- Logical viewport: 960×540.
- Backing canvas: 1920×1080 for high-density output.
- HUD: 60 logical pixels.
- World: 30 columns × 15 rows.
- Tile size: 32 logical pixels.
- Fixed simulation step: 1/120 second.
- Frame delta is clamped to avoid tunnelling after application pauses.

The renderer draws stone, platforms, water, hazards, gates, doors, keys, characters and particles with Canvas paths, gradients and simple procedural animation. No external image is needed during gameplay.

## 6. Gameplay systems

### 6.1 Player physics

The player uses acceleration rather than instantaneous velocity. Important values in version 1.1 are:

| Parameter | Value |
|---|---:|
| Horizontal speed | 205 logical pixels/second |
| Ground/air acceleration | 1,350 logical pixels/second² |
| Friction/deceleration | 1,750 logical pixels/second² |
| Gravity | 1,100 logical pixels/second² |
| Full jump impulse | −550 logical pixels/second |
| Spring impulse | −710 logical pixels/second |
| Ladder speed | 145 logical pixels/second |
| Coyote window | 105 ms |
| Jump buffer | 130 ms |

Releasing jump early adds downward acceleration and produces a shorter hop. These values were adjusted after rendered play testing showed that the level grammar required reliable four-tile ascents and spring-assisted six-tile routes.

### 6.2 Keys and doors

`B`, `R` and `G` represent azure, crimson and gold keys. Lower-case variants represent their doors. The player automatically opens an adjacent matching door, consumes one key and receives audiovisual feedback. Each room validator ensures it never contains more doors of a colour than keys of that colour.

### 6.3 Crates, plates and gates

Crates are dynamic rectangular bodies with gravity and horizontal push collision. A plate becomes active when overlapped by the player or a crate. Every `Q` gate opens while any plate is active; it remains temporarily open if closing would intersect the player. Static tests require every gate room to contain both a crate and a plate.

### 6.4 Ladders and springs

Ladder overlap allows vertical velocity and permits a jump away from the ladder. Springs are solid tiles: landing on one applies a stronger upward impulse and emits particles, sound and optional haptics.

### 6.5 Hazards and enemies

Spikes and water restart the current room. Sentinels patrol horizontally, bats trace two-axis wave patterns and wisps orbit an anchor point. Contact costs one heart unless assist mode is active. Reaching zero hearts restores three hearts with a score penalty rather than erasing the campaign.

### 6.6 Collectibles and completion

Memory shards persist separately from room completion, allowing a player to clear a room and return later for its shard. Hearts restore health to a maximum of three. Normal exit arches advance to the next room; Princess Mira is the completion trigger in room 100.

## 7. Input system

All input sources resolve into the same abstract axes and actions:

- multitouch pointer tracking supports simultaneous direction and jump;
- keyboard supports arrows, WASD, Space/Z, M, R, V and Escape;
- the browser Gamepad API supports left stick and face-button jump;
- Android lifecycle changes pause the game and clear stuck input states;
- touch elements use large hit areas, pointer capture and safe-area insets.

The design keeps Android touch buttons in HTML rather than painting them into the canvas. This supports focus labels, easier scaling and clearer separation between interface and simulation.

## 8. Save and progression model

The versioned save object contains:

- schema version;
- started flag and current room index;
- key inventory;
- score, hearts and play time;
- cleared-room indices;
- collected-shard indices;
- accessibility and presentation settings.

Save parsing uses migration defaults and clamps invalid values. Duplicate completion or shard indices are removed. A separate settings record allows a new campaign to retain accessibility preferences.

Autosave occurs on room transitions, meaningful pickups and periodic play. Manual restart restores the room-entry inventory, score and health. Completed-room fast travel clears transient key inventory to prevent resource farming; previously opened doors are omitted when a cleared room is revisited.

## 9. Accessibility and classroom comparison

| Setting | Effect |
|---|---|
| Sound | Enables or disables generated effects |
| Haptics | Enables or disables short vibration patterns |
| Reduce motion | Limits particles, disables shake and shortens transitions |
| High contrast | Strengthens interface text and borders |
| 1986 palette | Replaces gradients and rounded forms with flat MSX-inspired rendering |
| Assist mode | Prevents heart loss while retaining room reset |

The game also pauses when hidden, displays a landscape rotation prompt, supports multiple input methods and communicates room identity and instructions through semantic HTML overlays.

## 10. Android packaging

| Manifest property | Verified value |
|---|---|
| Application | Castle Reborn |
| Package | `com.castlelab.reborn` |
| Version | 1.1.0 (`versionCode` 10100) |
| Minimum SDK | 21 |
| Target/compile SDK | 34 |
| Orientation | landscape |
| Hardware acceleration | enabled |
| Clear-text traffic | disabled |
| Permissions | none |
| Launch activity | `com.nicron.webview.MainActivity` |

Nitron 1.3.0 provides the minimal WebView shell, Android resource compilation and debug signing. Its default generator adds `INTERNET` even when the project requests no permission; `prepare-android-build.mjs` removes that forced addition before each build, changes `usesCleartextTraffic` to false and applies Android’s built-in fullscreen theme because Nitron reads but does not implement `statusBar: false`.

The WebView opens `index.html` from `file:///android_asset`. Version 1.0 referenced an ES-module graph directly. The reported Android WebView rendered the static interface but did not initialise the module graph, leaving all controls inert. Version 1.1 retains the modular source for study and uses esbuild to emit one classic `game.bundle.js` runtime for the packaged entry page. This avoids module-origin restrictions without adding a server or network permission.

The release APK is debug-signed with verified v1, v2 and v3 signatures and zip alignment. Public distribution requires a private release keystore and current store-target review.

## 11. Verification

### 11.1 Static and unit checks

`npm test` verifies 100 rooms, 100 shards, a complete 10×10 coordinate set, map dimensions, tile vocabulary, spawn/exit cardinality, key/door balance, gate prerequisites, save migration, collision helpers, UI IDs, local asset links and the absence of ROM or network loading.

### 11.2 Browser/WebView-equivalent smoke test

Headless Chromium loaded the exact local HTML, CSS and JavaScript extracted from the signed APK. Tests ran at 692×312, 558×227 and 1384×625. They:

1. confirmed the bundled runtime reached its readiness marker;
2. confirmed Continue Journey was disabled for a fresh save;
3. measured both journey buttons and required them to remain fully inside each viewport;
4. selected New Journey and confirmed the menu closed and touch controls appeared;
5. sent touch/pointer input to Jump;
6. opened the automap and counted 100 room buttons;
7. failed on any browser page error.

### 11.3 APK checks

- `unzip -t` reported no archive errors.
- Android resource inspection confirmed name, package, version 1.1.0, version code 10100, SDK range and landscape launch activity.
- Manifest inspection confirmed zero `uses-permission` elements, clear-text traffic disabled and the fullscreen theme.
- The APK signer verified zip alignment and v1/v2/v3 signatures.
- SHA-256 checksums are supplied in `release/SHA256SUMS.txt`.

## 12. Limitations and release risks

1. The 100 rooms are new layouts, not reconstructions of the original room data.
2. Rooms 19–100 intentionally reuse ten deterministic mechanic families with positional and difficulty variation. A commercial remake would benefit from a larger hand-authored puzzle pass.
3. Browser-equivalent testing cannot replace physical-device QA. Multitouch, haptics, audio latency, safe areas, thermal behaviour and vendor WebView differences should be tested on real phones and tablets.
4. The APK is debug-signed and targets API 34. Store submission in 2026 may require a higher target and Android App Bundle output.
5. The game has English interface text only in version 1.1.
6. Save data is local to the Android application and has no cloud synchronisation.
7. The title and premise remain historically referential. Rights clearance is necessary before public or commercial distribution.

## 13. Recommended next development cycle

1. Run a structured physical-device matrix: low/mid/high Android phones, 60/90/120 Hz, tablets and cut-out displays.
2. Conduct student play tests on rooms 1–20, 50, 75 and 91–100; record completion time, deaths and hint requests.
3. Hand-author additional template variants for districts 4–10.
4. Add Arabic localisation and optional controller remapping.
5. Introduce an in-game room editor and exportable classroom challenge codes.
6. Replace debug signing with a protected release keystore and update target SDK.
7. Obtain intellectual-property advice before any public release.

## 14. Reproducibility commands

```bash
npm install
npm test
npm run build:apk
node scripts/generate-room-catalogue.mjs
```

Release evidence:

```bash
aapt2 dump badging dist/app.apk
aapt2 dump xmltree dist/app.apk --file AndroidManifest.xml
unzip -t dist/app.apk
java -jar uber-apk-signer.jar --apks dist/app.apk --onlyVerify
sha256sum dist/app.apk
```

## 15. Conclusion

Castle Reborn demonstrates that modernisation is not merely higher-resolution artwork. The consequential changes are architectural and experiential: input abstraction, forgiving timing, persistent progress, accessibility, lifecycle safety, deterministic content and verifiable packaging. The historical game supplies the design question; the 100-room Android remake becomes a compact laboratory for answering it.
