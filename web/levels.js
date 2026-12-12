export const COLS = 30;
export const ROWS = 15;
export const TILE = 32;

const validTile = new Set(' #=^~OLCPQBRGbrg*MFWHEXS');

function paintLine(grid, x, y, length, tile) {
  for (let i = 0; i < length; i += 1) {
    const px = x + i;
    if (px > 0 && px < COLS - 1 && y > 0 && y < ROWS) grid[y][px] = tile;
  }
}

function paintColumn(grid, x, y, length, tile) {
  for (let i = 0; i < length; i += 1) {
    const py = y + i;
    if (x > 0 && x < COLS - 1 && py > 0 && py < ROWS) grid[py][x] = tile;
  }
}

function stage(spec = {}) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
  for (let x = 0; x < COLS; x += 1) {
    grid[0][x] = '#';
    grid[ROWS - 1][x] = '#';
  }
  for (let y = 0; y < ROWS; y += 1) {
    grid[y][0] = '#';
    grid[y][COLS - 1] = '#';
  }

  for (const [x, y, length, tile = '='] of spec.lines || []) paintLine(grid, x, y, length, tile);
  for (const [x, y, length, tile = '#'] of spec.columns || []) paintColumn(grid, x, y, length, tile);
  for (const [tile, x, y] of spec.tiles || []) {
    if (!validTile.has(tile)) throw new Error(`Unknown level tile: ${tile}`);
    grid[y][x] = tile;
  }

  const [sx, sy] = spec.spawn || [2, 13];
  grid[sy][sx] = 'S';
  if (spec.final) {
    const [fx, fy] = spec.final;
    grid[fy][fx] = 'X';
  } else {
    const [ex, ey] = spec.exit || [27, 13];
    grid[ey][ex] = 'E';
  }
  return grid.map((row) => row.join(''));
}

const room = (id, chapter, title, tip, mapX, mapY, map) => ({
  id,
  chapter,
  title,
  tip,
  mapX,
  mapY,
  map
});

const SIGNATURE_ROOMS = [
  room('foyer', 1, 'The Waking Foyer', 'Move, jump, collect the azure key, then touch its matching door.', 0, 0,
    stage({
      lines: [[7, 11, 5], [16, 9, 4], [22, 12, 3]],
      tiles: [['B', 10, 10], ['*', 18, 8], ['b', 23, 13]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('gallery', 1, 'Gallery of Leaps', 'Use a short tap for a low jump and hold for a higher arc.', 1, 0,
    stage({
      lines: [[5, 11, 4], [12, 9, 4], [19, 7, 4], [24, 11, 3], [9, 13, 3, '^'], [17, 13, 3, '^']],
      tiles: [['*', 20, 6], ['O', 5, 13], ['H', 14, 8]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('weights', 1, 'The Weight Room', 'Push the crate onto the brass plate to lift the portcullis.', 2, 0,
    stage({
      lines: [[8, 10, 5], [18, 9, 4]],
      columns: [[23, 8, 6, 'Q']],
      tiles: [['C', 7, 13], ['P', 17, 13], ['*', 20, 8]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('archive', 1, 'Azure Archive', 'Climb with ↑/↓ or W/S. The key waits above the locked stacks.', 3, 0,
    stage({
      lines: [[5, 11, 8], [15, 8, 8], [6, 5, 7]],
      columns: [[10, 5, 8, 'L'], [19, 8, 6, 'L']],
      tiles: [['B', 8, 4], ['b', 23, 13], ['*', 18, 7]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('patrol', 1, 'Hall of Sentinels', 'Sentinels follow fixed patrols. Wait for the safe rhythm.', 4, 0,
    stage({
      lines: [[6, 10, 5], [15, 8, 5], [22, 11, 4], [11, 13, 3, '^']],
      tiles: [['M', 8, 9], ['M', 18, 7], ['*', 23, 10], ['H', 16, 13]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('belfry', 1, 'The Midnight Belfry', 'Bats trace smooth loops. The spring reaches the high bell walk.', 5, 0,
    stage({
      lines: [[7, 9, 5], [16, 6, 6], [23, 10, 4]],
      tiles: [['O', 5, 13], ['F', 12, 7], ['F', 21, 5], ['*', 18, 5]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('cistern', 2, 'Flooded Cistern', 'Water resets the room. Cross by reading the platform spacing.', 5, 1,
    stage({
      lines: [[4, 12, 4], [10, 10, 4], [16, 8, 4], [22, 11, 4], [7, 13, 16, '~']],
      tiles: [['*', 18, 7], ['H', 12, 9]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('workshop', 2, 'Crimson Workshop', 'The red mechanism needs both leverage and a matching key.', 4, 1,
    stage({
      lines: [[8, 10, 5], [16, 7, 5], [22, 11, 4]],
      columns: [[24, 8, 6, 'Q']],
      tiles: [['C', 6, 13], ['P', 14, 13], ['R', 18, 6], ['r', 26, 13], ['*', 10, 9]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('glasshouse', 2, 'Moonlit Glasshouse', 'Wisps orbit their anchors; their glow reveals the timing.', 3, 1,
    stage({
      lines: [[5, 10, 5], [13, 7, 5], [21, 10, 5], [10, 13, 3, '^'], [18, 13, 3, '^']],
      tiles: [['W', 8, 8], ['W', 17, 5], ['*', 15, 6], ['H', 23, 9]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('twin-locks', 2, 'The Twin Locks', 'Keys are consumed when their doors open. Plan the order.', 2, 1,
    stage({
      lines: [[5, 10, 5], [12, 7, 5], [19, 10, 5]],
      tiles: [['B', 8, 9], ['b', 11, 13], ['R', 14, 6], ['r', 24, 13], ['*', 21, 9]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('library', 2, 'Suspended Library', 'Ladders, shelves and patrols turn the room into a route puzzle.', 1, 1,
    stage({
      lines: [[5, 11, 7], [14, 8, 6], [7, 5, 6], [22, 10, 5]],
      columns: [[9, 5, 8, 'L'], [17, 8, 6, 'L'], [24, 10, 4, 'L']],
      tiles: [['M', 16, 7], ['F', 12, 4], ['*', 8, 4]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('moonwell', 2, 'The Moonwell', 'Chain spring jumps; landing in the well costs a heart.', 0, 1,
    stage({
      lines: [[5, 11, 3], [10, 8, 4], [17, 6, 4], [23, 10, 4], [8, 13, 15, '~']],
      tiles: [['O', 5, 13], ['O', 14, 13], ['F', 19, 5], ['*', 18, 5]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('vault', 3, 'The Golden Vault', 'Gold doors guard the oldest route. The key is above the spikes.', 0, 2,
    stage({
      lines: [[6, 10, 5], [14, 7, 5], [22, 10, 4], [11, 13, 3, '^'], [19, 13, 3, '^']],
      tiles: [['G', 16, 6], ['g', 25, 13], ['*', 8, 9], ['O', 5, 13]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('gauntlet', 3, 'Sentinel Gauntlet', 'Coyote time allows a jump just after leaving an edge.', 1, 2,
    stage({
      lines: [[5, 10, 4], [11, 8, 4], [17, 10, 4], [23, 8, 4], [9, 13, 2, '^'], [15, 13, 2, '^'], [21, 13, 2, '^']],
      tiles: [['M', 7, 9], ['F', 14, 6], ['W', 20, 8], ['*', 24, 7]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('lift', 3, 'Clockwork Lift', 'Move the crate between plates to reopen the central shaft.', 2, 2,
    stage({
      lines: [[6, 11, 6], [15, 8, 6], [21, 5, 5]],
      columns: [[10, 7, 7, 'L'], [18, 6, 8, 'Q']],
      tiles: [['C', 6, 13], ['P', 13, 13], ['*', 23, 4], ['H', 17, 7]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('crown-road', 3, 'The Crown Road', 'Three colours, one route: gather before opening.', 3, 2,
    stage({
      lines: [[5, 10, 5], [12, 7, 5], [19, 10, 5]],
      tiles: [['B', 7, 9], ['R', 14, 6], ['G', 21, 9], ['b', 10, 13], ['r', 18, 13], ['g', 25, 13], ['*', 16, 13]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('antechamber', 3, 'Quiet Antechamber', 'A last calm room records your route before the rescue.', 4, 2,
    stage({
      lines: [[5, 11, 5], [12, 9, 5], [19, 7, 6], [23, 12, 4]],
      columns: [[14, 9, 5, 'L']],
      tiles: [['*', 21, 6], ['H', 14, 8]],
      spawn: [2, 13], exit: [27, 13]
    })),
  room('heart-gate', 3, 'The Heart Gate', 'The old throne road opens onto the deeper ninety-room keep.', 5, 2,
    stage({
      lines: [[6, 11, 5], [13, 8, 5], [21, 11, 5]],
      tiles: [['F', 10, 8], ['W', 18, 6], ['*', 15, 7], ['H', 23, 10]],
      spawn: [2, 13], exit: [27, 13]
    }))
];

const DISTRICTS = [
  'Dawn Bastion',
  'Azure Archive',
  'Verdigris Works',
  'Crimson Gallery',
  'Flooded Underkeep',
  'Moonlit Cloister',
  'Gilded Vaults',
  'Astral Belfry',
  'Clockwork Crown',
  'Heart of the Keep'
];

const NAME_PREFIXES = [
  'Whispering', 'Hidden', 'Fallen', 'Luminous', 'Clockwork',
  'Silent', 'Shifting', 'Moonbound', 'Royal', 'Last'
];

const NAME_NOUNS = [
  'Passage', 'Gallery', 'Stair', 'Crossing', 'Workshop',
  'Cistern', 'Library', 'Rampart', 'Vault', 'Chamber'
];

const GENERATED_TIPS = [
  'Read the stepping rhythm before committing to the crossing.',
  'A matching key is always reachable before its lock.',
  'Push the crate steadily; the gate listens to the brass plate.',
  'Ladders create a vertical route around the central obstruction.',
  'Enemy patterns repeat. Patience is a valid move.',
  'The crimson mechanism rewards a controlled spring jump.',
  'Water is a reset, not a dead end; use the raised stones.',
  'Gold locks mark the oldest and most demanding route.',
  'Two locks consume two keys—collect in the order you meet them.',
  'Combine movement, timing and machinery to reach the far arch.'
];

function generatedStage(roomNumber) {
  const template = roomNumber % 10;
  const tier = Math.floor((roomNumber - 1) / 10) + 1;
  const drift = (roomNumber * 7) % 3;
  const commonEnemy = tier >= 5 ? [['F', 19 + (drift % 2), 6]] : [];

  if (roomNumber === 100) {
    return stage({
      lines: [[5, 11, 5], [12, 8, 5], [19, 5, 6], [22, 11, 4], [10, 13, 2, '^'], [17, 13, 2, '^']],
      tiles: [['O', 4, 13], ['M', 8, 10], ['F', 15, 6], ['W', 22, 4], ['*', 21, 4], ['H', 24, 10]],
      spawn: [2, 13], final: [27, 13]
    });
  }

  switch (template) {
    case 0:
      return stage({
        lines: [[5, 11, 4], [11, 9 - drift, 4], [17, 7 + drift, 4], [23, 10, 4], [9, 13, 2, '^'], [15, 13, 2, '^'], [21, 13, 2, '^']],
        tiles: [['O', 4, 13], ['*', 18, 6 + drift], ...commonEnemy],
        spawn: [2, 13], exit: [27, 13]
      });
    case 1:
      return stage({
        lines: [[6, 10 - drift, 5], [14, 7 + drift, 5], [21, 10, 4]],
        tiles: [['B', 8, 9 - drift], ['b', 24, 13], ['*', 16, 6 + drift], ...(tier >= 4 ? [['M', 22, 9]] : [])],
        spawn: [2, 13], exit: [27, 13]
      });
    case 2:
      return stage({
        lines: [[7, 10, 5], [15, 8, 5]],
        columns: [[22, 8, 6, 'Q']],
        tiles: [['C', 5 + drift, 13], ['P', 14 + drift, 13], ['*', 17, 7], ...commonEnemy],
        spawn: [2, 13], exit: [27, 13]
      });
    case 3:
      return stage({
        lines: [[5, 11, 7], [14, 8, 7], [7, 5, 6], [22, 11, 5]],
        columns: [[9, 5, 8, 'L'], [17, 8, 6, 'L']],
        tiles: [['*', 9 + drift, 4], ...(tier >= 3 ? [['M', 16, 7]] : []), ...commonEnemy],
        spawn: [2, 13], exit: [27, 13]
      });
    case 4:
      return stage({
        lines: [[5, 10, 5], [13, 7, 5], [21, 10, 5], [10, 13, 3, '^'], [18, 13, 3, '^']],
        tiles: [['M', 7, 9], ['F', 15, 5], ...(tier >= 6 ? [['W', 23, 8]] : []), ['*', 15 + drift, 6]],
        spawn: [2, 13], exit: [27, 13]
      });
    case 5:
      return stage({
        lines: [[6, 11, 5], [14, 7, 6], [22, 10, 4]],
        tiles: [['O', 5, 13], ['R', 16 + drift, 6], ['r', 24, 13], ['*', 9, 10], ...commonEnemy],
        spawn: [2, 13], exit: [27, 13]
      });
    case 6:
      return stage({
        lines: [[4, 11, 4], [10, 9, 4], [16, 7, 4], [22, 10, 4], [8, 13, 14, '~']],
        tiles: [['O', 5, 13], ['*', 18, 6], ...(tier >= 5 ? [['F', 14, 7]] : [])],
        spawn: [2, 13], exit: [27, 13]
      });
    case 7:
      return stage({
        lines: [[6, 10, 5], [14, 7 - (drift % 2), 5], [22, 10, 4], [11, 13, 3, '^'], [19, 13, 3, '^']],
        tiles: [['O', 5, 13], ['G', 16, 6 - (drift % 2)], ['g', 25, 13], ['*', 8, 9], ...commonEnemy],
        spawn: [2, 13], exit: [27, 13]
      });
    case 8:
      return stage({
        lines: [[5, 10, 4], [12, 7, 5], [19, 10, 4]],
        tiles: [['B', 7, 9], ['b', 10, 13], ['R', 14, 6], ['r', 24, 13], ['*', 20, 9], ...(tier >= 7 ? [['W', 17, 8]] : [])],
        spawn: [2, 13], exit: [27, 13]
      });
    default:
      return stage({
        lines: [[6, 11, 5], [14, 8, 5], [21, 6, 5], [11, 13, 2, '^'], [19, 13, 2, '^']],
        columns: [[23, 8, 6, 'Q']],
        tiles: [['C', 5, 13], ['P', 13, 13], ['M', 8, 10], ['W', 17, 6], ['*', 23, 5]],
        spawn: [2, 13], exit: [27, 13]
      });
  }
}

const GENERATED_ROOMS = Array.from({ length: 82 }, (_, offset) => {
  const roomNumber = offset + 19;
  const template = roomNumber % 10;
  const chapter = Math.floor((roomNumber - 1) / 10) + 1;
  const district = DISTRICTS[chapter - 1];
  const title = roomNumber === 100
    ? 'Princess Mira’s Chamber'
    : `${NAME_PREFIXES[(roomNumber * 3) % NAME_PREFIXES.length]} ${NAME_NOUNS[(roomNumber * 7) % NAME_NOUNS.length]}`;
  return room(
    `room-${String(roomNumber).padStart(3, '0')}`,
    chapter,
    title,
    roomNumber === 100 ? 'Reach Princess Mira. Every recovered shard brightens the ending.' : GENERATED_TIPS[template],
    0,
    0,
    generatedStage(roomNumber)
  );
});

export const LEVELS = [...SIGNATURE_ROOMS, ...GENERATED_ROOMS].map((level, index) => {
  const mapY = Math.floor(index / 10);
  const localX = index % 10;
  return {
    ...level,
    chapter: mapY + 1,
    district: DISTRICTS[mapY],
    mapX: mapY % 2 === 0 ? localX : 9 - localX,
    mapY
  };
});

export const TOTAL_SHARDS = LEVELS.reduce(
  (total, level) => total + level.map.reduce((n, row) => n + [...row].filter((tile) => tile === '*').length, 0),
  0
);

export const TILE_SET = validTile;

export const KEY_STYLE = Object.freeze({
  B: { name: 'Azure', color: '#55D8FF', glow: '#7CE6FF' },
  R: { name: 'Crimson', color: '#FF5A7A', glow: '#FF8DA2' },
  G: { name: 'Gold', color: '#FFD35A', glow: '#FFE895' }
});
