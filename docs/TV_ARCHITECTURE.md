# Castle 2030 TV and phone-controller architecture

## Product model

Castle 2030 uses an authoritative TV screen and up to two input-only phone clients. The TV owns all mutable game state. A phone never receives save data, room layouts or player history; it receives only its assigned slot and connection status.

## Pairing sequence

1. The TV creates a six-character code from an alphabet that omits ambiguous characters.
2. The code becomes a PeerJS identifier with the `castle-2030-` namespace.
3. The TV renders a controller URL as a QR code.
4. A phone opens `controller.html`, creates an ephemeral peer and connects to the TV identifier.
5. The phone sends a `hello` message with an optional requested slot.
6. The TV assigns Player 1, Player 2 or rejects the connection when both are occupied.
7. The phone sends complete boolean input snapshots whenever a control changes.
8. Closing a connection clears every held control before releasing its slot.

## Protocol

The protocol accepts three phone-to-TV message types:

- `hello`: optional slot request and a display name of at most 32 characters;
- `input`: monotonic sequence number and a complete control-state object;
- `ping`: timestamp used to keep the connection visibly active.

Allowed control names are `left`, `right`, `up`, `down`, `a`, `b`, `x`, `y`, `l`, `r`, `start` and `select`. Unknown properties are discarded. Values are accepted only when they are the boolean `true`; all other values become false.

## Input mapping

| Phone control | Game action |
|---|---|
| Direction pad | Move or climb |
| A / B | Jump |
| X / Select | Map |
| Y | Toggle modern / 1986-inspired rendering |
| L | Restart room |
| R | Toggle assist mode |
| Start | Pause or resume |

## Co-op rules

- Both characters have independent movement, ladder state, jump buffering and collision.
- Keys, doors, shards, score and hearts are shared.
- Either character can push a crate or hold a pressure plate.
- A room completes only when every active character reaches the exit zone.
- A non-fatal hit respawns that character at the room entrance with brief invulnerability.
- Losing the last shared heart restores the room checkpoint and three hearts.
- If Player 2 disconnects, the character is removed and the session continues solo.

## Network and privacy

PeerJS uses a signalling server to exchange WebRTC connection metadata. Once connected, control messages travel through an encrypted WebRTC data channel. The application contains no analytics, accounts, advertising or behavioural telemetry. Pairing codes are session-scoped and should be treated like short-lived room invitations, not passwords.

The default public PeerJS signalling service is convenient but is not an availability guarantee. A managed deployment should operate a private PeerServer, monitor it and expose its host/path configuration to both the TV and controller runtimes.

## Failure handling

- ID collision: the TV destroys the attempted peer, creates a new code and redraws the QR code.
- Temporary signalling disconnect: the TV asks PeerJS to reconnect; phones retry after a short delay.
- Controller disconnect: the TV clears held input immediately and releases the slot.
- Third controller: the TV sends a rejection message and closes the extra connection.
- Out-of-order input: the TV ignores sequence numbers older than the last accepted snapshot.

## Deployment

The static `web/` directory is sufficient for GitHub Pages. Both runtimes bundle their dependencies and do not load JavaScript from a CDN. The service worker caches the local game, controller, styles, manifest and artwork. Pairing still requires network access to signalling and any required ICE infrastructure.
