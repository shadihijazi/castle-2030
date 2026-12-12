import assert from 'node:assert/strict';
import {
  blankControls,
  chooseAvailableSlot,
  createControllerPeerId,
  createRoomCode,
  parseControllerMessage,
  peerIdForRoom,
  sanitiseControls
} from '../web/remote-protocol.js';

const code = createRoomCode(() => 0);
assert.equal(code, '222222');
assert.equal(peerIdForRoom('A2BC9Z'), 'castle-2030-a2bc9z');
assert.equal(createControllerPeerId(() => 0), 'castle-2030-controller-2222222222222222');
assert.match(createControllerPeerId(), /^castle-2030-controller-[2-9a-hjkmnp-z]{16}$/);
assert.deepEqual(blankControls(), {
  left: false, right: false, up: false, down: false,
  a: false, b: false, x: false, y: false,
  l: false, r: false, start: false, select: false
});
assert.deepEqual(sanitiseControls({ left: true, a: 1, madeUp: true }), {
  left: true, right: false, up: false, down: false,
  a: false, b: false, x: false, y: false,
  l: false, r: false, start: false, select: false
});
assert.deepEqual(parseControllerMessage({ type: 'hello', requestedSlot: 2, name: 'Nour' }), {
  type: 'hello', requestedSlot: 2, name: 'Nour'
});
assert.equal(parseControllerMessage({ type: 'unknown' }), null);
assert.equal(chooseAvailableSlot(2, [1]), 2);
assert.equal(chooseAvailableSlot(1, [1]), 2);
assert.equal(chooseAvailableSlot(null, [1, 2]), null);

console.log('✓ Remote-controller protocol validation passed.');
