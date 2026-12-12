import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const webRoot = new URL('../web/', import.meta.url).pathname;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const target = normalize(join(webRoot, relative));
    assert.ok(target.startsWith(webRoot), 'Requested path escaped web root');
    const info = await stat(target);
    const file = info.isDirectory() ? join(target, 'index.html') : target;
    response.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/peer|websocket|server/i.test(message.text())) errors.push(message.text());
  });

  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.gameReady === 'true');
  assert.equal(await page.locator('#main-menu').getAttribute('class'), 'overlay menu-overlay active');
  await page.locator('#new-game-button').click();
  await page.waitForFunction(() => !document.querySelector('#touch-controls').classList.contains('hidden'));
  assert.equal(await page.locator('#game').getAttribute('width'), '1920');
  await page.screenshot({ path: '/tmp/castle-2030-game.png', fullPage: true });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.gameReady === 'true');
  await page.locator('#tv-play-button').click();
  await page.waitForFunction(() => document.querySelector('#pairing-qr')?.src.startsWith('data:image/png'));
  const roomCode = (await page.locator('#pairing-code').textContent()).replace(/\s/g, '');
  assert.match(roomCode, /^[2-9A-HJ-NP-Z]{6}$/);
  assert.ok(await page.locator('#pair-overlay').evaluate((element) => element.classList.contains('active')));
  await page.screenshot({ path: '/tmp/castle-2030-pairing.png', fullPage: true });

  const controller = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const controllerErrors = [];
  controller.on('pageerror', (error) => controllerErrors.push(error.message));
  await controller.goto(`${origin}/controller.html`, { waitUntil: 'domcontentloaded' });
  await controller.waitForFunction(() => document.body.dataset.controllerReady === 'true');
  assert.ok(await controller.locator('#join-panel').isVisible());
  assert.ok(await controller.locator('[data-control="start"]').count());
  await controller.screenshot({ path: '/tmp/castle-2030-controller.png', fullPage: true });

  assert.deepEqual(errors, [], `TV page errors: ${errors.join('; ')}`);
  assert.deepEqual(controllerErrors, [], `Controller page errors: ${controllerErrors.join('; ')}`);
  console.log('✓ Browser smoke test passed at TV, gameplay, pairing and phone-controller viewports.');
  console.log('  Screenshots: /tmp/castle-2030-game.png, /tmp/castle-2030-pairing.png, /tmp/castle-2030-controller.png');
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
