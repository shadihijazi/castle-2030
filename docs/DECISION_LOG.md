# Castle Reborn decision and implementation log

> Sections 1–15 record the v1.0–v1.1 classroom prototype. Section 16 records its conversion into Castle 2030.

## 1. Intake

- Received `Castle-1.rom` as the reference artefact.
- Interpreted the task as a classroom experiment requiring a modern Android game and full documentation.
- Chose not to create a thin emulator wrapper because that would reproduce availability, not demonstrate transformation.

## 2. ROM identification

- Confirmed a 32,768-byte MSX ROM with initialisation address `0x4010`.
- Calculated SHA-256 and MD5 fingerprints.
- Extracted only human-readable provenance strings and interface terms.
- Cross-checked the credits with the Japan Media Arts Database, Generation MSX and a scanned manual.
- Identified the supplied artefact as the 1986 MSX release of *The Castle*.

## 3. Rights and clean-room boundary

- Decided that the ROM would not be bundled, emulated, disassembled into source or redistributed.
- Limited design evidence to broad mechanics and documented provenance.
- Created new code, room layouts, graphics, icon, names, interface text and audio synthesis.
- Recorded the need for rights advice before public/commercial release.

## 4. Scope evolution

- Initial prototype scope proposed 18 polished rooms.
- User explicitly requested 100 rooms.
- Revised the architecture to a complete 10×10 campaign.
- Retained the 18 signature rooms as teaching anchors and added 82 deterministic rooms.
- Added automated proof of the 100 count, map uniqueness and one shard per room.

## 5. Platform choice

- Selected a Canvas game in a minimal Android WebView shell.
- Reason: one offline codebase supports Android packaging, desktop classroom projection and browser-equivalent automated rendering.
- Avoided third-party runtime frameworks and external assets.
- Used Nitron only as a build-time APK shell/resource/signing tool.

## 6. World and data design

- Fixed the logical display at 960×540 with a 60-pixel HUD.
- Defined a 30×15 tile room with 32-pixel tiles.
- Created a compact tile vocabulary for terrain, mechanisms, pickups, enemies and goals.
- Built rooms from declarative lines, columns and tile placements.
- Used serpentine coordinates so progression reads naturally across the 10×10 map.
- Made generated rooms deterministic to keep teaching and testing reproducible.

## 7. Player feel

- Implemented acceleration, friction, gravity and axis-separated collision.
- Added 105 ms coyote time and 130 ms jump buffering.
- Added variable jump height through early-release gravity.
- Raised the full jump and spring impulses after rendered QA showed that four-tile and spring-assisted routes needed more vertical clearance.
- Added ladder movement and safe spring handling.

## 8. Puzzle systems

- Implemented three persistent key colours and consumable matching doors.
- Implemented pushable crates with gravity.
- Implemented pressure plates and linked gates.
- Kept a gate open if closing would intersect the player.
- Added spikes, water, hearts and one persistent shard per room.
- Added sentinels, bats and wisps with deterministic periodic motion.

## 9. Progression and persistence

- Added a versioned local save with migration.
- Separated cleared rooms from collected shards.
- Added autosave, manual restart and pause-on-background.
- Added fast travel to cleared rooms.
- Cleared transient key inventory during fast travel and removed reopened door/key opportunities in cleared rooms to prevent farming.

## 10. Presentation

- Drew all gameplay art with Canvas paths and gradients.
- Created an original keyhole-castle launcher icon in SVG and rendered PNG densities at build time.
- Created ten district palettes.
- Added a flat 1986-inspired visual mode that changes rendering only, making it useful for A/B teaching.
- Moved map/pause actions beneath the HUD after screenshot QA revealed overlap with score and time.

## 11. Audio, haptics and accessibility

- Generated short effects with Web Audio oscillators and envelopes.
- Added optional vibration patterns.
- Added reduced motion, high contrast, sound, haptics, retro palette and assist mode.
- Kept controls as semantic HTML buttons with accessible labels.
- Added a landscape rotation message and safe-area insets.

## 12. Android build hardening

- Configured landscape orientation, hardware acceleration, adaptive icon and package metadata.
- Found that Nitron 1.3.0 forces the `INTERNET` permission and clear-text traffic.
- Added a reproducible pre-build script to remove the permission and set clear-text traffic false.
- Preloaded official Android resource tools when the packager’s own downloader did not honour the workspace proxy.
- Produced a zip-aligned, debug-signed APK.

## 13. Verification

- Ran 100-room structural tests and core/save unit checks.
- Ran offline HTML smoke checks.
- Inspected the APK archive, Android badging and compiled manifest.
- Verified absence of permissions and ROM assets.
- Verified v1/v2/v3 signatures.
- Ran a headless browser test covering title, gameplay, movement input, 100-room map and visual-era switch.
- Captured and visually reviewed four screenshots and the launcher icon.

## 14. Documentation and handoff

- Wrote installation, build and test instructions.
- Wrote this chronological log.
- Generated a complete 100-room catalogue directly from source data.
- Prepared a technical report, classroom guide, test report and illustrated PDF.
- Packaged source separately from the installable APK.

## 15. Physical-device report and version 1.1 repair

- Received a phone screenshot showing a forced landscape title screen with its actions clipped and no working input.
- Used the active styling as evidence that the static HTML had loaded but JavaScript initialisation had not: Continue Journey was bright on a fresh install, although the runtime disables it until save data exists.
- Traced the startup failure to browser-style ES modules loaded from `file:///android_asset`; Android WebView did not execute the module graph reliably from that local origin.
- Added an esbuild step that preserves the authored modules but emits one classic `game.bundle.js` Android runtime with no top-level imports or exports.
- Changed the Android entry page to load the bundled runtime with `defer` and added a post-initialisation readiness marker.
- Reworked the title card at landscape heights below 600 CSS pixels and added a stricter layout below 380 pixels. The short layout removes non-essential copy, uses two columns and keeps both journey buttons in the viewport.
- Made every menu card vertically scrollable as a fallback for unusual safe areas, accessibility scaling and vendor system bars.
- Corrected Nitron 1.3.0’s ignored `statusBar: false` setting by applying Android’s built-in fullscreen theme during the reproducible manifest-preparation step.
- Rebuilt the APK as version 1.1.0, with version code 10100 and no permissions.
- Extracted the signed APK’s exact assets and exercised them from a local `file:` URL at 692×312, 558×227 and 1384×625.
- Confirmed runtime readiness, fresh-save state, fully visible actions, New Journey, touch entry and all 100 automap cells at every viewport.
- Reverified archive structure, manifest, zip alignment and v1/v2/v3 signatures.

## 16. Castle 2030 TV edition

- Renamed the current release **Castle 2030: The Clockwork Keep**, version 2.0.0.
- Added an authoritative-TV architecture with QR and six-character room-code pairing.
- Bundled PeerJS and QR generation locally so the published pages load no JavaScript CDN.
- Added two sanitised controller slots with monotonic input sequence handling and safe disconnect cleanup.
- Added a responsive 16-bit-style phone controller with direction pad, A/B/X/Y, L/R, Start and Select.
- Refactored the single player into two independent characters sharing inventory, score, shards and hearts.
- Required both active characters to reach an exit, while allowing either to manipulate crates, plates, keys and doors.
- Added non-fatal individual respawn and automatic return to solo play when Player 2 disconnects.
- Added keyboard and Gamepad API mappings for a second local player.
- Added an installable web manifest, service-worker cache and GitHub Pages deployment workflow.
- Restored Android's `INTERNET` permission for encrypted WebRTC signalling while retaining the clear-text traffic prohibition.
- Added protocol unit tests, pairing-page smoke checks and generated separate TV and controller bundles.
