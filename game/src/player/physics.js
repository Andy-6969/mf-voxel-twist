// The keelwright's body: a box in the tile grid. Horizontal motion is instant so the controls answer
// at once, jumping is a fixed impulse, and gravity is strong enough that a fall from a tower hurts to
// watch. Collision is axis by axis against the tiles, which is all a world of squares needs.

import { PLAYER, WORLD } from '../config.js';
import { getCell, isSolid } from '../world/grid.js';

export function createBody(x, y) {
  return { x, y, vx: 0, vy: 0, width: PLAYER.width, height: PLAYER.height, grounded: false, facing: 1 };
}

function overlaps(body, tx, ty) {
  return (
    body.x < tx + 1 &&
    body.x + body.width > tx &&
    body.y < ty + 1 &&
    body.y + body.height > ty
  );
}

/** Push the body out of any solid tile it overlaps along one axis; returns true when it hit ground. */
function resolve(body, grid, axis) {
  const x0 = Math.floor(body.x);
  const x1 = Math.floor(body.x + body.width - 0.0001);
  const y0 = Math.floor(body.y);
  const y1 = Math.floor(body.y + body.height - 0.0001);
  let touched = false;
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      if (!isSolid(grid, tx, ty) || !overlaps(body, tx, ty)) continue;
      touched = true;
      if (axis === 'x') {
        if (body.vx > 0) body.x = tx - body.width - 0.0001;
        else if (body.vx < 0) body.x = tx + 1 + 0.0001;
        body.vx = 0;
      } else {
        if (body.vy > 0) {
          body.y = ty - body.height - 0.0001;
          body.grounded = true;
        } else if (body.vy < 0) {
          body.y = ty + 1 + 0.0001;
        }
        body.vy = 0;
      }
    }
  }
  return touched;
}

/**
 * Step the body: walk, jump, fall, collide. Returns { landed, fellOut } where fellOut means the body
 * dropped past the bottom of the world into the void.
 */
export function stepBody(body, grid, intent, dt) {
  const wasGrounded = body.grounded;
  if (intent.move !== 0) body.facing = intent.move;
  body.vx = intent.move * PLAYER.speed;
  if (intent.jump && body.grounded) {
    body.vy = -PLAYER.jump;
    body.grounded = false;
  }
  body.vy = Math.min(body.vy + PLAYER.gravity * dt, PLAYER.maxFall);

  body.x += body.vx * dt;
  resolve(body, grid, 'x');
  body.y += body.vy * dt;
  body.grounded = false;
  resolve(body, grid, 'y');

  if (body.x < 0) body.x = 0;
  if (body.x + body.width > grid.width) body.x = grid.width - body.width;

  const landed = body.grounded && !wasGrounded && body.vy === 0;
  const fellOut = body.y > WORLD.height + 3;
  return { landed, fellOut };
}

/** Whether a body cell at (x, y) is inside the keelwright, for falling debris to hit. */
export function bodyOverlapsTile(body, x, y) {
  return overlaps(body, x, y);
}
