// Dust, chips, sparks, gloam motes and score pops: everything short-lived on screen. Also owns the
// camera shake the whole game reads, so a collapse is felt as well as seen.

/** A particle field with a fixed ceiling, recycled rather than grown. */
export function createParticles(limit = 420) {
  return { items: [], limit, shake: 0, shakeLife: 0 };
}

function add(field, particle) {
  if (field.items.length >= field.limit) field.items.shift();
  field.items.push(particle);
}

/** A burst of square chips, thrown out from a tile. */
export function burst(field, x, y, color, count = 10, options = {}) {
  const { speed = 5, life = 0.7, size = 0.16, gravity = 18, glow = false, spread = Math.PI * 2, angle = 0 } = options;
  for (let i = 0; i < count; i += 1) {
    const a = angle + (Math.random() - 0.5) * spread;
    const v = speed * (0.35 + Math.random() * 0.9);
    add(field, {
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - speed * 0.3,
      life: life * (0.6 + Math.random() * 0.7),
      max: life,
      size: size * (0.6 + Math.random() * 0.8),
      color,
      gravity,
      glow,
    });
  }
}

/** A rising mote: the gloam's own weather, spawned along its edge. */
export function mote(field, x, y, color) {
  add(field, {
    x,
    y,
    vx: (Math.random() - 0.5) * 0.8,
    vy: -0.4 - Math.random() * 1.2,
    life: 1.4 + Math.random() * 1.6,
    max: 3,
    size: 0.06 + Math.random() * 0.12,
    color,
    gravity: -0.4,
    glow: true,
  });
}

/** One ring of light, drawn as a growing circle: a delivery, a heart lost, a block giving way. */
export function ring(field, x, y, color) {
  add(field, { x, y, vx: 0, vy: 0, life: 0.55, max: 0.55, size: 0.4, color, gravity: 0, glow: true, ring: true });
}

export function shake(field, amount, seconds = 0.35) {
  field.shake = Math.max(field.shake, amount);
  field.shakeLife = Math.max(field.shakeLife, seconds);
}

export function stepParticles(field, dt) {
  for (const p of field.items) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.ring) p.size += dt * 3.4;
  }
  field.items = field.items.filter((p) => p.life > 0);
  field.shakeLife = Math.max(0, field.shakeLife - dt);
  if (field.shakeLife === 0) field.shake = 0;
  else field.shake *= 0.9;
}

/** Draw every particle in world space, the field's shake already applied by the camera. */
export function drawParticles(field, ctx, camera) {
  ctx.save();
  for (const p of field.items) {
    const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.0001, p.max)));
    const sx = (p.x - camera.x) * camera.scale;
    const sy = (p.y - camera.y) * camera.scale;
    if (p.ring) {
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * camera.scale, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.glow) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
    } else {
      ctx.shadowBlur = 0;
    }
    const size = p.size * camera.scale;
    ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
  }
  ctx.restore();
}
