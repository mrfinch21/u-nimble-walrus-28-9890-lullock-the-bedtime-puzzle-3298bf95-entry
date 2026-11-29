// The closing breathing cue. After the last star settles, a short hush, then a soft
// ring breathes: four slow breaths, four seconds in and six seconds out, with the
// words to match. Nothing counts down and nothing can fail; when the fourth breath
// ends, the session simply says goodnight.

import { BREATH, FIELD, PALETTE } from './config.js';

export const BREATH_IDLE = 'idle';
export const BREATH_PAUSE = 'pause';
export const BREATH_BREATHING = 'breathing';
export const BREATH_DONE = 'done';

export function createBreath() {
  return {
    phase: BREATH_IDLE,
    /** Seconds spent in the current phase. */
    t: 0,
    /** Breaths fully completed. */
    done: 0,
    /** 0 at the start of an inhale, 1 at its end: the ring's size follows this. */
    swell: 0,
    /** True on an inhale, false on an exhale. */
    inhaling: true,
  };
}

/** Begin the hush that comes before the first breath. */
export function startBreath(breath) {
  breath.phase = BREATH_PAUSE;
  breath.t = 0;
  breath.done = 0;
  breath.swell = 0;
  breath.inhaling = true;
}

/** Advance the cue one fixed step; returns 'breath' when a new breath starts. */
export function stepBreath(breath, dt) {
  if (breath.phase === BREATH_PAUSE) {
    breath.t += dt;
    if (breath.t >= BREATH.settlePause) {
      breath.phase = BREATH_BREATHING;
      breath.t = 0;
      return 'breath';
    }
    return null;
  }
  if (breath.phase !== BREATH_BREATHING) return null;
  breath.t += dt;
  const span = breath.inhaling ? BREATH.inSeconds : BREATH.outSeconds;
  const frac = Math.min(1, breath.t / span);
  breath.swell = breath.inhaling ? frac : 1 - frac;
  if (frac >= 1) {
    if (breath.inhaling) {
      breath.inhaling = false;
      breath.t = 0;
    } else {
      breath.done += 1;
      if (breath.done >= BREATH.breaths) {
        breath.phase = BREATH_DONE;
        breath.swell = 0;
      } else {
        breath.inhaling = true;
        breath.t = 0;
        return 'breath';
      }
    }
  }
  return null;
}

/** The words the cue shows right now, or null while it is still a hush. */
export function breathWords(breath) {
  if (breath.phase === BREATH_BREATHING) return breath.inhaling ? 'Breathe in…' : 'Breathe out…';
  if (breath.phase === BREATH_DONE) return 'Goodnight.';
  return null;
}

/** Paint the breathing ring and its words over the darkened dial. */
export function drawBreath(ctx, breath) {
  if (breath.phase === BREATH_IDLE) return;
  // A veil, so the dial rests and the breath is all there is to watch.
  ctx.fillStyle = 'rgba(5, 7, 15, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  const cy = 380;
  const base = 74;
  const radius = base + breath.swell * 58;
  ctx.strokeStyle = PALETTE.breathRing;
  ctx.globalAlpha = 0.25 + 0.55 * breath.swell;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.12 + 0.1 * breath.swell;
  ctx.fillStyle = PALETTE.breathRing;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const words = breathWords(breath);
  if (words) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'italic 34px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(words, cx, cy);
  }
  if (breath.phase === BREATH_DONE) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Tap anywhere to play again', cx, cy + 108);
  }
}
