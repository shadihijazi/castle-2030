import { Peer } from 'peerjs';
import {
  blankControls,
  createControllerPeerId,
  normalisePlayerSlot,
  peerIdForRoom
} from './remote-protocol.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const params = new URLSearchParams(window.location.search);

let room = String(params.get('room') || '').trim().toUpperCase();
let requestedSlot = normalisePlayerSlot(params.get('player'));
let peer = null;
let connection = null;
let sequence = 0;
let controls = blankControls();
let assignedSlot = null;
let reconnectTimer = null;
let wakeLock = null;
const activePointers = new Map();

function setStatus(state, message) {
  const pill = $('#connection-pill');
  pill.classList.toggle('online', state === 'online');
  pill.classList.toggle('error', state === 'error');
  $('#connection-text').textContent = message;
}

function showController() {
  $('#join-panel').classList.add('hidden');
  $('#gamepad').classList.remove('hidden');
  $('#room-label').textContent = `ROOM ${room}`;
  requestImmersive();
}

function showJoin(message = '') {
  $('#gamepad').classList.add('hidden');
  $('#join-panel').classList.remove('hidden');
  $('#room-input').value = room;
  $('#join-error').textContent = message;
}

async function requestImmersive() {
  document.documentElement.requestFullscreen?.().catch(() => {});
  screen.orientation?.lock?.('landscape').catch(() => {});
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {}
}

function sendInput() {
  if (!connection?.open) return;
  sequence += 1;
  connection.send({ type: 'input', sequence, controls });
}

function setControl(name, pressed) {
  if (!(name in controls) || controls[name] === pressed) return;
  controls = { ...controls, [name]: pressed };
  sendInput();
  if (pressed && navigator.vibrate) navigator.vibrate(8);
}

function releaseAll() {
  activePointers.clear();
  controls = blankControls();
  $$('.pad-button').forEach((button) => button.classList.remove('pressed'));
  sendInput();
}

function connect() {
  if (!/^[2-9A-HJ-NP-Z]{6}$/.test(room)) {
    showJoin('Use the six-character code shown on the TV.');
    return;
  }
  showController();
  setStatus('connecting', 'Connecting');
  if (peer && !peer.destroyed) peer.destroy();
  // An explicit random ID avoids a separate anonymous-ID request to the
  // signalling service, which is less reliable in some TV/mobile browsers.
  peer = new Peer(createControllerPeerId(), { debug: 0 });
  peer.on('open', () => openDataConnection());
  peer.on('error', () => {
    setStatus('error', 'Connection lost');
    scheduleReconnect();
  });
  peer.on('disconnected', scheduleReconnect);
}

function openDataConnection() {
  connection = peer.connect(peerIdForRoom(room), { reliable: true, serialization: 'json' });
  connection.on('open', () => {
    setStatus('connecting', 'Pairing');
    connection.send({
      type: 'hello',
      requestedSlot,
      name: navigator.userAgent.includes('Mobile') ? 'Phone controller' : 'Web controller'
    });
  });
  connection.on('data', handleHostMessage);
  connection.on('close', () => {
    setStatus('error', 'Reconnecting');
    assignedSlot = null;
    releaseAll();
    scheduleReconnect();
  });
  connection.on('error', scheduleReconnect);
}

function handleHostMessage(message) {
  if (!message || typeof message !== 'object') return;
  if (message.type === 'assigned') {
    assignedSlot = normalisePlayerSlot(message.slot);
    requestedSlot = assignedSlot;
    setStatus('online', 'Connected');
    $('#player-badge').textContent = `P${assignedSlot}`;
    document.body.classList.toggle('player-two', assignedSlot === 2);
    sendInput();
  } else if (message.type === 'rejected') {
    setStatus('error', 'No free place');
    showJoin(message.reason || 'Both controller places are occupied.');
    peer?.destroy();
  }
}

function scheduleReconnect() {
  window.clearTimeout(reconnectTimer);
  if (!room) return;
  reconnectTimer = window.setTimeout(connect, 1200);
}

function bindButtons() {
  $$('.pad-button[data-control]').forEach((button) => {
    const name = button.dataset.control;
    const release = (event) => {
      const control = activePointers.get(event.pointerId);
      if (!control) return;
      activePointers.delete(event.pointerId);
      button.classList.remove('pressed');
      setControl(control, false);
    };
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      activePointers.set(event.pointerId, name);
      button.classList.add('pressed');
      setControl(name, true);
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  });
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });
  document.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });
}

function bindJoin() {
  $('#room-input').addEventListener('input', (event) => {
    event.target.value = event.target.value.toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, '').slice(0, 6);
  });
  $('#join-button').addEventListener('click', () => {
    room = $('#room-input').value.trim().toUpperCase();
    requestedSlot = normalisePlayerSlot($('input[name="player"]:checked')?.value);
    const url = new URL(window.location.href);
    url.searchParams.set('room', room);
    if (requestedSlot) url.searchParams.set('player', String(requestedSlot));
    else url.searchParams.delete('player');
    history.replaceState(null, '', url);
    $('#join-error').textContent = '';
    connect();
  });
}

function initialise() {
  bindButtons();
  bindJoin();
  if (room) connect();
  else showJoin();
  window.setInterval(() => {
    if (connection?.open) connection.send({ type: 'ping', at: Date.now() });
  }, 5000);
  window.addEventListener('pagehide', () => {
    releaseAll();
    peer?.destroy();
    wakeLock?.release?.().catch(() => {});
  });
  document.body.dataset.controllerReady = 'true';
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

initialise();
