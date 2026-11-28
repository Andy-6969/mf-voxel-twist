// The four screenshot scenes behind ?shot=cover|title|build|end. Each one builds with the game's own
// blocks, runs the real load solver and the real HUD, so a screenshot is a frame of the game and not a
// drawing of one. Seeds make them repeatable.

import { ANCHOR, WORLD } from './config.js';
import { BRAMBLE, GIRDER, KEEL, SLATE, TIMBER, blockOf } from './blocks/catalog.js';
import { getCell, setCell } from './world/grid.js';
import { burst } from './fx/particles.js';
import { groundAt } from './world/generate.js';
import { loadAt, solveLoad } from './twist/load-bearing.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, award } from './goals/score.js';

const NEUTRAL = { move: 0, jump: false, slot: 0, mine: false, place: false, pointer: { x: 640, y: 360 } };

/** Run the real simulation for `seconds` with nobody touching the controls. */
function settle(game, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) game.step(1 / 60, { ...NEUTRAL, pointer: game.intentPointer ?? NEUTRAL.pointer });
}

/** Stack `count` blocks of `id` upward from y0, `width` columns wide, straight into the grid. */
function stack(game, x, y0, count, id, width = 1) {
  for (let i = 0; i < count; i += 1) {
    for (let dx = 0; dx < width; dx += 1) setCell(game.world.grid, x + dx, y0 - i, id, (x + i + dx) & 3);
  }
}

/** Brambles are plants, not footing: clear them off the columns a staged build stands on. */
function clearPlants(game, x, width) {
  for (let cx = x; cx < x + width; cx += 1) {
    for (let y = 0; y < game.world.grid.height; y += 1) {
      const id = getCell(game.world.grid, cx, y);
      if (id === 0) continue;
      if (blockOf(id).id === BRAMBLE) setCell(game.world.grid, cx, y, 0);
      else break;
    }
  }
}

function standAt(game, x, topY) {
  game.player.x = x;
  game.player.y = topY - game.player.height - 0.02;
  game.player.vx = 0;
  game.player.vy = 0;
}

/** The cover: a tower at the moment its spine cracks, a keelstone in hand, the HUD full. */
function stageCover(game) {
  game.run.mode = MODE_TITLE;
  game.time = 0.6;
  const x = 30;
  const top = groundAt(game.world.grid, x);
  // A two-wide footing, then a one-wide slate spine: the classic mistake, and it is cracking now.
  stack(game, x, top - 1, 4, SLATE, 2);
  stack(game, x, top - 5, 26, SLATE, 1);
  // The scaffold a careful builder would have used: girder braces, three tiles out.
  for (let dx = 1; dx <= 4; dx += 1) setCell(game.world.grid, x - dx, top - 5, GIRDER, dx & 3);
  // A keelstone hanging beside the spine: the trophy this tower was meant to reach.
  for (let dx = 0; dx < 2; dx += 1) for (let dy = 0; dy < 2; dy += 1) setCell(game.world.grid, x + 4 + dx, top - 13 + dy, KEEL, dx + dy);
  solveLoad(game.world.grid, game.field);
  standAt(game, x - 2, top - 5);
  game.run.carried = true;
  game.run.delivered = 2;
  game.run.score = 1480;
  game.run.heightBest = 8;
  game.run.mined = 64;
  game.run.placed = 51;
  game.run.inventory = { slate: 9, timber: 4, girder: 6, loam: 3, bramble: 2 };
  game.gloamY = 41;
  game.run.mode = MODE_PLAY;
  game.snapCamera();
  // Run the real solver until the spine is cracked but not yet down.
  settle(game, 0.85);
  game.snapCamera();
  game.run.time = 9;
  game.run.events = [];
  game.run.mode = MODE_PLAY;
  // Aim at the worst-loaded block in the tower, so the readout and the label agree.
  let worst = { x, y: top - 5, ratio: 1 };
  for (let y = 0; y < WORLD.height; y += 1) {
    const probe = loadAt(game.world.grid, game.field, x, y);
    if (probe && probe.ratio > worst.ratio) worst = { x, y, ratio: probe.ratio };
  }
  game.cursor = { x: worst.x, y: worst.y };
  game.mine = { x: worst.x, y: worst.y, progress: 0.42, tick: 0.1 };
  game.canReach = true;
  game.canMine = true;
  game.canPlace = false;
  game.hover = loadAt(game.world.grid, game.field, worst.x, worst.y);
  award(game.run, 0, `BLOCK CRACKING · LOAD ${Math.round(worst.ratio * 100)}%`, 'bad');
  award(game.run, 0, 'SPINE FAILING — BRACE IT OR RUN', 'bad');
  // The moment itself: chips coming off the cracked block under the keelwright's lantern.
  burst(game.particles, worst.x + 0.5, worst.y + 0.5, '#ffd7b0', 14, { speed: 3.4, life: 0.8, size: 0.14 });
}

/** The title screen: no building, just the island waiting under the name. */
function stageTitle(game) {
  game.run.mode = MODE_TITLE;
  game.time = 0.4;
  game.camera.x = 24;
  game.camera.y = 13;
}

/** A build the twist rewards: a stepped, girder-braced terrace at the middle of the island. */
function stageBuild(game) {
  game.run.mode = MODE_TITLE;
  // Two braced towers and a girder span between them: a build the weight rule makes possible.
  const left = 40;
  const right = 50;
  clearPlants(game, left, 2);
  clearPlants(game, right, 2);
  const groundL = groundAt(game.world.grid, left);
  const groundR = groundAt(game.world.grid, right);
  stack(game, left, groundL - 1, 8, SLATE, 2);
  stack(game, right, groundR - 1, 8, SLATE, 2);
  const bridgeY = Math.min(groundL, groundR) - 8;
  for (let x = left + 2; x <= right; x += 1) setCell(game.world.grid, x, bridgeY, GIRDER, x & 3);
  // A keelstone hung above the span: the trophy this bridge was built to reach.
  for (let dx = 0; dx < 2; dx += 1) for (let dy = 0; dy < 2; dy += 1) setCell(game.world.grid, 45 + dx, bridgeY - 7 + dy, KEEL, dx + dy);
  solveLoad(game.world.grid, game.field);
  standAt(game, 45, bridgeY);
  game.run.carried = false;
  game.run.delivered = 3;
  game.run.score = 2265;
  game.run.heightBest = 9;
  game.run.mined = 97;
  game.run.placed = 84;
  game.run.inventory = { slate: 12, timber: 7, girder: 9, loam: 4, bramble: 3 };
  game.gloamY = 45;
  game.run.mode = MODE_PLAY;
  game.snapCamera();
  settle(game, 0.25);
  game.snapCamera();
  game.cursor = { x: 45, y: bridgeY };
  game.canReach = true;
  game.canMine = true;
  game.canPlace = false;
  game.hover = loadAt(game.world.grid, game.field, 45, bridgeY);
  game.run.time = 9;
  game.run.events = [];
  award(game.run, 0, 'BRACED · LOAD 71%', 'good');
  award(game.run, 0, 'TERRACE HOLDING', 'good');
}

/** The end: a tower that came down on its builder. */
function stageEnd(game) {
  game.run.mode = MODE_TITLE;
  const x = 30;
  const top = groundAt(game.world.grid, x);
  stack(game, x, top - 1, 6, SLATE, 3);
  for (let i = 0; i < 9; i += 1) {
    setCell(game.world.grid, x - 2 + (i % 4), top - 7 - Math.floor(i / 4), SLATE, i & 3);
  }
  game.debris.push({ x: x + 2, y: top - 12, vy: 6, id: SLATE, variant: 1 });
  game.debris.push({ x: x - 1, y: top - 15, vy: 8, id: SLATE, variant: 2 });
  game.debris.push({ x: x + 4, y: top - 9, vy: 4, id: GIRDER, variant: 0 });
  solveLoad(game.world.grid, game.field);
  standAt(game, x - 1, top - 1);
  game.run.delivered = 3;
  game.run.score = 2145;
  game.run.heightBest = 22;
  game.run.mined = 118;
  game.run.placed = 96;
  game.run.collapsed = 9;
  game.run.time = 431;
  game.run.hearts = 0;
  game.gloamY = 47;
  game.run.mode = MODE_LOST;
  game.run.cause = 'CRUSHED BY YOUR OWN TOWER';
  game.snapCamera();
  settle(game, 0.2);
  game.snapCamera();
}

const SCENES = {
  cover: stageCover,
  title: stageTitle,
  build: stageBuild,
  end: stageEnd,
};

/** Stage one of the named scenes on `game` and return the name actually staged. */
export function stageShot(name, game) {
  const scene = SCENES[name] ?? SCENES.cover;
  scene(game);
  if (name === 'cover' || name === 'build') game.snapCamera();
  return name;
}

export { ANCHOR, WORLD };
