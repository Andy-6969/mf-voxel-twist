// Paints the whole scene in world order: sky, far ruins, the island, the anchor, the keelwright,
// falling debris, particles, the gloam tide over everything below its line, and the aimed tile.

import { ANCHOR, TILE, VIEW, WORLD } from '../config.js';
import { AMBER, KEEL, ROOT, blockOf } from '../blocks/catalog.js';
import { getCell } from '../world/grid.js';
import { drawParticles } from '../fx/particles.js';
import { tileTexture } from './textures.js';
import { tileToScreen } from './camera.js';

const SKY_TOP = '#0a0818';
const SKY_MID = '#1b1636';
const SKY_LOW = '#2c2049';

function hash(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Stars, a pale ring far above, and the dust of a world that already lost its ground. */
function drawSky(ctx, camera, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.55, SKY_MID);
  sky.addColorStop(1, SKY_LOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (let i = 0; i < 90; i += 1) {
    const x = hash(i * 1.7) * VIEW.width;
    const y = hash(i * 3.1 + 9) * VIEW.height * 0.72;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.globalAlpha = 0.25 + hash(i * 5.3) * 0.55 * twinkle;
    ctx.fillStyle = i % 7 === 0 ? '#a8f2ea' : '#e8e3ff';
    const size = i % 11 === 0 ? 2 : 1;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;

  // The broken ring of the old sky, drifting.
  const ringX = VIEW.width * 0.74;
  const ringY = VIEW.height * 0.17 - camera.y * 0.12;
  ctx.save();
  ctx.translate(ringX, ringY);
  ctx.rotate(time * 0.02);
  ctx.strokeStyle = 'rgba(159, 226, 230, 0.16)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0.4, 4.6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 206, 148, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 158, 1.2, 5.4);
  ctx.stroke();
  ctx.restore();

  // Far ruins: soft silhouettes of islands that fell long ago.
  ctx.fillStyle = 'rgba(16, 13, 32, 0.55)';
  for (const ruin of [
    { x: VIEW.width * 0.05, y: VIEW.height * 0.46, w: 150, h: 26 },
    { x: VIEW.width * 0.7, y: VIEW.height * 0.72, w: 190, h: 20 },
  ]) {
    const y = ruin.y - (camera.y - WORLD.surface) * 0.12;
    ctx.beginPath();
    ctx.ellipse(ruin.x + ruin.w / 2, y, ruin.w / 2, ruin.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 13, 32, 0.4)';
    ctx.fillRect(ruin.x + ruin.w * 0.3, y - ruin.h, 12, ruin.h);
    ctx.fillStyle = 'rgba(16, 13, 32, 0.55)';
  }
}

/** The tide of dark: a churned gradient with a bright, wavering edge where it eats the sky. */
function drawGloam(ctx, camera, gloamY, time) {
  const edgeY = (gloamY - camera.y) * camera.scale + camera.shakeY;
  if (edgeY > VIEW.height) return;
  const top = Math.max(-80, edgeY);
  const tide = ctx.createLinearGradient(0, top, 0, VIEW.height + 200);
  tide.addColorStop(0, 'rgba(60, 22, 84, 0.92)');
  tide.addColorStop(0.25, 'rgba(28, 10, 44, 0.97)');
  tide.addColorStop(1, '#07040d');
  ctx.fillStyle = tide;
  ctx.fillRect(0, top, VIEW.width, VIEW.height - top + 60);

  // The edge itself: a wobbling, glowing line, so the tide reads as alive and near.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, edgeY);
  for (let x = 0; x <= VIEW.width; x += 16) {
    const wobble = Math.sin(x * 0.02 + time * 1.6) * 5 + Math.sin(x * 0.005 - time * 0.8) * 9;
    ctx.lineTo(x, edgeY + wobble);
  }
  const edge = ctx.createLinearGradient(0, edgeY - 30, 0, edgeY + 30);
  edge.addColorStop(0, 'rgba(180, 120, 255, 0)');
  edge.addColorStop(0.5, 'rgba(186, 132, 255, 0.75)');
  edge.addColorStop(1, 'rgba(120, 60, 200, 0)');
  ctx.strokeStyle = edge;
  ctx.lineWidth = 22;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240, 220, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** Every visible solid tile, with a glow for the two crystal kinds and a red pulse on overload. */
function drawIsland(ctx, game) {
  const { grid } = game.world;
  const { camera, field, time } = game;
  const x0 = Math.max(0, Math.floor(camera.x));
  const x1 = Math.min(grid.width - 1, Math.ceil(camera.x + camera.viewWidth));
  const y0 = Math.max(0, Math.floor(camera.y));
  const y1 = Math.min(grid.height - 1, Math.ceil(camera.y + camera.viewHeight));
  const scale = camera.scale;

  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const id = getCell(grid, x, y);
      if (id === 0) continue;
      const sx = (x - camera.x) * scale + camera.shakeX;
      const sy = (y - camera.y) * scale + camera.shakeY;
      const variation = grid.variation[y * grid.width + x];
      const texture = tileTexture(id, variation);

      if (id === KEEL || id === AMBER) {
        const block = blockOf(id);
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + x * 0.7 + y);
        ctx.save();
        ctx.globalAlpha = 0.16 + pulse * 0.2;
        ctx.fillStyle = block.glow;
        ctx.fillRect(sx - scale * 0.5, sy - scale * 0.5, scale * 2, scale * 2);
        ctx.restore();
      }

      ctx.drawImage(texture, sx, sy, scale, scale);

      const i = y * grid.width + x;
      const ratio = field.ratio[i];
      if (ratio > 1) {
        const heat = Math.min(1, (ratio - 1) * 0.8 + field.crack[i] * 0.6);
        ctx.save();
        ctx.globalAlpha = 0.18 + heat * 0.4;
        ctx.fillStyle = '#ff5a4a';
        ctx.fillRect(sx, sy, scale, scale);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#ffe1c9';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx + scale * 0.2, sy + scale * 0.1);
        ctx.lineTo(sx + scale * 0.48, sy + scale * 0.46);
        ctx.lineTo(sx + scale * 0.34, sy + scale * 0.72);
        ctx.lineTo(sx + scale * 0.62, sy + scale * 0.92);
        ctx.stroke();
        ctx.restore();
      } else if (ratio > 0.86) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 9 + x);
        ctx.strokeStyle = '#ffcf6a';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 1.5, sy + 1.5, scale - 3, scale - 3);
        ctx.restore();
      }

      // A rootrock seam glows faintly at the island's underside: the part the anchors hold.
      if (id === ROOT && getCell(grid, x, y + 1) === 0) {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 2 + x);
        ctx.fillStyle = '#8f6fe0';
        ctx.fillRect(sx, sy + scale - 3, scale, 3);
        ctx.restore();
      }
    }
  }

  // Overloaded blocks say so in the air above them: the twist has to be readable at a glance.
  let labels = 0;
  for (let y = y0; y <= y1 && labels < 4; y += 1) {
    for (let x = x0; x <= x1 && labels < 4; x += 1) {
      const i = y * grid.width + x;
      if (field.ratio[i] <= 1 || getCell(grid, x, y) === 0) continue;
      labels += 1;
      const sx = (x - camera.x) * scale + camera.shakeX;
      const sy = (y - camera.y) * scale + camera.shakeY;
      const text = `${Math.round(field.ratio[i] * 100)}%`;
      ctx.save();
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      const w = ctx.measureText(text).width + 12;
      const bx = sx + scale / 2 - w / 2;
      const by = sy - 20;
      ctx.fillStyle = 'rgba(40, 8, 12, 0.82)';
      ctx.fillRect(bx, by, w, 18);
      ctx.strokeStyle = 'rgba(255, 138, 116, 0.9)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 17);
      ctx.fillStyle = '#ff9b8a';
      ctx.textAlign = 'center';
      ctx.fillText(text, sx + scale / 2, by + 13);
      ctx.restore();
    }
  }
}

/** The sky anchor: a brass brazier on three legs with a cold flame and a beam of light. */
function drawAnchor(ctx, camera, run, time) {
  const base = tileToScreen(camera, ANCHOR.x, ANCHOR.y);
  const scale = camera.scale;
  const pulse = 0.55 + 0.45 * Math.sin(time * 2.2);
  ctx.save();
  // The beam: soft-sided, so it reads as light and not as a pillar of stone.
  const beam = ctx.createLinearGradient(base.x - scale * 1.8, 0, base.x + scale * 1.8, 0);
  beam.addColorStop(0, 'rgba(120, 240, 232, 0)');
  beam.addColorStop(0.5, `rgba(150, 250, 240, ${0.07 + pulse * 0.05})`);
  beam.addColorStop(1, 'rgba(120, 240, 232, 0)');
  ctx.fillStyle = beam;
  ctx.fillRect(base.x - scale * 1.8, 0, scale * 3.6, base.y);

  // Legs and bowl.
  ctx.strokeStyle = '#8f7a58';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(base.x - scale * 0.9, base.y + scale);
  ctx.lineTo(base.x - scale * 0.4, base.y - scale * 0.9);
  ctx.moveTo(base.x + scale * 0.9, base.y + scale);
  ctx.lineTo(base.x + scale * 0.4, base.y - scale * 0.9);
  ctx.moveTo(base.x, base.y + scale);
  ctx.lineTo(base.x, base.y - scale * 0.6);
  ctx.stroke();
  ctx.fillStyle = '#c8a978';
  ctx.fillRect(base.x - scale * 0.7, base.y - scale * 1.1, scale * 1.4, scale * 0.5);

  // The flame, cold and bright, taller with each delivery.
  const flameH = scale * (0.9 + run.delivered * 0.22);
  const glow = ctx.createRadialGradient(base.x, base.y - scale, 2, base.x, base.y - scale, scale * 2.6);
  glow.addColorStop(0, `rgba(190, 255, 250, ${0.55 + pulse * 0.2})`);
  glow.addColorStop(1, 'rgba(120, 240, 232, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(base.x, base.y - scale, scale * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8fffb';
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - flameH - scale * 0.9);
  ctx.quadraticCurveTo(base.x + scale * 0.5, base.y - scale * 0.9, base.x, base.y - scale * 0.7);
  ctx.quadraticCurveTo(base.x - scale * 0.5, base.y - scale * 0.9, base.x, base.y - flameH - scale * 0.9);
  ctx.fill();

  // Delivery pips floating over the bowl, one per keelstone already home.
  for (let i = 0; i < 5; i += 1) {
    ctx.globalAlpha = i < run.delivered ? 1 : 0.25;
    ctx.fillStyle = i < run.delivered ? '#8ff8ec' : '#6b6478';
    const px = base.x + (i - 2) * scale * 0.42;
    ctx.beginPath();
    ctx.arc(px, base.y - flameH - scale * 1.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The keelwright: a bundled coat, a lamplit hood, and the keelstone held over their head. */
function drawPlayer(ctx, camera, body, options) {
  const { carried, walkPhase, hurtTimer, facing, grounded } = options;
  const scale = camera.scale;
  const feetX = (body.x + body.width / 2 - camera.x) * scale + camera.shakeX;
  const feetY = (body.y + body.height - camera.y) * scale + camera.shakeY;
  const h = body.height * scale * 1.14;
  const w = body.width * scale * 1.14;
  const bob = grounded ? Math.sin(walkPhase) * 1.2 : -1;
  ctx.save();
  ctx.translate(feetX, feetY + bob);
  if (facing < 0) ctx.scale(-1, 1);
  if (hurtTimer > 0 && Math.floor(hurtTimer * 14) % 2 === 0) ctx.globalAlpha = 0.4;

  // Shadow under the boots.
  ctx.globalAlpha *= 0.9;
  ctx.fillStyle = 'rgba(6, 4, 14, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 1, w * 0.7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  const stride = grounded ? Math.sin(walkPhase) * w * 0.28 : w * 0.12;
  ctx.fillStyle = '#3b3550';
  ctx.fillRect(-w * 0.32 + stride, -h * 0.32, w * 0.26, h * 0.32);
  ctx.fillRect(w * 0.06 - stride, -h * 0.32, w * 0.26, h * 0.32);
  ctx.fillStyle = '#211d30';
  ctx.fillRect(-w * 0.36 + stride, -3, w * 0.34, 3);
  ctx.fillRect(w * 0.02 - stride, -3, w * 0.34, 3);

  // Coat.
  ctx.fillStyle = '#e0b872';
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, -h * 0.3);
  ctx.lineTo(w * 0.46, -h * 0.3);
  ctx.lineTo(w * 0.34, -h * 0.78);
  ctx.lineTo(-w * 0.34, -h * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8914f';
  ctx.fillRect(-w * 0.46, -h * 0.42, w * 0.92, h * 0.08);
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-w * 0.46, -h * 0.78, w * 0.92, h * 0.48);
  // The pick, carried low.
  ctx.strokeStyle = '#6b5236';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.4, -h * 0.52);
  ctx.lineTo(w * 0.72, -h * 0.66);
  ctx.stroke();
  ctx.strokeStyle = '#cfd8de';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.6, -h * 0.72);
  ctx.lineTo(w * 0.86, -h * 0.6);
  ctx.stroke();

  // Hood and lantern face.
  ctx.fillStyle = '#a54a51';
  ctx.beginPath();
  ctx.arc(0, -h * 0.82, w * 0.34, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-w * 0.34, -h * 0.82, w * 0.68, h * 0.12);
  ctx.fillStyle = '#1c1826';
  ctx.fillRect(-w * 0.2, -h * 0.79, w * 0.4, h * 0.09);
  const lamp = ctx.createRadialGradient(0, -h * 0.75, 1, 0, -h * 0.75, w * 1.5);
  lamp.addColorStop(0, 'rgba(255, 226, 150, 0.85)');
  lamp.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(w * 0.06, -h * 0.75, w * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-w * 0.06, -h * 0.77, w * 0.18, h * 0.04);

  // A carried keelstone hovers over the hood, the reason to walk home.
  if (carried) {
    const glow = 0.6 + 0.4 * Math.sin(walkPhase * 2);
    ctx.save();
    ctx.translate(0, -h * 1.12);
    ctx.shadowColor = '#5ef0e2';
    ctx.shadowBlur = 18 * glow;
    ctx.fillStyle = '#8ff8ec';
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.3);
    ctx.lineTo(w * 0.26, 0);
    ctx.lineTo(0, w * 0.3);
    ctx.lineTo(-w * 0.26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Debris: whole blocks coming down, with a trail so a fall reads before it lands. */
function drawDebris(ctx, camera, debris) {
  const scale = camera.scale;
  for (const piece of debris) {
    const sx = (piece.x - camera.x) * scale + camera.shakeX;
    const sy = (piece.y - camera.y) * scale + camera.shakeY;
    const texture = tileTexture(piece.id, piece.variant ?? 0);
    ctx.globalAlpha = 0.9;
    ctx.drawImage(texture, sx, sy, scale, scale);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffd7b0';
    ctx.fillRect(sx + scale * 0.2, sy - scale * 0.5, scale * 0.2, scale * 0.5);
  }
  ctx.globalAlpha = 1;
}

/** The aimed tile, with a colour that says what the click will do. */
function drawCursor(ctx, game) {
  const { camera, cursor, canReach, canPlace, canMine } = game;
  if (cursor.x < 0) return;
  const sx = (cursor.x - camera.x) * camera.scale + camera.shakeX;
  const sy = (cursor.y - camera.y) * camera.scale + camera.shakeY;
  const scale = camera.scale;
  let color = 'rgba(255,255,255,0.28)';
  if (canPlace) color = 'rgba(140, 255, 190, 0.85)';
  else if (canMine) color = 'rgba(255, 214, 130, 0.85)';
  else if (!canReach) color = 'rgba(255, 120, 120, 0.5)';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(sx + 1, sy + 1, scale - 2, scale - 2);
  ctx.restore();
}

/** Draw one frame of the game world. */
export function drawScene(ctx, game) {
  const { camera, run, time } = game;
  ctx.save();
  drawSky(ctx, camera, time);
  drawIsland(ctx, game);
  drawAnchor(ctx, camera, run, time);
  drawDebris(ctx, camera, game.debris);
  drawPlayer(ctx, camera, game.player, {
    carried: run.carried,
    walkPhase: game.walkPhase,
    hurtTimer: run.hurtTimer,
    facing: game.player.facing,
    grounded: game.player.grounded,
  });
  drawParticles(game.particles, ctx, camera);
  drawGloam(ctx, camera, game.gloamY, time);
  drawCursor(ctx, game);
  ctx.restore();
  return TILE;
}
