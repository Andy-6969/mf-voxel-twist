// The camera follows the keelwright, clamped to the world, and turns a mouse position on the canvas
// into the tile it points at. Shake from a collapse is added here, so everything drawn in world space
// moves together.

import { TILE, VIEW } from '../config.js';

export function createCamera() {
  return {
    x: 0,
    y: 0,
    scale: TILE,
    viewWidth: VIEW.width / TILE,
    viewHeight: VIEW.height / TILE,
    shakeX: 0,
    shakeY: 0,
  };
}

/** Ease the camera onto the body, then clamp it so no void shows past the island's edges. */
export function followCamera(camera, body, grid, dt, shake = 0) {
  // The keelwright sits a little above the middle of the frame: the island's underside, where the
  // gloam climbs, matters as much as the sky a tower is heading for.
  const targetX = body.x + body.width / 2 - camera.viewWidth / 2;
  const targetY = body.y + body.height / 2 - camera.viewHeight / 2 + 2.2;
  const ease = Math.min(1, dt * 8);
  camera.x += (targetX - camera.x) * ease;
  camera.y += (targetY - camera.y) * ease;
  camera.x = Math.max(0, Math.min(grid.width - camera.viewWidth, camera.x));
  camera.y = Math.max(0, Math.min(grid.height - camera.viewHeight, camera.y));
  if (shake > 0.001) {
    camera.shakeX = (Math.random() - 0.5) * shake;
    camera.shakeY = (Math.random() - 0.5) * shake;
  } else {
    camera.shakeX = 0;
    camera.shakeY = 0;
  }
}

/** Snap the camera without easing: the screenshot scenes need a settled frame at once. */
export function snapCamera(camera, body, grid) {
  followCamera(camera, body, grid, 1);
}

/** The tile under a point on the canvas, in world tiles. */
export function screenToTile(camera, px, py) {
  return {
    x: Math.floor(camera.x + px / camera.scale),
    y: Math.floor(camera.y + py / camera.scale),
  };
}

/** The canvas pixel a world tile sits at, using this camera and its shake. */
export function tileToScreen(camera, x, y) {
  return {
    x: (x - camera.x) * camera.scale + camera.shakeX,
    y: (y - camera.y) * camera.scale + camera.shakeY,
  };
}
