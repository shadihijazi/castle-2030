export const ROOM_PREFIX = 'castle-2030-';

export const CONTROL_NAMES = Object.freeze([
  'left', 'right', 'up', 'down',
  'a', 'b', 'x', 'y',
  'l', 'r', 'start', 'select'
]);

const CONTROL_SET = new Set(CONTROL_NAMES);

export function createRoomCode(random = Math.random) {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let index = 0; index < 6; index += 1) {
    code += alphabet[Math.floor(random() * alphabet.length) % alphabet.length];
  }
  return code;
}

export function peerIdForRoom(code) {
  return `${ROOM_PREFIX}${String(code || '').trim().toLowerCase()}`;
}

export function createControllerPeerId(random = Math.random) {
  const alphabet = '23456789abcdefghjkmnpqrstuvwxyz';
  let token = '';
  for (let index = 0; index < 16; index += 1) {
    token += alphabet[Math.floor(random() * alphabet.length) % alphabet.length];
  }
  return `${ROOM_PREFIX}controller-${token}`;
}

export function blankControls() {
  return Object.fromEntries(CONTROL_NAMES.map((name) => [name, false]));
}

export function sanitiseControls(candidate) {
  const controls = blankControls();
  if (!candidate || typeof candidate !== 'object') return controls;
  for (const [name, value] of Object.entries(candidate)) {
    if (CONTROL_SET.has(name)) controls[name] = value === true;
  }
  return controls;
}

export function normalisePlayerSlot(value) {
  const slot = Number(value);
  return slot === 1 || slot === 2 ? slot : null;
}

export function parseControllerMessage(message) {
  if (!message || typeof message !== 'object') return null;
  if (message.type === 'hello') {
    return {
      type: 'hello',
      requestedSlot: normalisePlayerSlot(message.requestedSlot),
      name: String(message.name || 'Phone controller').slice(0, 32)
    };
  }
  if (message.type === 'input') {
    return {
      type: 'input',
      sequence: Math.max(0, Number(message.sequence) || 0),
      controls: sanitiseControls(message.controls)
    };
  }
  if (message.type === 'ping') return { type: 'ping', at: Number(message.at) || 0 };
  return null;
}

export function chooseAvailableSlot(requestedSlot, occupiedSlots) {
  const occupied = new Set(occupiedSlots);
  if (requestedSlot && !occupied.has(requestedSlot)) return requestedSlot;
  if (!occupied.has(1)) return 1;
  if (!occupied.has(2)) return 2;
  return null;
}
