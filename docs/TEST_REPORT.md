# Castle Reborn release test report

> **Historical document:** these results describe v1.1. Castle 2030 v2.0 adds controller-protocol and TV-interface checks in the current `tests/` directory.

**Release:** 1.1 classroom prototype  
**Test date:** 6 August 2026  
**Primary artefact:** Android APK  
**Result:** passed automated source, browser-rendering, manifest, archive and signature checks

## Build environment

| Component | Value |
|---|---|
| Host | Linux x86-64 workspace |
| Java | OpenJDK 17.0.19 |
| Node.js | 24.14.0 |
| npm | 11.9.0 |
| Android compile/target SDK | 34 |
| Minimum Android SDK | 21 |
| APK packager | Nitron 1.3.0 with documented offline-manifest preparation |
| Browser smoke environment | Headless Chromium, 692×312, 558×227 and 1384×625 viewports |

## Source tests

Command:

```bash
npm test
```

Observed result:

```text
✓ Validated 100 rooms, 100 shards, 100 unique map cells and save migration.
✓ HTML, bundled offline runtime, constrained-screen layout and assets passed smoke checks.
```

### Level invariants checked

- Exactly 100 room objects.
- Exactly 100 unique IDs.
- Exactly 100 unique coordinates covering a 10×10 map.
- Exactly 15 rows × 30 columns per room.
- One spawn and one memory shard per room.
- One normal exit in rooms 1–99.
- One rescue target and no normal exit in room 100.
- Supported tile vocabulary only.
- A sealed ceiling and floor.
- No room has more colour doors than matching keys.
- Every pressure gate room has a crate and plate.
- District number matches the room’s ten-room band.

### Core and save checks

- New-save defaults.
- Invalid level-index clamping.
- Negative inventory correction.
- Numeric migration.
- Duplicate completed-room and shard removal.
- Rectangle overlap helper.
- Velocity approach helper.
- Time formatting.

### Offline checks

- Required interface IDs are present.
- HTML links only local scripts, styles and assets.
- No `http://` or `https://` runtime dependency.
- No ROM filename or `.rom` reference in game code.
- No runtime `fetch()`.
- No `type="module"` entry in the Android HTML.
- The generated Android runtime contains no top-level `import` or `export` statement.
- A readiness marker is set only after bindings, state and rendering are initialised.

## Browser/WebView-equivalent smoke test

The browser harness loaded the exact asset files extracted from the signed APK through a local `file:` URL, matching the Android WebView’s offline origin.

Passed steps:

1. Page loaded with no page or console error.
2. The runtime readiness marker appeared at all three viewports.
3. Continue Journey was disabled on a fresh save, proving that JavaScript initialisation had run.
4. Continue Journey and New Journey were fully inside every viewport, including the 558×227 stress case.
5. New Journey entered a live game state.
6. Touch controls became visible and accepted pointer input.
7. Automap rendered exactly 100 room buttons.
8. No browser page error occurred.

Evidence images:

- `release/previews/01-title.png`
- `release/previews/02-gameplay.png`
- `release/previews/03-automap.png`
- `release/previews/04-retro-palette.png`
- `release/previews/05-mobile-title-v1.1.png`
- `release/previews/06-mobile-map-v1.1.png`

## APK structure

`unzip -t` completed without an error. The APK contains:

- compiled Android manifest and resources;
- launcher icons at mdpi through xxxhdpi plus adaptive icon XML;
- a minimal launcher activity in `classes.dex`;
- local `index.html`, CSS, the classic `game.bundle.js` runtime, authored JavaScript modules and icon assets;
- v1 signature files plus v2/v3 signing blocks.

It does not contain `Castle-1.rom`.

## Manifest verification

Verified values:

```text
application-label: Castle Reborn
package: com.castlelab.reborn
versionName: 1.1.0
versionCode: 10100
minSdkVersion: 21
targetSdkVersion: 34
screenOrientation: landscape
hardwareAccelerated: true
usesCleartextTraffic: false
application theme: Android Material NoActionBar Fullscreen
```

No `uses-permission` element was present.

## Signature verification

The APK signer reported:

- zip alignment verified;
- APK Signature Scheme v1 verified;
- APK Signature Scheme v2 verified;
- APK Signature Scheme v3 verified;
- zero errors.

The certificate is a classroom/debug certificate and is not suitable as the long-term identity for a public release.

## Visual QA observations

- At the reported short-phone viewport, the title reflowed into two columns with both journey actions fully visible.
- At 558×227, non-essential explanatory copy collapsed while all primary and secondary actions remained reachable.
- Continue Journey rendered disabled on a clean local store, confirming the runtime—not merely static HTML—was active.
- HUD, controls and room banner remained separated after moving action buttons beneath the HUD.
- Touch controls had distinct left/right/up/down and jump regions.
- The 100-room map fitted within a landscape overlay and clearly showed serpentine order.
- The retro renderer removed gradients and rounded world tiles while preserving layout.
- The launcher icon remained legible at full preview size.

## Not tested in this environment

- Installation on a physical Android phone.
- True simultaneous multitouch hardware behaviour.
- Haptic strength across manufacturers.
- WebView audio latency and interruption handling on real devices.
- Notch, folding-display and tablet safe areas.
- Sustained thermal and battery behaviour.
- Android versions below the primary user device.
- Play Store upload or Android App Bundle generation.

These items are release gates for public distribution, not blockers for the supplied classroom prototype.

## Release decision

**Approved for classroom sideloading and source inspection.**  
**Not approved for public/commercial store distribution without physical-device QA, release signing, target-SDK review and rights clearance.**
