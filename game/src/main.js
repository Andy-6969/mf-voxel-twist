// Boot and the one loop: read the intent, advance the game in fixed steps, paint the scene, then the
// screen that belongs to the current mode. ?seed=N fixes the world; ?shot=cover|title|build|end stages
// a screenshot frame and sets window.__shotReady once it has painted.

import { BEST_KEY, STEP, TITLE, VIEW } from './config.js';
import { createGame } from './game.js';
import { createInput } from './player/controls.js';
import { drawScene } from './render/draw.js';
import { warmTextures } from './render/textures.js';
import { drawHud, drawObjective } from './ui/hud.js';
import { drawTitleScreen } from './ui/title-screen.js';
import { drawGameOver } from './ui/game-over.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './goals/score.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
warmTextures();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let game = createGame(seed);
let input = null;
let best = readBest();
let newBest = false;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the record then lasts this visit.
  }
}

/** Start a fresh run and keep the loop pointing at it. */
function rebuild() {
  game = game.restart();
  newBest = false;
  game.start();
  if (game.sfx.ensure) game.sfx.ensure();
}

function render() {
  drawScene(ctx, game);
  if (game.run.mode === MODE_PLAY) {
    drawHud(ctx, game, best);
    drawObjective(ctx, game);
  } else if (game.run.mode === MODE_TITLE) {
    drawTitleScreen(ctx, game.time);
  } else {
    drawGameOver(ctx, game, best, newBest);
  }
}

/** One frame: the simulation advances, then everything is drawn. */
function frame(now) {
  const dt = Math.min(0.1, (now - frame.last) / 1000 || 0);
  frame.last = now;
  if (input) {
    const intent = input.intent();
    if (game.run.mode === MODE_TITLE && (intent.jump || intent.mine || intent.place)) {
      game.start();
      game.sfx.ensure();
    }
    game.step(STEP, intent);
    if (input.takeRestart()) rebuild();
  } else {
    game.step(STEP, { move: 0, jump: false, slot: 0, mine: false, place: false, pointer: { x: VIEW.width / 2, y: VIEW.height / 2 } });
  }
  if (game.run.mode === MODE_LOST || game.run.mode === MODE_WON) {
    if (game.run.score > best) {
      best = game.run.score;
      newBest = true;
      writeBest(best);
    }
  }
  render();
  requestAnimationFrame(frame);
}

function paintShot() {
  render();
  let painted = 1;
  function again() {
    render();
    painted += 1;
    if (painted < 3) requestAnimationFrame(again);
    else window.__shotReady = true;
  }
  requestAnimationFrame(again);
}

if (shot) {
  stageShot(shot, game);
  if (shot === 'title') game.time = 0.5;
  document.title = TITLE;
  paintShot();
} else {
  input = createInput(canvas);
  game.run.mode = MODE_TITLE;
  window.addEventListener('pointerdown', () => game.sfx.ensure(), { once: true });
  window.addEventListener('keydown', () => game.sfx.ensure(), { once: true });
  frame.last = performance.now();
  requestAnimationFrame(frame);
}
