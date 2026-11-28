// The end screen for both outcomes: what did it, the score, and the run's numbers, then the way back
// in. It reads the same whether the tower fell on you, the gloam took the island or the anchor holds.

import { VIEW } from '../config.js';

function statCell(ctx, x, y, label, value, tone = '#f4ecdd') {
  ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.5)';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = tone;
  ctx.fillText(value, x, y + 38);
}

export function drawGameOver(ctx, game, best, isNewBest) {
  const { run } = game;
  const won = run.mode === 'won';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(6, 18, 20, 0.82)' : 'rgba(12, 6, 16, 0.85)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const title = won ? 'THE ANCHOR HOLDS' : 'THE ISLAND LETS GO';
  ctx.font = '900 76px "Segoe UI", system-ui, sans-serif';
  const grad = ctx.createLinearGradient(96, 140, 760, 210);
  if (won) {
    grad.addColorStop(0, '#f7f0df');
    grad.addColorStop(1, '#8ff8ec');
  } else {
    grad.addColorStop(0, '#f7f0df');
    grad.addColorStop(1, '#ff8a74');
  }
  ctx.fillStyle = grad;
  ctx.fillText(title, 96, 176);

  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.82)';
  const cause = won ? 'All five keelstones hang from the anchor again.' : run.cause;
  ctx.fillText(cause, 100, 218);

  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.45)';
  ctx.fillText(won ? 'FINAL SCORE' : 'SCORE', 100, 286);
  ctx.font = '900 82px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4ecdd';
  ctx.fillText(String(run.score), 98, 362);
  if (isNewBest) {
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'left';
    ctx.fillText('NEW BEST', 100, 392);
  } else if (best > 0) {
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(244, 236, 221, 0.5)';
    ctx.fillText(`BEST ${best}`, 100, 392);
  }

  const cells = [
    ['KEELSTONES', `${run.delivered}/5`, '#8ff8ec'],
    ['SPIRE', `${run.heightBest} m`, '#f4ecdd'],
    ['BLOCKS SET', String(run.placed), '#f4ecdd'],
    ['COLLAPSES', String(run.collapsed), run.collapsed > 6 ? '#ff8a74' : '#f4ecdd'],
    ['MINED', String(run.mined), '#f4ecdd'],
    ['TIME', `${Math.floor(run.time / 60)}:${String(Math.floor(run.time % 60)).padStart(2, '0')}`, '#ffc077'],
  ];
  const gridTop = 452;
  cells.forEach(([label, value, tone], i) => {
    const x = 100 + (i % 3) * 240;
    const y = gridTop + Math.floor(i / 3) * 92;
    statCell(ctx, x, y, label, value, tone);
  });

  // One line of advice on the right: the next tower starts here, so the run has somewhere to go.
  const tipX = VIEW.width - 372;
  ctx.fillStyle = 'rgba(16, 12, 30, 0.8)';
  ctx.strokeStyle = 'rgba(190, 176, 220, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect?.(tipX, 292, 332, 116, 10);
  if (!ctx.roundRect) ctx.rect(tipX, 292, 332, 116);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.5)';
  ctx.fillText('NEXT SPIRE', tipX + 18, 318);
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#e8e0ff';
  ctx.fillText('A girder footing spreads the load.', tipX + 18, 348);
  ctx.fillText('Two wide at the foot, never one.', tipX + 18, 370);
  ctx.fillText('Each delivery forges the next girders.', tipX + 18, 392);

  const pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
  ctx.globalAlpha = pulse;
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('PRESS R TO REBUILD THE SPIRE', 100, 664);
  ctx.globalAlpha = 1;

  ctx.textAlign = 'right';
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 236, 221, 0.35)';
  ctx.fillText('LOADSTONE · every block carries the weight above it', VIEW.width - 40, VIEW.height - 28);
  ctx.restore();
}
