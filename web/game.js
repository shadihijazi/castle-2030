import { LEVELS, COLS, ROWS, TILE, TOTAL_SHARDS, KEY_STYLE } from './levels.js';
import {
  clamp,
  approach,
  overlaps,
  expanded,
  seededNoise,
  freshSave,
  migrateSave,
  formatTime
} from './core.js';
import { blankControls } from './remote-protocol.js';
import { TvPairing } from './tv-pairing.js';

const VIEW_W = 960;
const VIEW_H = 540;
const HUD_H = 60;
const WORLD_H = ROWS * TILE;
const SAVE_KEY = 'castle-2030-save-v2';
const SETTINGS_KEY = 'castle-2030-settings-v2';
const LEGACY_SAVE_KEY = 'castle-reborn-save-v1';
const LEGACY_SETTINGS_KEY = 'castle-reborn-settings-v1';
const ctx = document.querySelector('#game').getContext('2d');
const canvas = document.querySelector('#game');

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const ui = {
  main: $('#main-menu'),
  pause: $('#pause-overlay'),
  map: $('#map-overlay'),
  how: $('#how-overlay'),
  classroom: $('#classroom-overlay'),
  pair: $('#pair-overlay'),
  win: $('#win-overlay'),
  topActions: $('#top-actions'),
  touch: $('#touch-controls'),
  continueButton: $('#continue-button'),
  mapGrid: $('#map-grid'),
  toast: $('#toast'),
  banner: $('#room-banner'),
  bannerChapter: $('#room-chapter'),
  bannerName: $('#room-name'),
  bannerTip: $('#room-tip'),
  winMessage: $('#win-message'),
  winStats: $('#win-stats'),
  remoteStatus: $('#remote-status'),
  pairCode: $('#pairing-code'),
  pairQr: $('#pairing-qr'),
  pairMessage: $('#pairing-message'),
  startCoopButton: $('#start-coop-button')
};

const OVERLAYS = [ui.main, ui.pause, ui.map, ui.how, ui.classroom, ui.pair, ui.win];
const settingsInputs = {
  audio: $('#audio-setting'),
  haptics: $('#haptics-setting'),
  reducedMotion: $('#motion-setting'),
  highContrast: $('#contrast-setting'),
  retro: $('#retro-setting'),
  assistMode: $('#assist-setting')
};

let state = loadState();
let scene = 'menu';
let returnOverlay = 'menu';
let currentLevel = LEVELS[0];
let tiles = [];
let players = [];
let spawnPoint = { x: TILE * 2, y: TILE * 12 };
let crates = [];
let enemies = [];
let particles = [];
let dust = [];
let checkpoint = null;
let gateOpen = false;
let gateWasOpen = false;
let worldTime = 0;
let lastFrame = performance.now();
let accumulator = 0;
let bannerTimer = 0;
let toastTimer = 0;
let lockedToastTimer = 0;
let transitionFlash = 0;
let screenShake = 0;
let gamepadJumpWasDown = [false, false];
let gamepadStartWasDown = [false, false];
let lastSaveAt = 0;
let coOpEnabled = false;
let pairing = null;
const remoteControls = [blankControls(), blankControls()];

const input = {
  keys: new Set(),
  touch: { left: false, right: false, up: false, down: false, jump: false },
  jumpQueued: [0, 0],
  gamepads: [
    { x: 0, y: 0, jump: false },
    { x: 0, y: 0, jump: false }
  ]
};

const pointerBindings = new Map();

class SoundEngine {
  constructor() {
    this.context = null;
  }

  ensure() {
    if (!state.settings.audio) return null;
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    return this.context;
  }

  tone(frequency, duration = 0.08, type = 'sine', gain = 0.045, endFrequency = null) {
    const audio = this.ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp).connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(name) {
    if (!state.settings.audio) return;
    const patterns = {
      jump: [[330, 0.09, 'triangle', 0.035, 520]],
      spring: [[260, 0.16, 'square', 0.03, 820]],
      key: [[660, 0.08, 'triangle', 0.04], [990, 0.12, 'sine', 0.035]],
      shard: [[520, 0.08, 'sine', 0.035], [780, 0.1, 'sine', 0.03], [1040, 0.16, 'sine', 0.025]],
      door: [[180, 0.18, 'sawtooth', 0.025, 90]],
      gate: [[110, 0.2, 'square', 0.02, 180]],
      hit: [[150, 0.18, 'sawtooth', 0.04, 55]],
      heart: [[440, 0.1, 'sine', 0.03], [660, 0.14, 'sine', 0.025]],
      room: [[392, 0.09, 'triangle', 0.028], [523, 0.14, 'triangle', 0.025]],
      win: [[392, 0.25, 'sine', 0.035], [523, 0.3, 'sine', 0.032], [659, 0.45, 'sine', 0.03]]
    };
    (patterns[name] || []).forEach((note, index) => {
      window.setTimeout(() => this.tone(...note), index * 70);
    });
  }
}

const sound = new SoundEngine();

const THEMES = [
  { top: '#10162f', bottom: '#050713', stone: '#53638b', edge: '#9eadd7', accent: '#55d8ff', haze: '#6674d8' },
  { top: '#0b2438', bottom: '#04101b', stone: '#3f7181', edge: '#85cfda', accent: '#57dfff', haze: '#28a8ca' },
  { top: '#152921', bottom: '#07110d', stone: '#546e63', edge: '#9bb9a5', accent: '#70e3ad', haze: '#42a97d' },
  { top: '#32121f', bottom: '#11050b', stone: '#7a495c', edge: '#c9859f', accent: '#ff5a7a', haze: '#be3759' },
  { top: '#092639', bottom: '#031018', stone: '#416b7c', edge: '#83bacb', accent: '#62cfff', haze: '#267ca1' },
  { top: '#1c1737', bottom: '#080713', stone: '#5e5686', edge: '#aaa0d7', accent: '#b39bff', haze: '#7662d3' },
  { top: '#32260f', bottom: '#100a03', stone: '#786745', edge: '#cbb67b', accent: '#ffd35a', haze: '#ba842b' },
  { top: '#151331', bottom: '#05040f', stone: '#4a4c83', edge: '#969cdf', accent: '#8e78ff', haze: '#5c54bc' },
  { top: '#242432', bottom: '#09090d', stone: '#686873', edge: '#b9bac6', accent: '#f0b85c', haze: '#916a31' },
  { top: '#2b102d', bottom: '#0d0310', stone: '#724777', edge: '#c593cd', accent: '#ff87e8', haze: '#a644a3' }
];

function loadState() {
  let candidate = null;
  let preferences = null;
  try {
    candidate = JSON.parse(localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY));
  } catch {}
  try {
    preferences = JSON.parse(localStorage.getItem(SETTINGS_KEY) || localStorage.getItem(LEGACY_SETTINGS_KEY));
  } catch {}
  const loaded = migrateSave(candidate);
  loaded.settings = { ...loaded.settings, ...(preferences || {}) };
  loaded.levelIndex = clamp(loaded.levelIndex, 0, LEVELS.length - 1);
  loaded.shards = loaded.collectedShards.length;
  return loaded;
}

function saveState(force = false) {
  const now = performance.now();
  if (!force && now - lastSaveAt < 500) return;
  lastSaveAt = now;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  } catch {}
}

function syncSettingsUi() {
  Object.entries(settingsInputs).forEach(([key, element]) => {
    element.checked = Boolean(state.settings[key]);
  });
  document.body.classList.toggle('high-contrast', state.settings.highContrast);
  document.body.classList.toggle('retro-ui', state.settings.retro);
}

function setOverlay(which = null) {
  OVERLAYS.forEach((overlay) => overlay.classList.toggle('active', overlay === which));
}

function setGameUi(visible) {
  ui.topActions.classList.toggle('hidden', !visible);
  const usingPhones = Boolean(pairing?.connectedSlots().length);
  ui.touch.classList.toggle('hidden', !visible || usingPhones);
}

function updateRemoteStatusVisibility() {
  const connected = pairing?.connectedSlots() || [];
  ui.remoteStatus.classList.toggle('hidden', !pairing?.started);
  $('#remote-p1').classList.toggle('connected', connected.includes(1));
  $('#remote-p2').classList.toggle('connected', connected.includes(2));
  if (scene === 'playing') setGameUi(true);
}

function updatePairSlot(slot, connected, name = 'Phone controller') {
  const element = slot === 1 ? $('#player-one-slot') : $('#player-two-slot');
  element.classList.toggle('connected', connected);
  element.querySelector('span').textContent = connected ? `${name} connected` : 'Waiting for a phone';
  updateRemoteStatusVisibility();
  const connectedSlots = pairing?.connectedSlots() || [];
  ui.startCoopButton.disabled = !(connectedSlots.includes(1) && connectedSlots.includes(2));

  if (slot === 2 && connected && scene === 'playing' && coOpEnabled) ensureSecondPlayer();
  if (slot === 2 && !connected && scene === 'playing') {
    players = players.filter((actor) => actor.slot !== 2);
    coOpEnabled = false;
    showToast('Player 2 disconnected — continuing solo', 1.4);
  }
}

function handleRemoteInput(slot, controls, previous) {
  remoteControls[slot - 1] = controls;
  if ((controls.a && !previous.a) || (controls.b && !previous.b)) {
    input.jumpQueued[slot - 1] = 1;
  }
  if (slot === 2 && scene === 'playing' && coOpEnabled) ensureSecondPlayer();
}

function handleRemoteAction(_slot, action) {
  if (action === 'start') {
    togglePause();
  } else if (action === 'select' || action === 'x') {
    if (scene === 'playing' || scene === 'paused') openPanel(ui.map, scene);
  } else if (action === 'y') {
    updateSettings('retro', !state.settings.retro);
    showToast(state.settings.retro ? '1986 palette enabled' : 'Modern lighting enabled');
  } else if (action === 'l' && scene === 'playing') {
    resetRoom('manual');
  } else if (action === 'r') {
    updateSettings('assistMode', !state.settings.assistMode);
    showToast(state.settings.assistMode ? 'Assist mode enabled' : 'Assist mode disabled');
  }
}

async function refreshPairingPanel() {
  if (!pairing) return;
  ui.pairCode.textContent = `${pairing.room.slice(0, 3)} ${pairing.room.slice(3)}`;
  try {
    ui.pairQr.src = await pairing.qrDataUrl();
  } catch {
    ui.pairQr.removeAttribute('src');
  }
}

function ensurePairing() {
  if (pairing) return pairing;
  pairing = new TvPairing({
    onInput: handleRemoteInput,
    onSlotChange: updatePairSlot,
    onAction: handleRemoteAction,
    onStatus: (status) => {
      ui.pairMessage.textContent = status.message;
      refreshPairingPanel();
      updateRemoteStatusVisibility();
    }
  });
  pairing.start();
  refreshPairingPanel();
  updateRemoteStatusVisibility();
  return pairing;
}

function openPairingPanel(from = scene) {
  ensurePairing();
  openPanel(ui.pair, from);
}

function startPairedGame(twoPlayers) {
  coOpEnabled = Boolean(twoPlayers);
  if (returnOverlay === 'playing' || returnOverlay === 'paused') {
    if (coOpEnabled) ensureSecondPlayer();
    else players = players.filter((actor) => actor.slot === 1);
    closePanel();
    if (scene === 'paused') resumeGame();
  } else {
    newJourney();
  }
}

function showToast(message, seconds = 1.8) {
  ui.toast.textContent = message;
  ui.toast.classList.add('show');
  toastTimer = seconds;
}

function showRoomBanner() {
  ui.bannerChapter.textContent = `DISTRICT ${currentLevel.chapter} · ROOM ${String(state.levelIndex + 1).padStart(3, '0')}`;
  ui.bannerName.textContent = currentLevel.title;
  ui.bannerTip.textContent = currentLevel.tip;
  ui.banner.classList.add('show');
  bannerTimer = state.settings.reducedMotion ? 1.4 : 2.7;
}

function vibrate(pattern) {
  if (state.settings.haptics && navigator.vibrate) navigator.vibrate(pattern);
}

function requestImmersive() {
  const root = document.documentElement;
  if (root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen().catch(() => {});
  if (screen.orientation?.lock) screen.orientation.lock('landscape').catch(() => {});
}

function newJourney() {
  const settings = { ...state.settings };
  state = freshSave();
  state.settings = settings;
  state.started = true;
  enterLevel(0, { fresh: true });
  requestImmersive();
}

function continueJourney() {
  state.started = true;
  enterLevel(state.levelIndex, { fresh: true });
  requestImmersive();
}

function createPlayer(slot, preferredX = spawnPoint.x, preferredY = spawnPoint.y) {
  const candidateOffsets = slot === 1 ? [0, -24, 24] : [26, -26, 0, 52, -52];
  let x = preferredX;
  for (const offset of candidateOffsets) {
    const candidate = { x: preferredX + offset, y: preferredY, w: 22, h: 29 };
    if (!rectangleHitsSolid(candidate)) {
      x = candidate.x;
      break;
    }
  }
  return {
    slot,
    x,
    y: preferredY,
    w: 22,
    h: 29,
    vx: 0,
    vy: 0,
    facing: slot === 1 ? 1 : -1,
    onGround: false,
    climbing: false,
    coyote: 0,
    jumpBuffer: 0,
    invulnerable: 0,
    walkCycle: 0,
    dead: false,
    deathTimer: 0,
    atExit: false
  };
}

function ensureSecondPlayer() {
  if (players.some((actor) => actor.slot === 2)) return;
  players.push(createPlayer(2));
  coOpEnabled = true;
  showToast('Player 2 has entered the keep');
}

function parseLevel(index) {
  currentLevel = LEVELS[index];
  tiles = currentLevel.map.map((row) => [...row]);
  crates = [];
  enemies = [];
  gateOpen = false;
  gateWasOpen = false;
  spawnPoint = { x: TILE * 2, y: TILE * 12 };
  const previouslyCleared = state.completed.includes(index);
  const shardCollected = state.collectedShards.includes(index);

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const tile = tiles[y][x];
      if (tile === 'S') {
        spawnPoint = { x: x * TILE + 5, y: (y + 1) * TILE - 29 };
        tiles[y][x] = ' ';
      } else if (tile === 'C') {
        crates.push({ x: x * TILE + 2, y: (y + 1) * TILE - 29, w: 28, h: 28, vy: 0 });
        tiles[y][x] = ' ';
      } else if (tile === 'M' || tile === 'F' || tile === 'W') {
        const seed = index * 101 + x * 17 + y;
        enemies.push({
          kind: tile,
          originX: x * TILE + 4,
          originY: y * TILE + 4,
          x: x * TILE + 4,
          y: y * TILE + 4,
          w: tile === 'F' ? 28 : 24,
          h: tile === 'M' ? 28 : 22,
          phase: (seed % 19) / 3
        });
        tiles[y][x] = ' ';
      } else if (previouslyCleared && 'BRGbrg'.includes(tile)) {
        tiles[y][x] = ' ';
      } else if (shardCollected && tile === '*') {
        tiles[y][x] = ' ';
      }
    }
  }

  players = [createPlayer(1)];
  if (coOpEnabled) players.push(createPlayer(2));

  checkpoint = {
    inventory: { ...state.inventory },
    score: state.score,
    health: state.health
  };
  particles = [];
  transitionFlash = 0.24;
}

function enterLevel(index, options = {}) {
  state.levelIndex = clamp(index, 0, LEVELS.length - 1);
  parseLevel(state.levelIndex);
  scene = 'playing';
  setOverlay(null);
  setGameUi(true);
  buildMap();
  showRoomBanner();
  if (!options.fresh) sound.play('room');
  saveState(true);
}

function resetRoom(reason = 'manual') {
  if (!checkpoint) return;
  state.inventory = { ...checkpoint.inventory };
  state.score = checkpoint.score;
  if (reason === 'manual') state.health = checkpoint.health;
  parseLevel(state.levelIndex);
  showRoomBanner();
  if (reason === 'manual') showToast('Room restored to its entry state');
}

function completeRoom() {
  const index = state.levelIndex;
  if (!state.completed.includes(index)) {
    state.completed.push(index);
    state.completed.sort((a, b) => a - b);
    state.score += 1000 + currentLevel.chapter * 100;
  }
  if (index >= LEVELS.length - 1) {
    finishJourney();
    return;
  }
  saveState(true);
  enterLevel(index + 1);
}

function finishJourney() {
  if (!state.completed.includes(LEVELS.length - 1)) state.completed.push(LEVELS.length - 1);
  state.score += 10000 + state.shards * 250;
  saveState(true);
  scene = 'win';
  setGameUi(false);
  const percentage = Math.round((state.shards / TOTAL_SHARDS) * 100);
  ui.winMessage.textContent = percentage === 100
    ? 'Every memory shard has returned. The whole keep blooms with light, and its history is complete.'
    : `The rescue is complete. ${TOTAL_SHARDS - state.shards} memory shard${TOTAL_SHARDS - state.shards === 1 ? '' : 's'} still wait in the keep for a future journey.`;
  ui.winStats.innerHTML = `
    <div><strong>${state.shards}/${TOTAL_SHARDS}</strong><span>Shards</span></div>
    <div><strong>${state.completed.length}/100</strong><span>Rooms</span></div>
    <div><strong>${formatTime(state.playTime)}</strong><span>Time</span></div>`;
  setOverlay(ui.win);
  sound.play('win');
  vibrate([50, 50, 80, 50, 140]);
}

function returnToTitle() {
  scene = 'menu';
  setOverlay(ui.main);
  setGameUi(false);
  ui.continueButton.disabled = !state.started;
  saveState(true);
}

function pauseGame() {
  if (scene !== 'playing') return;
  scene = 'paused';
  setGameUi(false);
  syncSettingsUi();
  setOverlay(ui.pause);
}

function resumeGame() {
  scene = 'playing';
  setOverlay(null);
  setGameUi(true);
  lastFrame = performance.now();
}

function togglePause() {
  if (scene === 'playing') pauseGame();
  else if (scene === 'paused') resumeGame();
}

function openPanel(panel, from = scene) {
  returnOverlay = from;
  scene = panel.id === 'map-overlay' ? 'map' : 'panel';
  setGameUi(false);
  if (panel === ui.map) buildMap();
  setOverlay(panel);
}

function closePanel() {
  if (returnOverlay === 'playing') {
    scene = 'playing';
    setOverlay(null);
    setGameUi(true);
  } else if (returnOverlay === 'paused') {
    scene = 'paused';
    setOverlay(ui.pause);
  } else {
    scene = 'menu';
    setOverlay(ui.main);
  }
  lastFrame = performance.now();
}

function buildMap() {
  ui.mapGrid.replaceChildren();
  LEVELS.forEach((level, index) => {
    const button = document.createElement('button');
    const cleared = state.completed.includes(index);
    const current = index === state.levelIndex;
    button.className = `map-room${cleared ? ' complete' : ''}${current ? ' current' : ''}`;
    button.style.gridColumn = String(level.mapX + 1);
    button.style.gridRow = String(level.mapY + 1);
    button.title = `Room ${index + 1}: ${level.title}`;
    button.setAttribute('aria-label', `Room ${index + 1}, ${level.title}${current ? ', current room' : cleared ? ', cleared' : ', unseen'}`);
    button.innerHTML = `<strong>${String(index + 1).padStart(3, '0')}</strong><span>${level.title}</span>`;
    button.disabled = !(cleared || current);
    if (cleared || current) {
      button.addEventListener('click', () => {
        if (index !== state.levelIndex) {
          state.inventory = { B: 0, R: 0, G: 0 };
          state.health = 3;
          enterLevel(index, { fresh: true });
          showToast(`Fast travelled to room ${index + 1}`);
        } else {
          closePanel();
        }
      });
    }
    ui.mapGrid.append(button);
  });
}

function updateSettings(key, value) {
  state.settings[key] = value;
  syncSettingsUi();
  saveState(true);
  if (key === 'audio' && value) sound.play('room');
}

function tileAt(tx, ty) {
  if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return '#';
  return tiles[ty]?.[tx] || ' ';
}

function isSolidTile(tile) {
  return tile === '#' || tile === '=' || tile === 'O' || 'brg'.includes(tile) || (tile === 'Q' && !gateOpen);
}

function tileRect(tx, ty) {
  return { x: tx * TILE, y: ty * TILE, w: TILE, h: TILE };
}

function nearbyTiles(entity, margin = 1) {
  const minX = clamp(Math.floor(entity.x / TILE) - margin, 0, COLS - 1);
  const maxX = clamp(Math.floor((entity.x + entity.w) / TILE) + margin, 0, COLS - 1);
  const minY = clamp(Math.floor(entity.y / TILE) - margin, 0, ROWS - 1);
  const maxY = clamp(Math.floor((entity.y + entity.h) / TILE) + margin, 0, ROWS - 1);
  const result = [];
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) result.push({ x, y, tile: tileAt(x, y) });
  }
  return result;
}

function resolveTileX(entity, direction) {
  for (const item of nearbyTiles(entity, 0)) {
    if (!isSolidTile(item.tile)) continue;
    const block = tileRect(item.x, item.y);
    if (!overlaps(entity, block)) continue;
    if (direction > 0) entity.x = block.x - entity.w;
    else if (direction < 0) entity.x = block.x + block.w;
    entity.vx = 0;
  }
}

function resolveTileY(entity, direction, allowSpring = false) {
  let landed = null;
  for (const item of nearbyTiles(entity, 0)) {
    if (!isSolidTile(item.tile)) continue;
    const block = tileRect(item.x, item.y);
    if (!overlaps(entity, block)) continue;
    if (direction > 0) {
      entity.y = block.y - entity.h;
      entity.vy = 0;
      landed = item.tile;
    } else if (direction < 0) {
      entity.y = block.y + block.h;
      entity.vy = Math.max(0, entity.vy);
    }
  }
  if (allowSpring && landed === 'O') {
    entity.vy = -710;
    if ('onGround' in entity) entity.onGround = false;
    sound.play('spring');
    vibrate(18);
    spawnBurst(entity.x + entity.w / 2, entity.y + entity.h, '#ffd35a', 8, 130);
  }
  return landed;
}

function rectangleHitsSolid(rect, ignoredCrate = null) {
  for (const item of nearbyTiles(rect, 0)) {
    if (isSolidTile(item.tile) && overlaps(rect, tileRect(item.x, item.y))) return true;
  }
  return crates.some((crate) => crate !== ignoredCrate && overlaps(rect, crate));
}

function tryPushCrate(crate, amount) {
  const candidate = { ...crate, x: crate.x + amount };
  if (rectangleHitsSolid(candidate, crate)) return false;
  crate.x = candidate.x;
  return true;
}

function movePlayerX(actor, amount) {
  if (!amount) return;
  actor.x += amount;
  resolveTileX(actor, Math.sign(amount));
  for (const crate of crates) {
    if (!overlaps(actor, crate)) continue;
    const overlapAmount = amount > 0
      ? actor.x + actor.w - crate.x
      : actor.x - (crate.x + crate.w);
    if (tryPushCrate(crate, overlapAmount)) {
      spawnBurst(crate.x + crate.w / 2, crate.y + crate.h, '#aab6d7', 2, 35);
    } else if (amount > 0) {
      actor.x = crate.x - actor.w;
      actor.vx = 0;
    } else {
      actor.x = crate.x + crate.w;
      actor.vx = 0;
    }
  }
}

function movePlayerY(actor, amount) {
  actor.y += amount;
  actor.onGround = false;
  const direction = Math.sign(amount);
  const landed = resolveTileY(actor, direction, true);
  if (landed && direction > 0 && actor.vy === 0) actor.onGround = true;

  for (const crate of crates) {
    if (!overlaps(actor, crate)) continue;
    if (direction > 0) {
      actor.y = crate.y - actor.h;
      actor.vy = 0;
      actor.onGround = true;
    } else if (direction < 0) {
      actor.y = crate.y + crate.h;
      actor.vy = 0;
    }
  }
}

function updateCrates(dt) {
  for (const crate of crates) {
    crate.vy = Math.min(crate.vy + 1150 * dt, 700);
    crate.y += crate.vy * dt;
    resolveTileY(crate, Math.sign(crate.vy), false);
  }
}

function inputAxis(slot) {
  const remote = remoteControls[slot - 1];
  const pad = input.gamepads[slot - 1];
  const p1 = slot === 1;
  const left = (p1 && (input.keys.has('ArrowLeft') || input.keys.has('KeyA') || input.touch.left)) ||
    (!p1 && input.keys.has('KeyJ')) || remote.left || pad.x < -0.25;
  const right = (p1 && (input.keys.has('ArrowRight') || input.keys.has('KeyD') || input.touch.right)) ||
    (!p1 && input.keys.has('KeyL')) || remote.right || pad.x > 0.25;
  const up = (p1 && (input.keys.has('ArrowUp') || input.keys.has('KeyW') || input.touch.up)) ||
    (!p1 && input.keys.has('KeyI')) || remote.up || pad.y < -0.25;
  const down = (p1 && (input.keys.has('ArrowDown') || input.keys.has('KeyS') || input.touch.down)) ||
    (!p1 && input.keys.has('KeyK')) || remote.down || pad.y > 0.25;
  return { x: Number(right) - Number(left), y: Number(down) - Number(up) };
}

function jumpIsHeld(slot) {
  const remote = remoteControls[slot - 1];
  const p1 = slot === 1;
  return (p1 && (input.keys.has('Space') || input.keys.has('KeyZ') || input.touch.jump)) ||
    (!p1 && (input.keys.has('KeyN') || input.keys.has('Comma'))) ||
    remote.a || remote.b || input.gamepads[slot - 1].jump;
}

function overlapsTileType(entity, type) {
  return nearbyTiles(entity, 0).some((item) => item.tile === type && overlaps(entity, tileRect(item.x, item.y)));
}

function updatePressureGate() {
  const plates = [];
  const gates = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (tiles[y][x] === 'P') plates.push(tileRect(x, y));
      if (tiles[y][x] === 'Q') gates.push(tileRect(x, y));
    }
  }
  const livePlayers = players.filter((actor) => !actor.dead);
  const plateActive = plates.some((plate) => livePlayers.some((actor) => overlaps(actor, expanded(plate, 2))) || crates.some((crate) => overlaps(crate, expanded(plate, 2))));
  const playerInsideGate = gates.some((gate) => livePlayers.some((actor) => overlaps(actor, gate)));
  gateOpen = plateActive || playerInsideGate;
  if (gateOpen && !gateWasOpen) {
    sound.play('gate');
    vibrate(22);
  }
  gateWasOpen = gateOpen;
}

function interactWithDoors(actor) {
  const reach = expanded(actor, 3);
  for (const item of nearbyTiles(reach, 0)) {
    if (!'brg'.includes(item.tile)) continue;
    if (!overlaps(reach, tileRect(item.x, item.y))) continue;
    const key = item.tile.toUpperCase();
    if (state.inventory[key] > 0) {
      state.inventory[key] -= 1;
      tiles[item.y][item.x] = ' ';
      state.score += 250;
      sound.play('door');
      vibrate([15, 35, 20]);
      spawnBurst((item.x + 0.5) * TILE, (item.y + 0.5) * TILE, KEY_STYLE[key].color, 14, 150);
    } else if (lockedToastTimer <= 0) {
      showToast(`${KEY_STYLE[key].name} key required`, 1.2);
      lockedToastTimer = 1.4;
    }
  }
}

function collectItems(actor) {
  for (const item of nearbyTiles(actor, 0)) {
    if (!overlaps(actor, tileRect(item.x, item.y))) continue;
    const tile = item.tile;
    if ('BRG'.includes(tile)) {
      state.inventory[tile] += 1;
      state.score += 300;
      tiles[item.y][item.x] = ' ';
      sound.play('key');
      vibrate(14);
      spawnBurst((item.x + 0.5) * TILE, (item.y + 0.5) * TILE, KEY_STYLE[tile].color, 12, 120);
      showToast(`${KEY_STYLE[tile].name} key collected`, 1.1);
    } else if (tile === '*') {
      if (!state.collectedShards.includes(state.levelIndex)) {
        state.collectedShards.push(state.levelIndex);
        state.collectedShards.sort((a, b) => a - b);
        state.shards = state.collectedShards.length;
        state.score += 500;
      }
      tiles[item.y][item.x] = ' ';
      sound.play('shard');
      vibrate([12, 25, 18]);
      spawnBurst((item.x + 0.5) * TILE, (item.y + 0.5) * TILE, '#dca8ff', 18, 180);
      saveState();
    } else if (tile === 'H') {
      state.health = Math.min(3, state.health + 1);
      state.score += 150;
      tiles[item.y][item.x] = ' ';
      sound.play('heart');
      spawnBurst((item.x + 0.5) * TILE, (item.y + 0.5) * TILE, '#ff6f96', 10, 100);
    } else if (tile === 'E' || tile === 'X') {
      const exitZone = expanded(tileRect(item.x, item.y), 18);
      const livePlayers = players.filter((candidate) => !candidate.dead);
      if (livePlayers.every((candidate) => overlaps(candidate, exitZone))) {
        completeRoom();
        return;
      }
      if (lockedToastTimer <= 0) {
        showToast('Both players must reach the clockwork door', 1.3);
        lockedToastTimer = 1.4;
      }
    }
  }
}

function updateEnemies(dt) {
  for (const enemy of enemies) {
    if (enemy.kind === 'M') {
      enemy.x = enemy.originX + Math.sin(worldTime * 1.35 + enemy.phase) * TILE * 1.65;
      enemy.y = enemy.originY + Math.abs(Math.sin(worldTime * 2.7 + enemy.phase)) * 2;
    } else if (enemy.kind === 'F') {
      enemy.x = enemy.originX + Math.sin(worldTime * 1.2 + enemy.phase) * TILE * 2.2;
      enemy.y = enemy.originY + Math.cos(worldTime * 2.1 + enemy.phase) * TILE * 0.8;
    } else {
      enemy.x = enemy.originX + Math.cos(worldTime * 1.1 + enemy.phase) * TILE * 1.35;
      enemy.y = enemy.originY + Math.sin(worldTime * 1.6 + enemy.phase) * TILE * 1.15;
    }
    for (const actor of players) {
      if (actor.invulnerable <= 0 && !actor.dead && overlaps(actor, enemy)) hitPlayer(actor);
    }
  }
}

function hitPlayer(actor) {
  if (actor.dead || actor.invulnerable > 0) return;
  if (!state.settings.assistMode) state.health -= 1;
  sound.play('hit');
  vibrate([35, 35, 55]);
  screenShake = state.settings.reducedMotion ? 0 : 0.35;
  spawnBurst(actor.x + actor.w / 2, actor.y + actor.h / 2, actor.slot === 1 ? '#55d8ff' : '#ff7f9d', 18, 200);
  actor.dead = true;
  actor.deathTimer = 0.58;
  actor.resetRoomOnRespawn = false;
  if (state.health <= 0) {
    state.health = 3;
    state.score = Math.max(0, state.score - 500);
    showToast('The keep restores your three hearts', 1.5);
    actor.resetRoomOnRespawn = true;
  }
}

function checkHazards(actor) {
  if (actor.y > WORLD_H + 80) {
    hitPlayer(actor);
    return;
  }
  for (const item of nearbyTiles(actor, 0)) {
    if ((item.tile === '^' || item.tile === '~') && overlaps(actor, tileRect(item.x, item.y))) {
      hitPlayer(actor);
      return;
    }
  }
}

function respawnPlayer(actor) {
  if (actor.resetRoomOnRespawn) {
    resetRoom('death');
    return;
  }
  const replacement = createPlayer(actor.slot);
  replacement.invulnerable = 1.25;
  const index = players.indexOf(actor);
  if (index >= 0) players[index] = replacement;
  showToast(`Player ${actor.slot} returns to the room`, 1.1);
}

function updatePlayer(actor, dt) {
  if (actor.dead) {
    actor.deathTimer -= dt;
    if (actor.deathTimer <= 0) respawnPlayer(actor);
    return;
  }

  const axis = inputAxis(actor.slot);
  const ladderContact = overlapsTileType(expanded(actor, -4), 'L');
  actor.jumpBuffer = Math.max(0, actor.jumpBuffer - dt);
  actor.coyote = actor.onGround ? 0.105 : Math.max(0, actor.coyote - dt);
  actor.invulnerable = Math.max(0, actor.invulnerable - dt);
  if (input.jumpQueued[actor.slot - 1] > 0) {
    actor.jumpBuffer = 0.13;
    input.jumpQueued[actor.slot - 1] = 0;
  }

  if (ladderContact && axis.y !== 0) actor.climbing = true;
  if (actor.climbing && !ladderContact) actor.climbing = false;

  if (actor.climbing) {
    actor.vy = approach(actor.vy, axis.y * 145, 950 * dt);
    actor.vx = approach(actor.vx, axis.x * 145, 900 * dt);
    if (actor.jumpBuffer > 0) {
      actor.climbing = false;
      actor.vy = -520;
      actor.vx += actor.facing * 80;
      actor.jumpBuffer = 0;
      sound.play('jump');
    }
  } else {
    const target = axis.x * 205;
    const acceleration = axis.x ? 1350 : 1750;
    actor.vx = approach(actor.vx, target, acceleration * dt);
    actor.vy = Math.min(actor.vy + 1100 * dt, 720);
    if (actor.jumpBuffer > 0 && actor.coyote > 0) {
      actor.vy = -550;
      actor.onGround = false;
      actor.coyote = 0;
      actor.jumpBuffer = 0;
      sound.play('jump');
      spawnBurst(actor.x + actor.w / 2, actor.y + actor.h, actor.slot === 1 ? '#55d8ff' : '#ff7f9d', 5, 70);
    }
    if (!jumpIsHeld(actor.slot) && actor.vy < -170) actor.vy += 1450 * dt;
  }

  if (axis.x !== 0) actor.facing = Math.sign(axis.x);
  actor.walkCycle += Math.abs(actor.vx) * dt * 0.055;

  movePlayerX(actor, actor.vx * dt);
  movePlayerY(actor, actor.vy * dt);
  interactWithDoors(actor);
  collectItems(actor);
  checkHazards(actor);
}

function spawnBurst(x, y, color, count, speed) {
  if (state.settings.reducedMotion) count = Math.min(3, count);
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
    const velocity = speed * (0.45 + Math.random() * 0.65);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - speed * 0.2,
      life: 0.45 + Math.random() * 0.55,
      maxLife: 1,
      color,
      size: 1.5 + Math.random() * 3
    });
  }
}

function updateParticles(dt) {
  for (const particle of particles) {
    particle.life -= dt;
    particle.vy += 240 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.985;
  }
  particles = particles.filter((particle) => particle.life > 0);
}

function pollGamepad() {
  const pads = [...(navigator.getGamepads?.() || [])].filter(Boolean);
  for (let index = 0; index < 2; index += 1) {
    const pad = pads[index];
    if (!pad) {
      input.gamepads[index] = { x: 0, y: 0, jump: false };
      gamepadJumpWasDown[index] = false;
      gamepadStartWasDown[index] = false;
      continue;
    }
    const jumpDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed);
    const startDown = Boolean(pad.buttons[9]?.pressed);
    input.gamepads[index] = {
      x: pad.axes[0] || (Number(pad.buttons[15]?.pressed) - Number(pad.buttons[14]?.pressed)),
      y: pad.axes[1] || (Number(pad.buttons[13]?.pressed) - Number(pad.buttons[12]?.pressed)),
      jump: jumpDown
    };
    if (jumpDown && !gamepadJumpWasDown[index]) input.jumpQueued[index] = 1;
    if (startDown && !gamepadStartWasDown[index]) togglePause();
    gamepadJumpWasDown[index] = jumpDown;
    gamepadStartWasDown[index] = startDown;
  }
}

function update(dt) {
  worldTime += dt;
  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) ui.banner.classList.remove('show');
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) ui.toast.classList.remove('show');
  }
  lockedToastTimer = Math.max(0, lockedToastTimer - dt);
  transitionFlash = Math.max(0, transitionFlash - dt);
  screenShake = Math.max(0, screenShake - dt);
  updateParticles(dt);
  pollGamepad();

  if (scene === 'playing') {
    state.playTime += dt;
    updateCrates(dt);
    for (const actor of [...players]) {
      if (!players.includes(actor) || scene !== 'playing') break;
      updatePlayer(actor, dt);
    }
    if (scene === 'playing') {
      updatePressureGate();
      updateEnemies(dt);
    }
    saveState();
  }
}

function roundedRect(x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function currentTheme() {
  return THEMES[clamp(currentLevel.chapter - 1, 0, THEMES.length - 1)];
}

function drawBackground(theme) {
  if (state.settings.retro) {
    ctx.fillStyle = '#071343';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#0b1c5a';
    for (let x = 0; x < VIEW_W; x += 128) ctx.fillRect(x, 90, 60, VIEW_H - 90);
    return;
  }

  const gradient = ctx.createLinearGradient(0, HUD_H, 0, VIEW_H);
  gradient.addColorStop(0, theme.top);
  gradient.addColorStop(1, theme.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const glow = ctx.createRadialGradient(VIEW_W * 0.52, 120, 20, VIEW_W * 0.52, 170, 420);
  glow.addColorStop(0, `${theme.haze}55`);
  glow.addColorStop(1, `${theme.haze}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);

  ctx.globalAlpha = 0.18;
  ctx.fillStyle = theme.edge;
  for (let i = 0; i < 6; i += 1) {
    const x = 60 + i * 180 + Math.sin(worldTime * 0.08 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, VIEW_H);
    ctx.lineTo(x, 210);
    ctx.arc(x + 58, 210, 58, Math.PI, 0);
    ctx.lineTo(x + 116, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (!state.settings.reducedMotion) {
    ctx.fillStyle = '#ffffff';
    for (const mote of dust) {
      const x = (mote.x + worldTime * mote.speed) % VIEW_W;
      const y = HUD_H + ((mote.y + Math.sin(worldTime * 0.3 + mote.phase) * 10) % (VIEW_H - HUD_H));
      ctx.globalAlpha = mote.alpha;
      ctx.fillRect(x, y, mote.size, mote.size);
    }
    ctx.globalAlpha = 1;
  }
}

function drawStone(x, y, theme, platform = false) {
  if (state.settings.retro) {
    ctx.fillStyle = platform ? '#f3f3f3' : '#3f5fde';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = platform ? '#d43838' : '#8ba0ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    return;
  }
  const gradient = ctx.createLinearGradient(x, y, x, y + TILE);
  gradient.addColorStop(0, platform ? theme.edge : theme.stone);
  gradient.addColorStop(1, platform ? theme.stone : theme.bottom);
  ctx.fillStyle = gradient;
  roundedRect(x + 1, y + 1, TILE - 2, TILE - 2, platform ? 5 : 3);
  ctx.fill();
  ctx.strokeStyle = `${theme.edge}66`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x + 5, y + 5, TILE - 10, 2);
  if (!platform) {
    ctx.fillStyle = 'rgba(0,0,0,0.17)';
    ctx.fillRect(x + TILE - 5, y + 5, 2, TILE - 10);
  }
}

function drawTile(tile, tx, ty, theme) {
  const x = tx * TILE;
  const y = HUD_H + ty * TILE;
  const pulse = 0.5 + Math.sin(worldTime * 3 + tx + ty) * 0.5;
  if (tile === '#') drawStone(x, y, theme, false);
  else if (tile === '=') drawStone(x, y, theme, true);
  else if (tile === '^') {
    ctx.fillStyle = state.settings.retro ? '#f3f3f3' : '#c8d2e5';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 11, y + TILE);
      ctx.lineTo(x + i * 11 + 6, y + 5);
      ctx.lineTo(x + i * 11 + 12, y + TILE);
      ctx.closePath();
      ctx.fill();
    }
  } else if (tile === '~') {
    ctx.fillStyle = state.settings.retro ? '#1682e5' : `rgba(61, 183, 224, ${0.55 + pulse * 0.18})`;
    ctx.fillRect(x, y + 7, TILE, TILE - 7);
    ctx.strokeStyle = '#8de9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 8 + Math.sin(worldTime * 4 + tx) * 2);
    ctx.quadraticCurveTo(x + 8, y + 3, x + 16, y + 8);
    ctx.quadraticCurveTo(x + 24, y + 13, x + 32, y + 8);
    ctx.stroke();
  } else if (tile === 'L') {
    ctx.strokeStyle = state.settings.retro ? '#4cd84c' : '#b88b52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 7, y);
    ctx.lineTo(x + 7, y + TILE);
    ctx.moveTo(x + 25, y);
    ctx.lineTo(x + 25, y + TILE);
    for (let rung = 5; rung < TILE; rung += 9) {
      ctx.moveTo(x + 7, y + rung);
      ctx.lineTo(x + 25, y + rung);
    }
    ctx.stroke();
  } else if (tile === 'O') {
    drawStone(x, y, theme, true);
    ctx.fillStyle = state.settings.retro ? '#ffdd32' : '#ffd35a';
    ctx.fillRect(x + 5, y + 5, 22, 7);
    ctx.strokeStyle = state.settings.retro ? '#d43838' : '#f0a142';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, y + 15);
    ctx.lineTo(x + 24, y + 22);
    ctx.lineTo(x + 8, y + 27);
    ctx.stroke();
  } else if (tile === 'P') {
    ctx.fillStyle = gateOpen ? '#78e3ac' : '#c6a45b';
    ctx.fillRect(x + 3, y + 25, 26, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + 7, y + 25, 18, 2);
  } else if (tile === 'Q') {
    if (!gateOpen) {
      ctx.fillStyle = state.settings.retro ? '#d43838' : '#8a97b8';
      for (let bar = 4; bar < TILE; bar += 8) ctx.fillRect(x + bar, y, 4, TILE);
      ctx.fillRect(x, y + 5, TILE, 4);
      ctx.fillRect(x, y + 23, TILE, 4);
    } else {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#78e3ac';
      ctx.fillRect(x + 2, y + 2, TILE - 4, 3);
      ctx.globalAlpha = 1;
    }
  } else if ('brg'.includes(tile)) {
    const key = tile.toUpperCase();
    const style = KEY_STYLE[key];
    ctx.save();
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = state.settings.retro ? 0 : 10;
    ctx.fillStyle = state.settings.retro ? style.color : `${style.color}dd`;
    roundedRect(x + 4, y + 2, TILE - 8, TILE - 2, state.settings.retro ? 0 : 8);
    ctx.fill();
    ctx.fillStyle = '#10162b';
    ctx.beginPath();
    ctx.arc(x + 16, y + 13, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 14, y + 17, 4, 12);
    ctx.restore();
  } else if ('BRG'.includes(tile)) {
    drawKey(x + 16, y + 16, tile, pulse);
  } else if (tile === '*') {
    ctx.save();
    ctx.translate(x + 16, y + 16);
    ctx.rotate(worldTime * 0.8);
    ctx.shadowColor = '#dca8ff';
    ctx.shadowBlur = state.settings.retro ? 0 : 14 + pulse * 8;
    ctx.fillStyle = state.settings.retro ? '#f3f3f3' : '#e7c7ff';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(6, -3);
    ctx.lineTo(10, 7);
    ctx.lineTo(0, 11);
    ctx.lineTo(-10, 7);
    ctx.lineTo(-6, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (tile === 'H') {
    ctx.save();
    ctx.translate(x + 16, y + 17);
    ctx.scale(1 + pulse * 0.05, 1 + pulse * 0.05);
    ctx.fillStyle = '#ff678d';
    ctx.shadowColor = '#ff5a7a';
    ctx.shadowBlur = state.settings.retro ? 0 : 10;
    drawHeart(0, 0, 0.72);
    ctx.restore();
  } else if (tile === 'E') {
    drawPortal(x, y, theme, false);
  } else if (tile === 'X') {
    drawPrincess(x, y, theme);
  }
}

function drawKey(x, y, key, pulse = 0) {
  const style = KEY_STYLE[key];
  ctx.save();
  ctx.translate(x, y + Math.sin(worldTime * 3 + x) * 2);
  ctx.rotate(-0.22);
  ctx.strokeStyle = style.color;
  ctx.lineWidth = 4;
  ctx.shadowColor = style.glow;
  ctx.shadowBlur = state.settings.retro ? 0 : 9 + pulse * 5;
  ctx.beginPath();
  ctx.arc(-5, -3, 6, 0, Math.PI * 2);
  ctx.moveTo(1, 1);
  ctx.lineTo(11, 11);
  ctx.lineTo(8, 14);
  ctx.moveTo(7, 7);
  ctx.lineTo(11, 3);
  ctx.stroke();
  ctx.restore();
}

function drawPortal(x, y, theme) {
  if (state.settings.retro) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x + 5, y + 2, 22, 30);
    ctx.strokeStyle = '#f3f3f3';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 5, y + 2, 22, 30);
    return;
  }
  const glow = ctx.createRadialGradient(x + 16, y + 17, 2, x + 16, y + 17, 24);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.3, theme.accent);
  glow.addColorStop(1, `${theme.accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(x - 8, y - 8, 48, 48);
  ctx.strokeStyle = theme.edge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 32);
  ctx.lineTo(x + 5, y + 14);
  ctx.arc(x + 16, y + 14, 11, Math.PI, 0);
  ctx.lineTo(x + 27, y + 32);
  ctx.stroke();
}

function drawPrincess(x, y, theme) {
  drawPortal(x, y, theme);
  ctx.save();
  ctx.translate(x + 16, y + 28);
  ctx.fillStyle = '#f4c7a4';
  ctx.beginPath();
  ctx.arc(0, -17, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff87e8';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(-9, 3);
  ctx.lineTo(9, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd35a';
  ctx.fillRect(-5, -25, 10, 3);
  ctx.fillRect(-6, -28, 3, 4);
  ctx.fillRect(3, -28, 3, 4);
  ctx.restore();
}

function drawHeart(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-15, -2, -13, -14, -5, -14);
  ctx.bezierCurveTo(0, -14, 3, -10, 5, -7);
  ctx.bezierCurveTo(7, -10, 10, -14, 15, -14);
  ctx.bezierCurveTo(23, -14, 25, -2, 0, 7);
  ctx.fill();
  ctx.restore();
}

function drawCrate(crate, theme) {
  const x = crate.x;
  const y = HUD_H + crate.y;
  if (state.settings.retro) {
    ctx.fillStyle = '#d47b38';
    ctx.fillRect(x, y, crate.w, crate.h);
    ctx.strokeStyle = '#f3f3f3';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, crate.w - 2, crate.h - 2);
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + crate.w - 3, y + crate.h - 3);
    ctx.moveTo(x + crate.w - 3, y + 3);
    ctx.lineTo(x + 3, y + crate.h - 3);
    ctx.stroke();
    return;
  }
  const gradient = ctx.createLinearGradient(x, y, x + crate.w, y + crate.h);
  gradient.addColorStop(0, '#c79a61');
  gradient.addColorStop(1, '#6d472f');
  ctx.fillStyle = gradient;
  roundedRect(x, y, crate.w, crate.h, 4);
  ctx.fill();
  ctx.strokeStyle = '#e0bd83';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 5);
  ctx.lineTo(x + crate.w - 5, y + crate.h - 5);
  ctx.moveTo(x + crate.w - 5, y + 5);
  ctx.lineTo(x + 5, y + crate.h - 5);
  ctx.strokeStyle = '#7a5134';
  ctx.stroke();
}

function drawEnemy(enemy, theme) {
  const x = enemy.x;
  const y = HUD_H + enemy.y;
  ctx.save();
  ctx.translate(x + enemy.w / 2, y + enemy.h / 2);
  if (state.settings.retro) {
    ctx.fillStyle = enemy.kind === 'M' ? '#f3f3f3' : enemy.kind === 'F' ? '#d43838' : '#ffdd32';
    ctx.fillRect(-enemy.w / 2, -enemy.h / 2, enemy.w, enemy.h);
    ctx.restore();
    return;
  }
  if (enemy.kind === 'M') {
    ctx.fillStyle = '#9cabc9';
    roundedRect(-9, -12, 18, 23, 6);
    ctx.fill();
    ctx.fillStyle = '#27314d';
    ctx.fillRect(-8, -5, 16, 4);
    ctx.fillStyle = '#ff5a7a';
    ctx.fillRect(-5, -4, 3, 2);
    ctx.fillRect(2, -4, 3, 2);
    ctx.strokeStyle = '#d8e2f4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(7, 3);
    ctx.lineTo(14, 10);
    ctx.stroke();
  } else if (enemy.kind === 'F') {
    const flap = Math.sin(worldTime * 10 + enemy.phase) * 5;
    ctx.fillStyle = '#8b71c9';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-13, -10 - flap, -16, 5);
    ctx.quadraticCurveTo(-8, 1, 0, 8);
    ctx.quadraticCurveTo(8, 1, 16, 5);
    ctx.quadraticCurveTo(13, -10 - flap, 0, 0);
    ctx.fill();
    ctx.fillStyle = '#ff6f96';
    ctx.fillRect(-4, 0, 3, 2);
    ctx.fillRect(2, 0, 3, 2);
  } else {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.25, theme.accent);
    glow.addColorStop(1, `${theme.accent}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(-20, -20, 40, 40);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(actor) {
  if (!actor || (actor.dead && Math.floor(actor.deathTimer * 20) % 2 === 0)) return;
  const x = actor.x + actor.w / 2;
  const y = HUD_H + actor.y + actor.h;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(actor.facing, 1);
  if (state.settings.retro) {
    ctx.fillStyle = '#f3f3f3';
    ctx.fillRect(-6, -28, 12, 10);
    ctx.fillStyle = actor.slot === 1 ? '#2e7bd4' : '#d43865';
    ctx.fillRect(-8, -18, 16, 13);
    ctx.fillStyle = '#ffdd32';
    ctx.fillRect(-7, -31, 14, 3);
    ctx.fillStyle = '#f3f3f3';
    ctx.fillRect(-7, -5, 5, 5);
    ctx.fillRect(2, -5, 5, 5);
    ctx.restore();
    return;
  }

  const step = actor.onGround ? Math.sin(actor.walkCycle) * 2.5 : 0;
  ctx.globalAlpha = actor.invulnerable > 0 && Math.floor(actor.invulnerable * 18) % 2 === 0 ? 0.35 : 1;
  ctx.fillStyle = actor.slot === 1 ? '#327fd7' : '#d94f78';
  ctx.beginPath();
  ctx.moveTo(-4, -20);
  ctx.quadraticCurveTo(-15 - Math.abs(actor.vx) * 0.025, -14, -12, -3);
  ctx.lineTo(4, -6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#18203a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-3, -8);
  ctx.lineTo(-5 + step, 0);
  ctx.moveTo(4, -8);
  ctx.lineTo(5 - step, 0);
  ctx.stroke();

  ctx.fillStyle = '#e8edf9';
  roundedRect(-8, -22, 16, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#f1c29e';
  ctx.beginPath();
  ctx.arc(0, -27, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#172039';
  ctx.fillRect(2, -28, 2, 2);

  ctx.fillStyle = '#ffd35a';
  ctx.beginPath();
  ctx.moveTo(-7, -34);
  ctx.lineTo(-4, -40);
  ctx.lineTo(0, -35);
  ctx.lineTo(4, -40);
  ctx.lineTo(7, -34);
  ctx.closePath();
  ctx.fill();

  ctx.scale(actor.facing, 1);
  ctx.fillStyle = actor.slot === 1 ? '#55d8ff' : '#ff7f9d';
  roundedRect(-10, -52, 20, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#07111f';
  ctx.font = '900 7px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`P${actor.slot}`, 0, -46.5);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, HUD_H + particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWorld(theme) {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const tile = tiles[y]?.[x];
      if (tile && tile !== ' ') drawTile(tile, x, y, theme);
    }
  }
  crates.forEach((crate) => drawCrate(crate, theme));
  enemies.forEach((enemy) => drawEnemy(enemy, theme));
  players.forEach((actor) => drawPlayer(actor));
  drawParticles();
}

function drawHud(theme) {
  if (state.settings.retro) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.strokeStyle = '#3f5fde';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, VIEW_W - 2, HUD_H - 2);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, VIEW_W, 0);
    gradient.addColorStop(0, 'rgba(5,8,20,0.98)');
    gradient.addColorStop(0.5, 'rgba(16,22,48,0.96)');
    gradient.addColorStop(1, 'rgba(5,8,20,0.98)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.fillStyle = `${theme.accent}55`;
    ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);
  }

  ctx.textBaseline = 'middle';
  ctx.fillStyle = state.settings.retro ? '#f3f3f3' : '#aeb8d9';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(`ROOM ${String(state.levelIndex + 1).padStart(3, '0')} / 100`, 18, 18);
  ctx.fillStyle = '#f5f7ff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(currentLevel.title, 18, 39);

  const keyStart = 385;
  ['B', 'R', 'G'].forEach((key, index) => {
    const x = keyStart + index * 72;
    drawKey(x, 29, key, 0);
    ctx.fillStyle = '#f3f5ff';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`×${state.inventory[key]}`, x + 18, 31);
  });

  ctx.fillStyle = '#ff668d';
  for (let i = 0; i < 3; i += 1) {
    ctx.globalAlpha = i < state.health ? 1 : 0.2;
    ctx.save();
    ctx.translate(655 + i * 27, 33);
    drawHeart(0, 0, 0.48);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#dca8ff';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText('✦', 765, 30);
  ctx.fillStyle = '#f3f5ff';
  ctx.font = '750 12px system-ui, sans-serif';
  ctx.fillText(`${state.shards}/${TOTAL_SHARDS}`, 785, 31);

  ctx.fillStyle = '#aeb8d9';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(state.playTime), 942, 21);
  ctx.fillStyle = '#f4f6ff';
  ctx.font = '800 12px ui-monospace, monospace';
  ctx.fillText(String(state.score).padStart(7, '0'), 942, 41);
  ctx.textAlign = 'left';
}

function render() {
  const theme = currentTheme();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(theme);

  ctx.save();
  if (screenShake > 0 && !state.settings.reducedMotion) {
    ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5);
  }
  drawWorld(theme);
  ctx.restore();
  drawHud(theme);

  if (scene === 'menu') {
    const veil = ctx.createLinearGradient(0, 0, VIEW_W, 0);
    veil.addColorStop(0, 'rgba(3,5,14,0.64)');
    veil.addColorStop(0.55, 'rgba(3,5,14,0.22)');
    veil.addColorStop(1, 'rgba(3,5,14,0.04)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (transitionFlash > 0 && !state.settings.reducedMotion) {
    ctx.globalAlpha = transitionFlash * 0.75;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    ctx.globalAlpha = 1;
  }
}

function frame(now) {
  const elapsed = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  accumulator += elapsed;
  const step = 1 / 120;
  let loops = 0;
  while (accumulator >= step && loops < 8) {
    update(step);
    accumulator -= step;
    loops += 1;
  }
  render();
  requestAnimationFrame(frame);
}

function bindControls() {
  $$('#touch-controls [data-control]').forEach((button) => {
    const control = button.dataset.control;
    const release = (event) => {
      const bound = pointerBindings.get(event.pointerId);
      if (bound) {
        input.touch[bound.control] = false;
        bound.button.classList.remove('pressed');
        pointerBindings.delete(event.pointerId);
      }
    };
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      sound.ensure();
      button.setPointerCapture(event.pointerId);
      pointerBindings.set(event.pointerId, { control, button });
      input.touch[control] = true;
      button.classList.add('pressed');
      if (control === 'jump') input.jumpQueued[0] = 1;
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  });

  window.addEventListener('keydown', (event) => {
    const handled = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyZ', 'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'KeyN', 'Comma'];
    if (handled.includes(event.code)) event.preventDefault();
    if (!event.repeat && (event.code === 'Space' || event.code === 'KeyZ')) input.jumpQueued[0] = 1;
    if (!event.repeat && (event.code === 'KeyN' || event.code === 'Comma')) {
      if (scene === 'playing') ensureSecondPlayer();
      input.jumpQueued[1] = 1;
    }
    if (!event.repeat && ['KeyI', 'KeyJ', 'KeyK', 'KeyL'].includes(event.code) && scene === 'playing') ensureSecondPlayer();
    if (!event.repeat && event.code === 'Escape') {
      if (scene === 'playing' || scene === 'paused') togglePause();
      else if (scene === 'map' || scene === 'panel') closePanel();
    }
    if (!event.repeat && event.code === 'KeyM' && (scene === 'playing' || scene === 'paused')) openPanel(ui.map, scene);
    if (!event.repeat && event.code === 'KeyR' && scene === 'playing') resetRoom('manual');
    if (!event.repeat && event.code === 'KeyV') {
      updateSettings('retro', !state.settings.retro);
      showToast(state.settings.retro ? '1986 palette enabled' : 'Modern lighting enabled');
    }
    input.keys.add(event.code);
  }, { passive: false });

  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    Object.keys(input.touch).forEach((key) => { input.touch[key] = false; });
    if (scene === 'playing') pauseGame();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && scene === 'playing') pauseGame();
  });
}

function bindUi() {
  $('#new-game-button').addEventListener('click', newJourney);
  ui.continueButton.addEventListener('click', continueJourney);
  $('#how-button').addEventListener('click', () => openPanel(ui.how, 'menu'));
  $('#classroom-button').addEventListener('click', () => openPanel(ui.classroom, 'menu'));
  $('#tv-play-button').addEventListener('click', () => openPairingPanel('menu'));
  $('#pair-button').addEventListener('click', () => openPairingPanel('playing'));
  $('#pause-button').addEventListener('click', pauseGame);
  $('#map-button').addEventListener('click', () => openPanel(ui.map, 'playing'));
  $('#resume-button').addEventListener('click', resumeGame);
  $('#restart-button').addEventListener('click', () => {
    resetRoom('manual');
    resumeGame();
  });
  $('#pause-map-button').addEventListener('click', () => openPanel(ui.map, 'paused'));
  $('#menu-button').addEventListener('click', returnToTitle);
  $('#replay-button').addEventListener('click', newJourney);
  $('#win-menu-button').addEventListener('click', returnToTitle);
  $('#toggle-era-button').addEventListener('click', () => {
    updateSettings('retro', !state.settings.retro);
    showToast(state.settings.retro ? '1986 palette enabled' : 'Modern lighting enabled');
  });
  ui.startCoopButton.addEventListener('click', () => startPairedGame(true));
  $('#start-solo-tv-button').addEventListener('click', () => startPairedGame(false));
  $('#copy-controller-link').addEventListener('click', async () => {
    const link = ensurePairing().controllerUrl();
    try {
      await navigator.clipboard.writeText(link);
      ui.pairMessage.textContent = 'Controller link copied';
    } catch {
      ui.pairMessage.textContent = link;
    }
  });
  $$('[data-close]').forEach((button) => button.addEventListener('click', closePanel));
  Object.entries(settingsInputs).forEach(([key, element]) => {
    element.addEventListener('change', () => updateSettings(key, element.checked));
  });
}

function initialiseDust() {
  const random = seededNoise(1986);
  dust = Array.from({ length: 45 }, () => ({
    x: random() * VIEW_W,
    y: random() * (VIEW_H - HUD_H),
    speed: 1.5 + random() * 4,
    phase: random() * Math.PI * 2,
    alpha: 0.08 + random() * 0.2,
    size: 0.6 + random() * 1.4
  }));
}

function initialise() {
  syncSettingsUi();
  initialiseDust();
  parseLevel(state.levelIndex);
  buildMap();
  bindControls();
  bindUi();
  ui.continueButton.disabled = !state.started;
  scene = 'menu';
  setOverlay(ui.main);
  setGameUi(false);
  document.body.dataset.gameReady = 'true';
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  requestAnimationFrame(frame);
}

initialise();
