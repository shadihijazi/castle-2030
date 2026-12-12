export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  if (value > target) return Math.max(value - amount, target);
  return target;
}

export function overlaps(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

export function expanded(rect, amount) {
  return {
    x: rect.x - amount,
    y: rect.y - amount,
    w: rect.w + amount * 2,
    h: rect.h + amount * 2
  };
}

export function seededNoise(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_SETTINGS = Object.freeze({
  audio: true,
  haptics: true,
  reducedMotion: false,
  highContrast: false,
  retro: false,
  assistMode: false
});

export function freshSave() {
  return {
    schema: 1,
    started: false,
    levelIndex: 0,
    inventory: { B: 0, R: 0, G: 0 },
    shards: 0,
    score: 0,
    health: 3,
    completed: [],
    collectedShards: [],
    playTime: 0,
    settings: { ...DEFAULT_SETTINGS }
  };
}

export function migrateSave(candidate) {
  const base = freshSave();
  if (!candidate || typeof candidate !== 'object') return base;
  return {
    ...base,
    ...candidate,
    schema: 1,
    levelIndex: Number.isInteger(candidate.levelIndex) ? Math.max(0, candidate.levelIndex) : 0,
    inventory: {
      B: Math.max(0, Number(candidate.inventory?.B) || 0),
      R: Math.max(0, Number(candidate.inventory?.R) || 0),
      G: Math.max(0, Number(candidate.inventory?.G) || 0)
    },
    completed: Array.isArray(candidate.completed)
      ? [...new Set(candidate.completed.filter(Number.isInteger))]
      : [],
    collectedShards: Array.isArray(candidate.collectedShards)
      ? [...new Set(candidate.collectedShards.filter(Number.isInteger))]
      : [],
    settings: { ...DEFAULT_SETTINGS, ...(candidate.settings || {}) }
  };
}

export function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
