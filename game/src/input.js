// Input: the pointer and the keyboard, translated into canvas coordinates and into
// the few actions Lullock has — begin, turn, confirm. Dragging is the whole game:
// the pointer's angle around the dial centre is what turns it.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_LEFT = 2;
export const ACTION_RIGHT = 4;

export function createInput(canvas) {
  const keys = new Set();
  let queue = 0;
  let pointer = { x: 0, y: 0, down: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointer = { ...toCanvas(event), down: true };
    queue |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer.down) pointer = { ...toCanvas(event), down: true };
  });
  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  canvas.addEventListener('pointercancel', () => {
    pointer.down = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') queue |= ACTION_CONFIRM;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  function direction() {
    let d = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) d -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) d += 1;
    return d;
  }

  /** The actions queued since the last call, then cleared. */
  function takeActions() {
    const actions = queue;
    queue = 0;
    return actions;
  }

  /** The pointer's current canvas position and whether it is held down. */
  function readPointer() {
    return pointer;
  }

  return { takeActions, readPointer, direction };
}
