// The title screen: the game's name, one line of what it is, the counts that say how much there is,
// the controls, and the twist stated plainly. Drawn over the live island behind it.

import { TITLE, TAGLINE, VIEW } from '../config.js';

export function drawTitleScreen(ctx, time) {
  ctx.save();
  const veil = ctx.createLinearGradient(0, 0, VIEW.width, 0);
  veil.addColorStop(0, 'rgba(8, 6, 18, 0.94)');
  veil.addColorStop(0.62, 'rgba(8, 6, 18, 0.72)');
  veil.addColorStop(1, 'rgba(8, 6, 18, 0.3)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // The name, with a cold keelstone shine sliding across it.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 104px "Segoe UI", system-ui, sans-serif';
  const shine = ctx.createLinearGradient(120, 150, 700, 250);
  shine.addColorStop(0, '#f7f0df');
  shine.addColorStop(0.45, '#8ff8ec');
  shine.addColorStop(1, '#c9a6ff');
  ctx.fillStyle = shine;
  ctx.fillText(TITLE, 98, 212);

  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.82)';
  ctx.fillText('a voxel sandbox where every block carries the weight above it', 102, 256);

  ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8ff8ec';
  ctx.fillText(TAGLINE, 102, 296);

  // The twist, stated as the rule it changes.
  ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.5)';
  ctx.fillText('THE TWIST', 102, 350);
  const lines = [
    'Stack weight and the column cracks, then falls.',
    'A block pressed between neighbours carries twice as much:',
    'brace wide at the bottom, or your tower is a grave.',
  ];
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4ecdd';
  lines.forEach((line, i) => ctx.fillText(line, 102, 384 + i * 32));

  // Goal and end, side by side.
  const cards = [
    { head: 'THE GOAL', body: ['Mine five keelstones out of the sky', 'and carry each home to the anchor.'] },
    { head: 'THE END', body: ['The gloam climbs from below.', 'Crushed, swallowed or void: press R.'] },
  ];
  cards.forEach((card, i) => {
    const x = 102 + i * 372;
    const y = 546;
    ctx.fillStyle = 'rgba(16, 12, 30, 0.75)';
    ctx.strokeStyle = 'rgba(190, 176, 220, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect?.(x, y, 344, 92, 10);
    if (!ctx.roundRect) ctx.rect(x, y, 344, 92);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(244, 236, 221, 0.5)';
    ctx.fillText(card.head, x + 18, y + 26);
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#e8e0ff';
    card.body.forEach((line, j) => ctx.fillText(line, x + 18, y + 52 + j * 22));
  });

  // Controls.
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.55)';
  ctx.fillText('A D walk   ·   SPACE jump   ·   HOLD LMB dig   ·   RMB place   ·   1 2 3 block   ·   R restart', 102, 682);

  // Start prompt, pulsing so it is the first thing read.
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const prompt = 'PRESS SPACE OR CLICK TO BUILD';
  const w = ctx.measureText(prompt).width;
  ctx.fillStyle = 'rgba(255, 233, 168, 0.12)';
  ctx.fillRect(98, 494, w + 34, 40);
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(98.5, 494.5, w + 33, 39);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(prompt, 116, 522);
  ctx.globalAlpha = 1;

  // A small credit, in the game's own voice.
  ctx.textAlign = 'right';
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.35)';
  ctx.fillText('an original game · blocks, art and sound drawn in code', VIEW.width - 28, VIEW.height - 22);
  ctx.restore();
}
