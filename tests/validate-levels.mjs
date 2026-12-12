import assert from 'node:assert/strict';
import { LEVELS, COLS, ROWS, TOTAL_SHARDS, TILE_SET } from '../web/levels.js';
import { freshSave, migrateSave, overlaps, approach, formatTime } from '../web/core.js';

assert.equal(LEVELS.length, 100, 'Campaign must contain exactly 100 rooms');
assert.equal(TOTAL_SHARDS, 100, 'Each room must contain exactly one memory shard');
assert.equal(new Set(LEVELS.map((level) => level.id)).size, 100, 'Every room id must be unique');

const coordinates = new Set();
const allowed = new Set([...TILE_SET, 'S', 'E', 'X']);

for (const [index, level] of LEVELS.entries()) {
  const label = `Room ${index + 1} (${level.id})`;
  assert.equal(level.map.length, ROWS, `${label} must have ${ROWS} rows`);
  assert.equal(level.chapter, Math.floor(index / 10) + 1, `${label} has wrong district number`);
  assert.ok(level.mapX >= 0 && level.mapX < 10, `${label} mapX must be in 0..9`);
  assert.ok(level.mapY >= 0 && level.mapY < 10, `${label} mapY must be in 0..9`);
  assert.ok(!coordinates.has(`${level.mapX},${level.mapY}`), `${label} duplicates a map coordinate`);
  coordinates.add(`${level.mapX},${level.mapY}`);

  const joined = level.map.join('');
  for (const [rowIndex, row] of level.map.entries()) {
    assert.equal(row.length, COLS, `${label}, row ${rowIndex} must have ${COLS} columns`);
    for (const tile of row) assert.ok(allowed.has(tile), `${label} contains unknown tile ${JSON.stringify(tile)}`);
  }

  assert.equal([...joined].filter((tile) => tile === 'S').length, 1, `${label} needs one spawn`);
  assert.equal([...joined].filter((tile) => tile === '*').length, 1, `${label} needs one shard`);
  if (index === LEVELS.length - 1) {
    assert.equal([...joined].filter((tile) => tile === 'X').length, 1, `${label} needs the final rescue target`);
    assert.equal([...joined].filter((tile) => tile === 'E').length, 0, `${label} must not contain a normal exit`);
  } else {
    assert.equal([...joined].filter((tile) => tile === 'E').length, 1, `${label} needs one exit`);
    assert.equal([...joined].filter((tile) => tile === 'X').length, 0, `${label} must not contain the final target`);
  }

  for (const key of ['B', 'R', 'G']) {
    const keys = [...joined].filter((tile) => tile === key).length;
    const doors = [...joined].filter((tile) => tile === key.toLowerCase()).length;
    assert.ok(keys >= doors, `${label} has more ${key} doors than ${key} keys`);
  }

  const gates = [...joined].filter((tile) => tile === 'Q').length;
  if (gates) {
    assert.ok(joined.includes('P'), `${label} has a gate but no pressure plate`);
    assert.ok(joined.includes('C'), `${label} has a gate but no pushable crate`);
  }

  assert.ok(/^#{30}$/.test(level.map[0]), `${label} needs a sealed ceiling`);
  assert.ok(/^#{30}$/.test(level.map[ROWS - 1]), `${label} needs a solid floor`);
}

assert.equal(coordinates.size, 100, 'The automap must fill a unique 10×10 grid');
assert.deepEqual([LEVELS[0].mapX, LEVELS[0].mapY], [0, 0]);
assert.deepEqual([LEVELS[99].mapX, LEVELS[99].mapY], [0, 9]);

const base = freshSave();
assert.equal(base.health, 3);
assert.deepEqual(base.inventory, { B: 0, R: 0, G: 0 });
assert.deepEqual(base.collectedShards, []);

const migrated = migrateSave({
  levelIndex: -4,
  inventory: { B: 2, R: -7, G: '3' },
  completed: [2, 2, 3, 'bad'],
  collectedShards: [1, 1, 8]
});
assert.equal(migrated.levelIndex, 0);
assert.deepEqual(migrated.inventory, { B: 2, R: 0, G: 3 });
assert.deepEqual(migrated.completed, [2, 3]);
assert.deepEqual(migrated.collectedShards, [1, 8]);
assert.equal(approach(0, 10, 4), 4);
assert.equal(approach(10, 0, 4), 6);
assert.equal(formatTime(125.9), '02:05');
assert.equal(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 2, h: 2 }), true);

console.log(`✓ Validated ${LEVELS.length} rooms, ${TOTAL_SHARDS} shards, 100 unique map cells and save migration.`);
