// Boot and the one loop: input is read every frame, the session advances in fixed
// 1/60 s steps, and the renderer paints what is there. The session moves through
// three screens — title, play, and the breathing cue that closes it — and then,
// with one tap, it begins again.
//
// ?seed=N fixes the sky and the pieces' scatter. ?shot=start|mid|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { CALM, DIAL, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createBreath, startBreath, stepBreath } from './breath.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { beginDrag, createPuzzle, dragTo, endDrag, nudge, resetPuzzle, stepPuzzle } from './puzzle.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { makeStars } from './sky.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const audio = createAudio();
const session = {
  stars: makeStars(random, 150),
  puzzle: createPuzzle(random),
  breath: createBreath(),
  screen: SCREEN_TITLE,
  /** 0 at dusk, 1 at deep night: eases toward the settled share, never jumps. */
  calm: 0,
  time: 0,
};
const renderer = createRenderer(canvas);

/** The live session, for playtests over CDP: state, progress and the breathing cue. */
window.__lullock = session;

function runShot(name) {
  const screen = stageShot(name, session);
  session.screen = screen;
  let painted = 0;
  function paint() {
    renderer.draw(session);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let wasDown = false;
  let announcedSettled = -1;

  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    audio.start();
    session.screen = SCREEN_PLAY;
    announce('Playing. Drag the dial, gently.');
  }

  function restartSession() {
    resetPuzzle(session.puzzle, random);
    session.breath = createBreath();
    session.calm = 0;
    session.screen = SCREEN_PLAY;
    announcedSettled = -1;
    announce('Playing again. Drag the dial, gently.');
  }

  function step(dt) {
    const pointer = input.readPointer();
    const dir = input.direction();
    if (session.screen === SCREEN_PLAY) {
      if (pointer.down && !wasDown) beginDrag(session.puzzle, pointer.x, pointer.y);
      if (pointer.down) dragTo(session.puzzle, pointer.x, pointer.y);
      if (!pointer.down && wasDown) endDrag(session.puzzle);
      if (dir !== 0) nudge(session.puzzle, dir, dt);
      const settledNow = stepPuzzle(session.puzzle, dt);
      for (const piece of settledNow) {
        audio.chime(piece.index);
        announce(`${session.puzzle.settledCount} of ${DIAL.pieces} stars home.`);
      }
      if (session.puzzle.settledCount === DIAL.pieces && session.breath.phase === 'idle') {
        startBreath(session.breath);
        announce('All eight stars home. Breathe with the ring.');
      }
    }
    wasDown = pointer.down;

    // The dimming eases toward the settled share: the sky darkens star by star.
    const target = session.puzzle.settledCount / DIAL.pieces;
    session.calm += (target - session.calm) * CALM.ease;
    if (Math.abs(target - session.calm) < 0.0005) session.calm = target;
    audio.setCalm(session.calm);

    const breathEvent = stepBreath(session.breath, dt);
    if (breathEvent === 'breath') audio.breathTone(session.breath.swell);
    if (session.breath.phase === 'done' && announcedSettled !== -2) {
      announcedSettled = -2;
      announce('Goodnight. Tap anywhere to play again.');
    }
    session.time += dt;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (session.screen === SCREEN_TITLE) beginSession();
      else if (session.breath.phase === 'done') restartSession();
    }
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(session);
  }

  // Leaving the tab rests the session: the dial's spin is dropped, not replayed.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) session.puzzle.spin = 0;
  });

  announce('Lullock. Tap to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
