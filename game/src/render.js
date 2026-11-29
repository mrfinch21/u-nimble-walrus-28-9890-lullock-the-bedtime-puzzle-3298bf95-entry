// The renderer: one canvas, one painter. It draws the sky, the moon dial with its
// sockets and star pieces, the hint line, and the breathing cue over the top. The
// title screen is the same scene with its words on it — the session never leaves
// the night sky it started in.

import { DIAL, FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { pieceAngle } from './puzzle.js';
import { drawBreath } from './breath.js';
import { drawMoon, drawSky } from './sky.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

const TAU = Math.PI * 2;

/** A five-pointed star path, centred on (x, y), pointing up. */
function starPath(ctx, x, y, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    scale.x = canvas.width / FIELD.width;
    scale.y = canvas.height / FIELD.height;
  }

  function drawSockets(puzzle) {
    for (const piece of puzzle.pieces) {
      if (piece.settled) continue;
      const x = DIAL.x + Math.sin(piece.home) * DIAL.ringRadius;
      const y = DIAL.y - Math.cos(piece.home) * DIAL.ringRadius;
      ctx.strokeStyle = 'rgba(201, 168, 106, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, DIAL.pieceRadius + 6, 0, TAU);
      ctx.stroke();
    }
  }

  function drawPiece(puzzle, piece) {
    const angle = pieceAngle(puzzle, piece);
    const x = DIAL.x + Math.sin(angle) * DIAL.ringRadius;
    const y = DIAL.y - Math.cos(angle) * DIAL.ringRadius;
    if (piece.settled && piece.glow > 0) {
      ctx.save();
      ctx.shadowColor = PALETTE.starSettled;
      ctx.shadowBlur = 26 * piece.glow;
      starPath(ctx, x, y, DIAL.pieceRadius, DIAL.pieceRadius * 0.45);
      ctx.fillStyle = PALETTE.starSettled;
      ctx.fill();
      ctx.restore();
    } else {
      starPath(ctx, x, y, DIAL.pieceRadius, DIAL.pieceRadius * 0.45);
      ctx.fillStyle = PALETTE.star;
      ctx.fill();
    }
    // A small dark heart, so the star reads as a piece, not a blob of light.
    ctx.fillStyle = 'rgba(74, 50, 32, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, TAU);
    ctx.fill();
  }

  function drawDial(puzzle) {
    // The wooden ring the pieces ride on.
    ctx.strokeStyle = PALETTE.wood;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.ringRadius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.ringRadius - 14, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.ringRadius + 14, 0, TAU);
    ctx.stroke();
    // Brass ticks around the ring, one per piece's home.
    for (const piece of puzzle.pieces) {
      const x1 = DIAL.x + Math.sin(piece.home) * (DIAL.ringRadius - 20);
      const y1 = DIAL.y - Math.cos(piece.home) * (DIAL.ringRadius - 20);
      const x2 = DIAL.x + Math.sin(piece.home) * (DIAL.ringRadius + 20);
      const y2 = DIAL.y - Math.cos(piece.home) * (DIAL.ringRadius + 20);
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    drawSockets(puzzle);
    for (const piece of puzzle.pieces) drawPiece(puzzle, piece);
    // The dial's hub: a small crescent, the handle the eye rests on.
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, 34, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.nightTop;
    ctx.beginPath();
    ctx.arc(DIAL.x + 12, DIAL.y - 6, 30, 0, TAU);
    ctx.fill();
  }

  function draw(state) {
    ctx.setTransform(scale.x, 0, 0, scale.y, 0, 0);
    const { stars, puzzle, calm, screen, breath, time } = state;
    drawSky(ctx, stars, calm, time);
    drawMoon(ctx, DIAL.x, DIAL.y, DIAL.moonRadius, calm);
    drawDial(puzzle);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `64px ${FONT}`;
      ctx.fillText('Lullock', FIELD.width / 2, 92);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `20px ${FONT_UI}`;
      ctx.fillText('Turn the moon dial, slowly. Settle all eight stars. Then breathe.', FIELD.width / 2, 138);
      ctx.fillStyle = PALETTE.star;
      ctx.font = `italic 22px ${FONT}`;
      ctx.fillText('Tap to begin', FIELD.width / 2, 668);
    } else {
      const settled = puzzle.settledCount;
      ctx.fillStyle = PALETTE.muted;
      ctx.globalAlpha = Math.max(0, 0.9 - calm * 0.7);
      ctx.font = `18px ${FONT_UI}`;
      if (settled === 0) ctx.fillText('Drag the dial, gently — or use the arrow keys', FIELD.width / 2, 668);
      else if (settled < DIAL.pieces) ctx.fillText(`${settled} of ${DIAL.pieces} stars home — no hurry`, FIELD.width / 2, 668);
      ctx.globalAlpha = 1;
    }
    drawBreath(ctx, breath);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
