// The run itself: one world, the keelwright's body, the load solver that decides which block gives
// way, the debris that follows, the gloam climbing from below, and the anchor that takes a keelstone
// home. The screen modules read this state; nothing here draws.

import { ANCHOR, GLOAM, PLAYER, SCORE, WORLD } from './config.js';
import { AMBER, BRAMBLE, DROP_KEY, GIRDER, HOTBAR, KEEL, KIND_KEY, LOAM, SLATE, TIMBER, blockOf, isSolidId } from './blocks/catalog.js';
import { KEELSTONE_SPOTS, generateWorld } from './world/generate.js';
import { getCell, isEmpty, isSolid, setCell } from './world/grid.js';
import { createLoadField, loadAt, looseCells, solveLoad, stepLoad } from './twist/load-bearing.js';
import { bodyOverlapsTile, createBody, stepBody } from './player/physics.js';
import { burst, createParticles, mote, ring, shake, stepParticles } from './fx/particles.js';
import { createCamera, followCamera, screenToTile } from './render/camera.js';
import { sharedSfx } from './audio/sfx.js';
import * as Score from './goals/score.js';

/** The five keelstones, by the order the generator laid them out. */
const KEEL_ORDER = KEELSTONE_SPOTS.map((spot) => spot.name);

export function createGame(seed) {
  const world = generateWorld(seed);
  const run = Score.createRun(seed);
  const field = createLoadField(world.grid);
  const particles = createParticles();
  const sfx = sharedSfx();
  const camera = createCamera();
  const player = createBody(world.spawn.x, world.spawn.y);
  solveLoad(world.grid, field);

  const game = {
    seed,
    world,
    run,
    field,
    particles,
    sfx,
    camera,
    player,
    time: 0,
    gloamY: GLOAM.startY,
    gloamTimer: 0,
    warnTimer: 0,
    walkPhase: 0,
    debris: [],
    cursor: { x: -1, y: -1 },
    canReach: false,
    canMine: false,
    canPlace: false,
    hover: null,
    mine: { x: -1, y: -1, progress: 0, tick: 0 },
    placeCooldown: 0,
    looseTimer: 0,

    /** Mark the run started: the title screen calls this once. */
    start() {
      run.mode = Score.MODE_PLAY;
      sfx.ensure();
      followCamera(camera, player, world.grid, 1);
    },

    /** A fresh run on the same seed, for the restart key and the results screen. */
    restart() {
      return createGame(seed);
    },

    /** Put one block into the world through the real rules, with its score and its dust. */
    placeBlock(x, y, id) {
      if (!isEmpty(world.grid, x, y)) return false;
      setCell(world.grid, x, y, id, (x * 7 + y * 3) & 3);
      run.placed += 1;
      Score.award(run, SCORE.placed, `SET +${SCORE.placed}`, 'good');
      burst(particles, x + 0.5, y + 0.5, blockOf(id).tones[2] ?? '#ffffff', 5, { speed: 2.4, life: 0.4, size: 0.12 });
      sfx.place();
      return true;
    },

    /** Take one block out through the real rules: drops, keelstones, amber, dust. */
    mineTile(x, y) {
      const id = getCell(world.grid, x, y);
      if (id === 0) return false;
      const block = blockOf(id);
      if (block.unbreakable) {
        burst(particles, x + 0.5, y + 0.5, '#8f6fe0', 4, { speed: 2, life: 0.3, size: 0.1 });
        return false;
      }
      setCell(world.grid, x, y, 0);
      run.mined += 1;
      burst(particles, x + 0.5, y + 0.5, block.tones[1], 10, { speed: 4, life: 0.55 });
      if (id === KEEL) {
        takeKeelstone(x, y);
      } else if (id === AMBER) {
        Score.award(run, SCORE.amber, `AMBER +${SCORE.amber}`, 'amber');
        ring(particles, x + 0.5, y + 0.5, '#ffc077');
        sfx.pickup();
      } else {
        const key = DROP_KEY[id];
        if (key) run.inventory[key] = (run.inventory[key] ?? 0) + 1;
        sfx.dig(block.name.toLowerCase());
      }
      return true;
    },
  };

  /** A keelstone's four cells come away together; the keelwright carries exactly one at a time. */
  function takeKeelstone(x, y) {
    const stone = world.keelstones.find(
      (k) => !k.taken && x >= k.x && x < k.x + k.width && y >= k.y && y < k.y + k.height,
    );
    if (!stone) return;
    stone.taken = true;
    for (let dx = 0; dx < stone.width; dx += 1) {
      for (let dy = 0; dy < stone.height; dy += 1) setCell(world.grid, stone.x + dx, stone.y + dy, 0);
    }
    const index = world.keelstones.indexOf(stone);
    run.carried = true;
    Score.award(run, 0, `KEELSTONE TAKEN · ${KEEL_ORDER[index].toUpperCase()} · BRING IT HOME`, 'keel');
    ring(particles, x + 0.5, y + 0.5, '#5ef0e2');
    burst(particles, x + 0.5, y + 0.5, '#8ff8ec', 26, { speed: 5, life: 1.1, size: 0.2, glow: true });
    shake(particles, 3, 0.25);
    sfx.pickup();
    sfx.deliver();
  }

  /** The gloam climbs one tile; whatever it passes is eaten, without a drop. */
  function riseGloam() {
    game.gloamY = Math.max(0, game.gloamY - GLOAM.blocksPerRise);
    const y = game.gloamY;
    for (let x = 0; x < world.grid.width; x += 1) {
      const id = getCell(world.grid, x, y);
      if (id === 0) continue;
      setCell(world.grid, x, y, 0);
      burst(particles, x + 0.5, y + 0.5, '#a06cff', 5, { speed: 2, life: 0.9, size: 0.12, glow: true });
    }
    game.debris = game.debris.filter((piece) => piece.y < y);
    sfx.gloamPulse();
  }

  /** Turn a broken cell into a falling block, then let the solver settle what is left. */
  function crumble(cell, penalise) {
    setCell(world.grid, cell.x, cell.y, 0);
    game.debris.push({ x: cell.x, y: cell.y, vy: 1.5, id: cell.id, variant: (cell.x + cell.y) & 3 });
    burst(particles, cell.x + 0.5, cell.y + 0.5, blockOf(cell.id).tones[0], 12, { speed: 4.5, life: 0.8 });
    if (penalise) {
      run.collapsed += 1;
      Score.award(run, -SCORE.collapse, `COLLAPSE −${SCORE.collapse}`, 'bad');
    }
  }

  function hurtByDebris() {
    if (Score.hurt(run, 'CRUSHED BY YOUR OWN TOWER')) {
      sfx.hurt();
      shake(particles, 12, 0.5);
      onEnd('lose');
    } else if (run.hurtTimer >= PLAYER.hurtCooldown - 0.01) {
      sfx.hurt();
      shake(particles, 9, 0.4);
      burst(particles, player.x + player.width / 2, player.y + player.height / 2, '#ff7a63', 16, { speed: 5, life: 0.7 });
      Score.award(run, 0, `${run.hearts} HEARTS LEFT`, 'bad');
    }
  }

  function onEnd(kind) {
    if (kind === 'win') {
      sfx.win();
      for (let i = 0; i < 5; i += 1) {
        ring(particles, player.x, player.y - i * 0.4, i % 2 ? '#ffe9a8' : '#5ef0e2');
      }
    } else {
      sfx.lose();
      shake(particles, 10, 0.6);
    }
  }

  /** One 1/60 s step of the simulation. */
  game.step = function step(dt, intent) {
    game.time += dt;
    Score.ageEvents(run, dt);
    stepParticles(particles, dt);
    if (intent && sfx.music) sfx.music(dt, run.delivered);
    if (run.mode !== Score.MODE_PLAY) {
      if (run.mode === Score.MODE_TITLE) {
        camera.x = 9 + Math.sin(game.time * 0.12) * 9;
        camera.y = 15;
      }
      return;
    }

    run.time += dt;
    game.placeCooldown = Math.max(0, game.placeCooldown - dt);
    if (player.vx !== 0) game.walkPhase += dt * 11;

    // Aim: the tile under the lantern, and what a click there would do.
    const aim = screenToTile(camera, intent.pointer.x, intent.pointer.y);
    game.cursor = aim;
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    game.canReach = Math.hypot(aim.x + 0.5 - px, aim.y + 0.5 - py) <= PLAYER.reach;
    const targetId = getCell(world.grid, aim.x, aim.y);
    game.canMine = game.canReach && targetId !== 0 && !blockOf(targetId).unbreakable;
    const slotId = HOTBAR[intent.slot] ?? SLATE;
    const slotCount = run.inventory[KIND_KEY[slotId]] ?? 0;
    const supported =
      isSolid(world.grid, aim.x - 1, aim.y) ||
      isSolid(world.grid, aim.x + 1, aim.y) ||
      isSolid(world.grid, aim.x, aim.y - 1) ||
      isSolid(world.grid, aim.x, aim.y + 1);
    game.canPlace = game.canReach && targetId === 0 && supported && slotCount > 0;
    game.hover = loadAt(world.grid, field, aim.x, aim.y);
    game.selectedId = slotId;

    // Walk and jump.
    const result = stepBody(player, world.grid, intent, dt);
    if (result.landed && Math.abs(player.vy) > 0) {
      burst(particles, player.x + player.width / 2, player.y + player.height, '#b9a98c', 4, { speed: 2, life: 0.35, size: 0.1 });
    }
    Score.recordHeight(run, WORLD.surface, player.y);
    if (result.fellOut) {
      Score.lose(run, 'YOU STEPPED INTO THE VOID');
      onEnd('lose');
      return;
    }

    // Dig: hold the button, the block comes apart at its own hardness.
    if (intent.mine && game.canMine) {
      if (game.mine.x !== aim.x || game.mine.y !== aim.y) {
        game.mine = { x: aim.x, y: aim.y, progress: 0, tick: 0 };
      }
      game.mine.progress += dt / Math.max(0.12, blockOf(targetId).hardness);
      game.mine.tick -= dt;
      if (game.mine.tick <= 0) {
        game.mine.tick = 0.16;
        sfx.dig(blockOf(targetId).name.toLowerCase());
        burst(particles, aim.x + 0.5 + (Math.random() - 0.5) * 0.4, aim.y + 0.5, blockOf(targetId).tones[2], 2, { speed: 2, life: 0.3, size: 0.1 });
      }
      if (game.mine.progress >= 1) {
        if (game.mineTile(aim.x, aim.y)) game.looseTimer = 0;
        game.mine.progress = 0;
      }
    } else {
      game.mine.progress = 0;
      game.mine.x = -1;
    }

    // Place: one block per click, never inside the keelwright.
    if (intent.place && game.canPlace && game.placeCooldown <= 0) {
      const overlaps =
        aim.x + 1 > player.x && aim.x < player.x + player.width && aim.y + 1 > player.y && aim.y < player.y + player.height;
      if (!overlaps) {
        const key = KIND_KEY[slotId];
        run.inventory[key] -= 1;
        game.placeBlock(aim.x, aim.y, slotId);
        game.placeCooldown = 0.14;
      }
    }

    // The twist: overloaded blocks crack, then come down.
    const broken = stepLoad(world.grid, field, dt);
    if (broken.length > 0) {
      for (const cell of broken) crumble(cell, true);
      shake(particles, 6 + broken.length, 0.35);
      sfx.collapse();
      Score.award(run, 0, broken.length > 1 ? `${broken.length} BLOCKS GAVE WAY` : 'BLOCK GAVE WAY', 'bad');
    }

    // Anything left hanging with no ground beneath it follows them.
    game.looseTimer -= dt;
    if (game.looseTimer <= 0) {
      game.looseTimer = 0.2;
      for (const cell of looseCells(world.grid, field)) crumble(cell, false);
    }

    // Debris: whole blocks falling, honouring the same tiles as the body.
    for (const piece of game.debris) {
      piece.vy = Math.min(piece.vy + 34 * dt, 26);
      piece.y += piece.vy * dt;
      if (bodyOverlapsTile(player, piece.x, piece.y) && piece.vy > 1) {
        piece.dead = true;
        hurtByDebris();
      }
      const below = Math.floor(piece.y) + 1;
      if (isSolid(world.grid, Math.floor(piece.x), below)) {
        const landY = Math.floor(piece.y);
        if (isEmpty(world.grid, Math.floor(piece.x), landY)) setCell(world.grid, Math.floor(piece.x), landY, piece.id, piece.variant);
        piece.dead = true;
        burst(particles, piece.x + 0.5, landY + 0.5, '#c9b4a0', 4, { speed: 2.5, life: 0.4, size: 0.1 });
      } else if (piece.y > WORLD.height + 2) {
        piece.dead = true;
      }
    }
    if (game.debris.some((piece) => piece.dead)) game.debris = game.debris.filter((piece) => !piece.dead);

    // The anchor takes the keelstone, and forges girders for the next tower.
    if (run.carried) {
      const nearAnchor = Math.abs(player.x + player.width / 2 - (ANCHOR.x + 0.5)) < ANCHOR.halfWidth + 0.6;
      const onPlaza = player.y + player.height > ANCHOR.y - 1.2 && player.y < ANCHOR.y + 2;
      if (nearAnchor && onPlaza) {
        Score.deliver(run);
        ring(particles, ANCHOR.x + 0.5, ANCHOR.y - 1, '#8ff8ec');
        burst(particles, ANCHOR.x + 0.5, ANCHOR.y - 1, '#ffe9a8', 30, { speed: 6, life: 1.2, size: 0.2, glow: true });
        sfx.deliver();
        shake(particles, 4, 0.3);
        if (run.mode === Score.MODE_WON) onEnd('win');
      }
    }

    // The gloam.
    game.gloamTimer += dt;
    if (game.gloamTimer >= Score.gloamInterval(run)) {
      game.gloamTimer = 0;
      riseGloam();
    }
    const feet = player.y + player.height;
    if (feet > game.gloamY) {
      Score.lose(run, 'SWALLOWED BY THE GLOAM');
      onEnd('lose');
      return;
    }
    game.warnTimer -= dt;
    if (game.gloamY - feet < 9 && game.warnTimer <= 0) {
      game.warnTimer = 4;
      sfx.gloamPulse();
      Score.award(run, 0, 'THE GLOAM IS CLOSE', 'bad');
    }

    if (Math.random() < 0.16) {
      mote(particles, camera.x + Math.random() * camera.viewWidth, game.gloamY - 0.4 + Math.random() * 0.6, '#a06cff');
    }

    followCamera(camera, player, world.grid, dt, particles.shake);
    if (run.mode === Score.MODE_LOST || run.mode === Score.MODE_WON) onEnd(run.mode === Score.MODE_WON ? 'win' : 'lose');
  };

  /** Screenshot scenes need the settled camera without waiting for the ease. */
  game.snapCamera = () => followCamera(camera, player, world.grid, 1, 0);

  /** Screenshot scenes also need the clear rule for what is in reach. */
  game.refreshReach = () => {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    game.canReach = Math.hypot(game.cursor.x + 0.5 - px, game.cursor.y + 0.5 - py) <= PLAYER.reach;
    const id = getCell(world.grid, game.cursor.x, game.cursor.y);
    game.canMine = game.canReach && id !== 0 && !blockOf(id).unbreakable;
    game.canPlace = game.canReach && id === 0 && (run.inventory[KIND_KEY[game.selectedId ?? SLATE]] ?? 0) > 0;
    game.hover = loadAt(world.grid, field, game.cursor.x, game.cursor.y);
  };

  return game;
}

export { KEEL_ORDER };
