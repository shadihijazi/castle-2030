# Castle 2030

**Castle 2030: The Clockwork Keep** is a clean-room, 100-room puzzle-platform game for televisions, browsers and Android. It can be played solo, with a keyboard or physical gamepad, or as two-player co-op using two paired phones as 16-bit-style controllers.

**Play now:** [shadihijazi.github.io/castle-2030](https://shadihijazi.github.io/castle-2030/)

The code, levels, interface, graphics and synthesised audio are original. The historical MSX cartridge informed provenance and broad design grammar only; no ROM bytes, original machine code, room data, sprites or music are included.

## Play on a TV with two phones

1. Open the [Castle 2030 web app](https://shadihijazi.github.io/castle-2030/) in the TV browser.
2. Choose **Pair phones for TV play**.
3. Scan the QR code with each phone. A six-character room code is available when scanning is inconvenient.
4. Let the phones take the first free places, or explicitly choose Player 1 and Player 2.
5. When both phone cards are lit, choose **Start two-player journey**.

Each phone becomes a full-screen controller with a direction pad, A/B/X/Y buttons, L/R shoulder buttons, Start and Select. A and B jump; Select or X opens the map; Start pauses; L restarts the room; Y switches visual era; R toggles assist mode.

Phone commands use an encrypted peer-to-peer WebRTC data channel. The PeerJS signalling service introduces the devices, but it does not carry gameplay input after the direct connection is established. The room code is random and changes when the TV session restarts.

## What is included

- 100 rooms arranged on a serpentine 10×10 automap.
- Two independent co-op characters with shared keys, shards, score and hearts.
- Colour-matched keys and doors, crates, pressure plates, gates, ladders, springs, hazards and enemies.
- One persistent memory shard in every room.
- TV-scale canvas rendering and a responsive phone-controller interface.
- QR and short-code controller pairing for two phones.
- Keyboard, touch, two physical gamepads and two remote phone controllers.
- Variable-height jumping, coyote time and jump buffering.
- Autosave, room restart, completed-room fast travel and pause-on-background.
- Modern lighting and an instant 1986-inspired palette comparison.
- Sound, haptics, reduced motion, high contrast and assist mode.
- Installable PWA and Android build targets.

## Controls

| Action | Player 1 | Player 2 | Phone controller |
|---|---|---|---|
| Move | Arrows / WASD | IJKL | Direction pad |
| Jump | Space / Z | N / comma | A or B |
| Map | M | M | Select or X |
| Pause | Escape | Escape | Start |
| Restart room | R | R | L |
| Visual era | V | V | Y |
| Assist mode | Pause menu | Pause menu | R |

Standard Gamepad API controllers use the left stick or direction pad and either lower face button to jump. The first two physical gamepads map to Players 1 and 2.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm ci
npm test
cd web
python3 -m http.server 8080
```

Open `http://localhost:8080` on the TV or computer. A second device cannot use a `localhost` controller link from another machine; for LAN testing, serve the folder on the host's LAN address over HTTPS or deploy the included GitHub Pages workflow.

## Build

```bash
npm run bundle:runtime
npm run build:pwa
npm run build:apk
```

`npm run bundle:runtime` creates both classic browser bundles:

- `web/game.bundle.js` — TV/game runtime.
- `web/controller.bundle.js` — phone-controller runtime.

The Android output is `dist/app.apk`. Android pairing requires the `INTERNET` permission, while clear-text traffic remains disabled. Solo gameplay and locally cached assets remain available without a network connection; phone pairing requires connectivity to the signalling service.

## Test

```bash
npm test
```

The test suite verifies:

- exactly 100 rooms, 100 shards and 100 unique map cells;
- spawn/goal cardinality, tile vocabulary, key/door balance and gate invariants;
- save migration and collision helpers;
- controller message validation, room-code generation and two-slot allocation;
- TV, pairing and phone-controller HTML contracts;
- generated classic-script bundles with no top-level module dependency.

An optional browser check is available when Chrome or Chromium is installed:

```bash
PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome npm run test:browser
```

## Architecture

```mermaid
flowchart TD
    TV[TV game screen] --- P1[Player 1 phone]
    TV --- P2[Player 2 phone]
    TV --> GAME[Fixed-step game simulation]
    P1 -. encrypted WebRTC input .-> TV
    P2 -. encrypted WebRTC input .-> TV
    GAME --> SAVE[Local save and settings]
```

The TV is authoritative: it owns game state, physics, saves and rendering. Phones send sanitised boolean control states with monotonic sequence numbers. Only two controller slots are accepted. Disconnecting a second phone safely returns the running game to solo play.

See [docs/TV_ARCHITECTURE.md](docs/TV_ARCHITECTURE.md) for the protocol, state model and deployment notes. Earlier classroom documents in `docs/` describe the original v1.1 prototype and remain as project history.

## Deployment

The `pages.yml` workflow tests and publishes the `web/` directory whenever `main` changes. The result works in modern Chromium-based TV browsers, desktop browsers and mobile browsers. WebRTC and service workers require a secure origin in production, which GitHub Pages provides.

For a production deployment with guaranteed signalling availability, run a private PeerServer and point both runtimes to it in a future configuration layer. The bundled default uses PeerJS's public cloud signalling service for zero-configuration pairing.

## Intellectual-property boundary

This repository is a new implementation, not an emulator distribution. It does not include the supplied ROM or copied game assets. Historical names and premises can still raise trademark, passing-off or other rights questions; obtain appropriate advice before commercial distribution.
