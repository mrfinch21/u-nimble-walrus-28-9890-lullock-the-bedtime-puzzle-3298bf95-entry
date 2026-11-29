// The puzzle itself: one moon dial, eight star pieces, eight home slots. The player
// turns the dial slowly — drag around its centre, or nudge it with the arrow keys —
// and a piece settles, with a soft click, when its slow turn carries it home. A
// settled piece never moves again. There is no score, no timer and no fail state:
// the only progress is settled stars, and the only end is all eight home.
//
// Angles are radians, measured from the top of the dial, clockwise.

import { DIAL } from './config.js';

const TAU = Math.PI * 2;

/** The smallest signed turn from angle a to angle b, in (-PI, PI]. */
export function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

/** One star piece: its offset on the ring, its home slot, and whether it is home. */
function makePiece(index, random) {
  const home = (index / DIAL.pieces) * TAU;
  // Start scattered: each piece begins a little way from home, in a random direction,
  // so the first turns are gentle exploration, never a solved dial.
  const startGap = (0.5 + random() * 0.9) * (random() < 0.5 ? 1 : -1);
  return {
    index,
    home,
    offset: home + startGap,
    settled: false,
    // How far into its settling glow the piece is, 0 to 1: the glow blooms slowly.
    glow: 0,
  };
}

export function createPuzzle(random) {
  const pieces = [];
  for (let i = 0; i < DIAL.pieces; i += 1) pieces.push(makePiece(i, random));
  return {
    pieces,
    /** The ring's total turn, radians. Dragging adds to it; friction slows it. */
    angle: 0,
    /** The ring's spin, radians per second. Capped slow: the dial never whirls. */
    spin: 0,
    settledCount: 0,
    /** The angle of the pointer's last drag position, for turn deltas. Null when idle. */
    dragAngle: null,
  };
}

/** Where a piece sits on the dial right now, in world radians. */
export function pieceAngle(puzzle, piece) {
  if (piece.settled) return piece.home;
  return (piece.offset + puzzle.angle) % TAU;
}

/** The pointer went down at (x, y): remember the drag angle around the dial centre. */
export function beginDrag(puzzle, x, y) {
  puzzle.dragAngle = Math.atan2(y - DIAL.y, x - DIAL.x) + Math.PI / 2;
}

/** The pointer moved to (x, y) while dragging: turn the dial by the pointer's turn.
 * The turn is clamped small per move: even a hurried hand can only turn the dial
 * gently, so the session stays slow whatever the player does. */
export function dragTo(puzzle, x, y) {
  if (puzzle.dragAngle === null) return;
  const now = Math.atan2(y - DIAL.y, x - DIAL.x) + Math.PI / 2;
  const delta = angleDelta(puzzle.dragAngle, now);
  puzzle.dragAngle = now;
  const gentle = Math.max(-0.03, Math.min(0.03, delta));
  puzzle.angle += gentle;
  puzzle.spin = Math.max(-DIAL.maxSpin, Math.min(DIAL.maxSpin, gentle * 60));
}

/** The pointer lifted: the dial keeps its spin for a moment, then friction stops it. */
export function endDrag(puzzle) {
  puzzle.dragAngle = null;
}

/** Nudge the dial with the keyboard: a slow, steady turn while the key is held. */
export function nudge(puzzle, direction, dt) {
  puzzle.angle += direction * 0.35 * dt;
  puzzle.spin = direction * 0.35;
}

/**
 * Advance the puzzle one fixed step. Returns the pieces that settled on this step,
 * so the caller can chime and glow for each one.
 */
export function stepPuzzle(puzzle, dt) {
  const settledNow = [];
  if (puzzle.dragAngle === null) {
    puzzle.angle += puzzle.spin * dt;
    puzzle.spin *= DIAL.friction;
    if (Math.abs(puzzle.spin) < 0.001) puzzle.spin = 0;
  }
  for (const piece of puzzle.pieces) {
    if (piece.settled) {
      if (piece.glow < 1) piece.glow = Math.min(1, piece.glow + dt * 0.5);
      continue;
    }
    const diff = angleDelta(piece.home, pieceAngle(puzzle, piece));
    if (Math.abs(diff) < DIAL.snapWindow) {
      piece.settled = true;
      piece.glow = 0.15;
      puzzle.settledCount += 1;
      settledNow.push(piece);
    }
  }
  return settledNow;
}

/** Scatter the pieces again for another session: new gaps, no settled stars. */
export function resetPuzzle(puzzle, random) {
  puzzle.angle = 0;
  puzzle.spin = 0;
  puzzle.settledCount = 0;
  puzzle.dragAngle = null;
  for (const piece of puzzle.pieces) {
    const fresh = makePiece(piece.index, random);
    piece.offset = fresh.offset;
    piece.settled = false;
    piece.glow = 0;
  }
}
