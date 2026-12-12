import peerjs from 'peerjs';
import QRCode from 'qrcode';
import {
  blankControls,
  chooseAvailableSlot,
  createRoomCode,
  parseControllerMessage,
  peerIdForRoom
} from './remote-protocol.js';

const { Peer } = peerjs;

export class TvPairing {
  constructor({ onInput, onSlotChange, onStatus, onAction } = {}) {
    this.onInput = onInput || (() => {});
    this.onSlotChange = onSlotChange || (() => {});
    this.onStatus = onStatus || (() => {});
    this.onAction = onAction || (() => {});
    this.room = createRoomCode();
    this.peer = null;
    this.started = false;
    this.ready = false;
    this.connections = new Map();
    this.slots = new Map();
    this.controls = [blankControls(), blankControls()];
    this.lastSequence = [0, 0];
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.onStatus({ state: 'connecting', message: 'Opening the castle gate…', room: this.room });
    this.openPeer();
  }

  openPeer() {
    this.peer = new Peer(peerIdForRoom(this.room), { debug: 0 });
    this.peer.on('open', () => {
      this.ready = true;
      this.onStatus({ state: 'ready', message: 'Ready for two controllers', room: this.room });
    });
    this.peer.on('connection', (connection) => this.attachConnection(connection));
    this.peer.on('disconnected', () => {
      this.ready = false;
      this.onStatus({ state: 'reconnecting', message: 'Reopening the connection…', room: this.room });
      window.setTimeout(() => {
        if (this.peer && !this.peer.destroyed) this.peer.reconnect();
      }, 900);
    });
    this.peer.on('error', (error) => {
      if (error?.type === 'unavailable-id') {
        this.peer.destroy();
        this.room = createRoomCode();
        this.onStatus({ state: 'connecting', message: 'Choosing a new room code…', room: this.room });
        window.setTimeout(() => this.openPeer(), 150);
        return;
      }
      this.onStatus({
        state: 'error',
        message: 'Pairing is unavailable. Check that this TV is online.',
        room: this.room,
        error
      });
    });
  }

  attachConnection(connection) {
    this.connections.set(connection.peer, connection);
    connection.on('data', (rawMessage) => this.handleMessage(connection, rawMessage));
    connection.on('close', () => this.releaseConnection(connection));
    connection.on('error', () => this.releaseConnection(connection));
  }

  handleMessage(connection, rawMessage) {
    const message = parseControllerMessage(rawMessage);
    if (!message) return;

    if (message.type === 'hello') {
      const existingSlot = connection.__castleSlot;
      if (existingSlot) {
        connection.send({ type: 'assigned', slot: existingSlot, room: this.room });
        return;
      }
      const slot = chooseAvailableSlot(message.requestedSlot, this.slots.keys());
      if (!slot) {
        connection.send({ type: 'rejected', reason: 'Both controller places are already occupied.' });
        window.setTimeout(() => connection.close(), 180);
        return;
      }
      connection.__castleSlot = slot;
      connection.__castleName = message.name;
      this.slots.set(slot, connection);
      this.controls[slot - 1] = blankControls();
      this.lastSequence[slot - 1] = 0;
      connection.send({ type: 'assigned', slot, room: this.room });
      this.onSlotChange(slot, true, message.name);
      return;
    }

    if (message.type === 'ping') {
      connection.send({ type: 'pong', at: message.at });
      return;
    }

    const slot = connection.__castleSlot;
    if (!slot || message.type !== 'input') return;
    if (message.sequence < this.lastSequence[slot - 1]) return;
    this.lastSequence[slot - 1] = message.sequence;
    const previous = this.controls[slot - 1];
    this.controls[slot - 1] = message.controls;
    this.onInput(slot, message.controls, previous);
    for (const action of ['start', 'select', 'x', 'y', 'l', 'r']) {
      if (message.controls[action] && !previous[action]) this.onAction(slot, action);
    }
  }

  releaseConnection(connection) {
    this.connections.delete(connection.peer);
    const slot = connection.__castleSlot;
    if (!slot || this.slots.get(slot) !== connection) return;
    this.slots.delete(slot);
    const previous = this.controls[slot - 1];
    this.controls[slot - 1] = blankControls();
    this.onInput(slot, this.controls[slot - 1], previous);
    this.onSlotChange(slot, false, connection.__castleName || 'Phone controller');
  }

  controllerUrl(requestedSlot = null) {
    const base = new URL('./controller.html', window.location.href);
    base.searchParams.set('room', this.room);
    if (requestedSlot) base.searchParams.set('player', String(requestedSlot));
    return base.toString();
  }

  async qrDataUrl() {
    return QRCode.toDataURL(this.controllerUrl(), {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 420,
      color: { dark: '#08112b', light: '#f4f6ff' }
    });
  }

  connectedSlots() {
    return [...this.slots.keys()].sort();
  }

  close() {
    for (const connection of this.connections.values()) connection.close();
    this.connections.clear();
    this.slots.clear();
    if (this.peer && !this.peer.destroyed) this.peer.destroy();
    this.peer = null;
    this.ready = false;
    this.started = false;
  }
}
