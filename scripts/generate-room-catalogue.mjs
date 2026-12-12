import { writeFile } from 'node:fs/promises';
import { LEVELS } from '../web/levels.js';

const mechanicNames = new Map([
  ['B', 'azure key'], ['R', 'crimson key'], ['G', 'gold key'],
  ['b', 'azure door'], ['r', 'crimson door'], ['g', 'gold door'],
  ['C', 'pushable crate'], ['P', 'pressure plate'], ['Q', 'portcullis'],
  ['L', 'ladder'], ['O', 'spring'], ['^', 'spikes'], ['~', 'water'],
  ['M', 'sentinel'], ['F', 'bat'], ['W', 'wisp'], ['H', 'heart']
]);

const lines = [
  '# Castle Reborn: complete room catalogue',
  '',
  'The campaign fills a serpentine 10×10 automap. Each room contains one optional memory shard. The first 18 rooms are signature layouts; rooms 19–100 use deterministic template families with district-scaled hazards and enemy combinations.',
  ''
];

for (let district = 1; district <= 10; district += 1) {
  const districtRooms = LEVELS.filter((level) => level.chapter === district);
  lines.push(`## District ${district}: ${districtRooms[0].district}`, '');
  lines.push('| Room | Map | Title | Mechanics | Design cue |', '|---:|:---:|---|---|---|');
  for (const level of districtRooms) {
    const index = LEVELS.indexOf(level);
    const joined = level.map.join('');
    const mechanics = [...mechanicNames.entries()]
      .filter(([tile]) => joined.includes(tile))
      .map(([, name]) => name)
      .join(', ') || 'platform navigation';
    lines.push(`| ${index + 1} | (${level.mapX + 1}, ${level.mapY + 1}) | ${level.title} | ${mechanics} | ${level.tip} |`);
  }
  lines.push('');
}

lines.push(
  '## Tile legend',
  '',
  '| Tile | Meaning | Runtime behaviour |',
  '|:---:|---|---|',
  '| `#` | Stone | Fully solid terrain |',
  '| `=` | Platform | Solid raised platform |',
  '| `S` | Spawn | Player entry point; removed at runtime |',
  '| `E` | Exit arch | Clears the room and advances |',
  '| `X` | Princess Mira | Completes room 100 and the campaign |',
  '| `B/R/G` | Keys | Collected into colour-matched inventory |',
  '| `b/r/g` | Doors | Consume one matching key on contact |',
  '| `C` | Crate | Pushable physical object |',
  '| `P` | Plate | Opens every `Q` gate while weighted |',
  '| `Q` | Gate | Solid until a plate is active |',
  '| `L` | Ladder | Enables vertical movement |',
  '| `O` | Spring | Solid pad that launches the player |',
  '| `^` / `~` | Hazard | Restarts the room; assist mode preserves hearts |',
  '| `M/F/W` | Enemies | Sentinel, bat and wisp movement patterns |',
  '| `*` | Memory shard | One persistent optional collectible per room |',
  '| `H` | Heart | Restores one heart, to a maximum of three |',
  ''
);

await writeFile(new URL('../docs/ROOM_CATALOGUE.md', import.meta.url), `${lines.join('\n')}\n`);
console.log(`Generated room catalogue for ${LEVELS.length} rooms.`);
