// The night sky: a gradient that deepens as calm rises, stars that come out one by
// one as the session dims, and the moon — the dial's own pale disc — behind it all.
// Every colour is mixed from the dusk and night palettes by the calm value, so the
// dimming is one smooth slide, never a jump.

import { FIELD, PALETTE } from './config.js';

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

/** A field of stars, scattered once per seed: position, size, and how late it appears. */
export function makeStars(random, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random.range(20, FIELD.width - 20),
      y: random.range(16, 470),
      r: random.range(0.6, 2.1),
      // Each star has its own calm threshold: the sky fills in gradually, not at once.
      appearsAt: random.range(0.08, 0.95),
      twinkle: random.range(0, Math.PI * 2),
    });
  }
  return stars;
}

/** Paint the sky, the moon disc, the stars and the hills for this calm value. */
export function drawSky(ctx, stars, calm, time) {
  const top = mix(PALETTE.duskTop, PALETTE.nightTop, calm);
  const horizon = mix(PALETTE.duskHorizon, PALETTE.nightHorizon, calm);
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, top);
  sky.addColorStop(0.62, horizon);
  sky.addColorStop(1, mix(PALETTE.duskGlow, PALETTE.nightHorizon, calm));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars: each one fades in past its own threshold, then twinkles slowly.
  for (const star of stars) {
    const depth = Math.max(0, (calm - star.appearsAt) / (1 - star.appearsAt));
    if (depth <= 0) continue;
    const twinkle = 0.75 + 0.25 * Math.sin(time * 0.7 + star.twinkle);
    ctx.globalAlpha = depth * twinkle * 0.9;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Hills on the horizon, darkening as the night deepens.
  ctx.fillStyle = mix('#3a3350', '#0a0e20', calm);
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, 640);
  ctx.quadraticCurveTo(320, 596, 640, 632);
  ctx.quadraticCurveTo(960, 668, 1280, 624);
  ctx.lineTo(1280, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

/** The moon: a pale disc behind the dial, with three soft craters and a halo. */
export function drawMoon(ctx, x, y, radius, calm) {
  const halo = ctx.createRadialGradient(x, y, radius * 0.7, x, y, radius * 1.35);
  halo.addColorStop(0, `rgba(244, 234, 210, ${0.22 - 0.1 * calm})`);
  halo.addColorStop(1, 'rgba(244, 234, 210, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  // Craters: soft, low-contrast, so the moon reads calm, never busy.
  ctx.fillStyle = PALETTE.moonShade;
  const craters = [[-0.34, -0.22, 0.16], [0.3, 0.12, 0.11], [-0.08, 0.38, 0.13]];
  for (const [dx, dy, r] of craters) {
    ctx.beginPath();
    ctx.arc(x + dx * radius, y + dy * radius, r * radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
