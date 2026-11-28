// The run's bookkeeping: score, hearts, carried keelstone, deliveries, and the popup text for every
// event. Kept away from rendering so the numbers can be read (and tested) on their own.

import { PLAYER, SCORE, START_KIT } from '../config.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_LOST = 'lost';
export const MODE_WON = 'won';

/** A fresh run: three hearts, the starting kit, nothing delivered. */
export function createRun(seed) {
  return {
    seed,
    mode: MODE_TITLE,
    time: 0,
    score: 0,
    hearts: PLAYER.hearts,
    hurtTimer: 0,
    carried: false,
    delivered: 0,
    mined: 0,
    placed: 0,
    collapsed: 0,
    heightBest: 0,
    inventory: { ...START_KIT, loam: 0, bramble: 0 },
    events: [],
    cause: '',
    best: 0,
  };
}

/** Add (or subtract) points and queue a popup at a screen anchor: { label, points, age } for the HUD. */
export function award(run, points, label, tone = 'good') {
  run.score = Math.max(0, run.score + points);
  run.events.push({ label, points, tone, age: 0 });
  if (run.events.length > 5) run.events.shift();
  return run.events[run.events.length - 1];
}

/** What one delivery pays: an escalating base, plus a premium for how high the tower stood. */
export function deliveryPoints(run) {
  return SCORE.keelstone + run.delivered * SCORE.keelStep + run.heightBest * SCORE.height;
}

/** Note the highest the keelwright has stood above the island's surface. */
export function recordHeight(run, surfaceY, playerY) {
  const height = Math.max(0, Math.floor(surfaceY - playerY));
  if (height > run.heightBest) run.heightBest = height;
}

/** Take a hit: one heart, with a short mercy window. Returns true when the run is over. */
export function hurt(run, cause) {
  if (run.hurtTimer > 0 || run.mode !== MODE_PLAY) return false;
  run.hearts -= 1;
  run.hurtTimer = PLAYER.hurtCooldown;
  if (run.hearts <= 0) {
    run.hearts = 0;
    run.mode = MODE_LOST;
    run.cause = cause;
    return true;
  }
  return false;
}

/** End the run with a cause, for the game-over screen. */
export function lose(run, cause) {
  if (run.mode !== MODE_PLAY) return;
  run.mode = MODE_LOST;
  run.cause = cause;
}

/** Cash a delivered keelstone: score, count, and the girders the anchor forges. */
export function deliver(run) {
  const points = deliveryPoints(run);
  run.delivered += 1;
  run.carried = false;
  run.inventory.girder += SCORE.girdersPerDelivery;
  award(run, points, `KEELSTONE ${run.delivered}/5  +${points}`, 'keel');
  award(run, 0, `ANCHOR FORGES ${SCORE.girdersPerDelivery} GIRDERS`, 'keel');
  if (run.delivered >= 5) {
    run.mode = MODE_WON;
    run.cause = 'All five keelstones hang from the anchor again.';
  }
}

/** Age the popups; called once per step. */
export function ageEvents(run, dt) {
  run.hurtTimer = Math.max(0, run.hurtTimer - dt);
  for (const event of run.events) event.age += dt;
  run.events = run.events.filter((event) => event.age < 2.6);
}

/** The gloam's climb speeds up with every delivery: the island notices it is being emptied. */
export function gloamInterval(run) {
  return Math.max(9, 20 - run.delivered * 2.5);
}
