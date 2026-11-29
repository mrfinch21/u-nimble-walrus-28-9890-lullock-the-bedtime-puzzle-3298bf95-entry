// The screenshot scenes behind ?shot=start|mid|end. Each one drives the real session
// forward through its own rules — the dial is turned in small steps until stars
// settle, the calm eases to match, the breathing cue is stepped to mid-inhale —
// so the frame is what a real session looks like at that moment, and the same seed
// always gives the same frame.

import { BREATH, STEP } from './config.js';
import { startBreath, stepBreath } from './breath.js';
import { endDrag, stepPuzzle } from './puzzle.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One small turn of the dial, then one puzzle step: the settle check runs on it. */
function turnDial(session) {
  session.puzzle.angle += 0.02;
  stepPuzzle(session.puzzle, STEP);
}

/** Turn the dial until `count` stars are home (or the dial has gone round twice). */
function settleStars(session, count) {
  let turns = 0;
  while (session.puzzle.settledCount < count && turns < 700) {
    turnDial(session);
    turns += 1;
  }
  endDrag(session.puzzle);
  session.calm = session.puzzle.settledCount / session.puzzle.pieces.length;
}

/**
 * Set `session` to the named scene (start, mid or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, session) {
  if (name === 'mid') {
    settleStars(session, 4);
    session.screen = SCREEN_PLAY;
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    settleStars(session, 8);
    startBreath(session.breath);
    // Step the cue to the middle of its first slow inhale: the ring half-grown,
    // the words reading "Breathe in…", the sky at its darkest.
    let guard = 0;
    while (session.breath.phase !== 'breathing' && guard < 600) {
      stepBreath(session.breath, STEP);
      guard += 1;
    }
    guard = 0;
    while (session.breath.t < BREATH.inSeconds / 2 && guard < 600) {
      stepBreath(session.breath, STEP);
      guard += 1;
    }
    session.screen = SCREEN_PLAY;
    return SCREEN_PLAY;
  }
  // start: the title over a fresh dusk dial, nothing settled yet.
  session.screen = SCREEN_TITLE;
  return SCREEN_TITLE;
}
