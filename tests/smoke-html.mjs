import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const game = await readFile(new URL('../web/game.js', import.meta.url), 'utf8');
const bundle = await readFile(new URL('../web/game.bundle.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../web/styles.css', import.meta.url), 'utf8');
const controllerHtml = await readFile(new URL('../web/controller.html', import.meta.url), 'utf8');
const controllerBundle = await readFile(new URL('../web/controller.bundle.js', import.meta.url), 'utf8');
const controllerCss = await readFile(new URL('../web/controller.css', import.meta.url), 'utf8');
const serviceWorker = await readFile(new URL('../web/sw.js', import.meta.url), 'utf8');

for (const id of [
  'game', 'main-menu', 'continue-button', 'new-game-button', 'touch-controls',
  'pause-overlay', 'map-overlay', 'how-overlay', 'classroom-overlay', 'win-overlay',
  'pair-overlay', 'pairing-qr', 'pairing-code', 'player-one-slot', 'player-two-slot',
  'room-banner', 'toast'
]) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `index.html is missing #${id}`);
}

assert.match(html, /<script src="\.\/game\.bundle\.js\?v=2\.0\.2" defer><\/script>/);
assert.doesNotMatch(html, /type="module"/, 'Offline Android entry must not depend on file: ES modules');
assert.match(html, /href="\.\/styles\.css\?v=2\.0\.2"/);
assert.doesNotMatch(html, /https?:\/\//, 'Runtime HTML must not depend on the network');
assert.doesNotMatch(game, /Castle-1\.rom|\.rom["']/i, 'The app must not embed or fetch the supplied ROM');
assert.doesNotMatch(game, /fetch\s*\(/, 'Authored game logic must not fetch remote assets');
assert.match(bundle, /Castle 2030 v2\.0\.2 TV runtime/);
assert.doesNotMatch(bundle, /^\s*(?:import|export)\s/m, 'Android runtime must be a classic bundled script');
assert.doesNotMatch(bundle, /var\s*\{\s*Peer\s*\}\s*=/, 'TV runtime must bundle the Peer constructor directly');
assert.match(game, /dataset\.gameReady = ['"]true['"]/, 'Runtime readiness marker is required');
assert.match(css, /@media \(orientation: portrait\)/, 'Landscape rotation guidance is required');
assert.match(css, /@media \(orientation: landscape\) and \(max-height: 380px\)/, 'Ultra-short landscape layout is required');
assert.match(css, /overflow-y: auto/, 'Menu cards must remain scrollable on constrained screens');
assert.match(controllerHtml, /id=["']gamepad["']/);
assert.match(controllerHtml, /data-control=["']start["']/);
assert.match(controllerHtml, /data-control=["']select["']/);
assert.match(controllerHtml, /<script src="\.\/controller\.bundle\.js\?v=2\.0\.2" defer><\/script>/);
assert.match(controllerHtml, /href="\.\/controller\.css\?v=2\.0\.2"/);
assert.match(controllerBundle, /Castle 2030 v2\.0\.2 phone controller/);
assert.doesNotMatch(controllerBundle, /var\s*\{\s*Peer\s*\}\s*=/, 'Controller runtime must bundle the Peer constructor directly');
assert.match(controllerCss, /\.face-buttons/);
assert.match(serviceWorker, /castle-2030-tv-v2\.0\.2/);
assert.match(serviceWorker, /event\.request\.mode === ['"]navigate['"]/);
assert.match(serviceWorker, /game\.bundle\.js\?v=2\.0\.2/);
assert.doesNotMatch(serviceWorker, /Promise\.allSettled\([^;]*client\.navigate/s, 'Activation must not await client navigation');

await Promise.all([
  access(new URL('../web/core.js', import.meta.url)),
  access(new URL('../web/levels.js', import.meta.url)),
  access(new URL('../web/game.bundle.js', import.meta.url)),
  access(new URL('../web/controller.bundle.js', import.meta.url)),
  access(new URL('../web/manifest.webmanifest', import.meta.url)),
  access(new URL('../web/sw.js', import.meta.url)),
  access(new URL('../web/assets/icon.svg', import.meta.url))
]);

console.log('✓ TV, pairing, bundled runtime, constrained-screen layout and assets passed smoke checks.');
