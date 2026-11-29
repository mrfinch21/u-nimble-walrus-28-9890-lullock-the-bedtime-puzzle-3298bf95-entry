// Lullock's sound: nothing is a file. A soft two-voice pad is synthesized with the
// Web Audio API, and every sound is gentle by construction — low volume, slow
// attacks, long decays. Audio only starts after the player's first gesture (the
// browser's rule), and in screenshot mode it never starts at all.

import { CALM } from './config.js';

/** The pad's two voices, a fifth apart, through one lowpass filter and one gain. */
const VOICES = [
  { freq: 174.61, type: 'sine' }, // F3
  { freq: 261.63, type: 'sine' }, // C4
];

export function createAudio() {
  let ctx = null;
  let gain = null;
  let filter = null;
  let started = false;

  /** Start the pad. Safe to call before any gesture: it waits, silently, until one. */
  function start() {
    if (started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      gain = ctx.createGain();
      gain.gain.value = 0;
      filter.connect(gain);
      gain.connect(ctx.destination);
      for (const voice of VOICES) {
        const osc = ctx.createOscillator();
        osc.type = voice.type;
        osc.frequency.value = voice.freq;
        osc.connect(filter);
        osc.start();
      }
      started = true;
      // Fade in over eight slow seconds: nothing here ever starts loud.
      gain.gain.linearRampToValueAtTime(CALM.volumeStart, ctx.currentTime + 8);
    } catch {
      ctx = null; // No audio on this machine: the session is silent, still complete.
    }
  }

  /** Calm runs 0 (dusk) to 1 (deep night): the pad quiets and darkens with it. */
  function setCalm(calm) {
    if (!ctx || !gain || !filter) return;
    const volume = CALM.volumeStart + (CALM.volumeEnd - CALM.volumeStart) * calm;
    const cutoff = 620 - 320 * calm;
    gain.gain.linearRampToValueAtTime(Math.max(volume, 0.001), ctx.currentTime + 2);
    filter.frequency.linearRampToValueAtTime(cutoff, ctx.currentTime + 2);
  }

  /** One soft chime when a star settles: a sine that blooms, then fades over 3 s. */
  function chime(step) {
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      // Each settled star sings a little higher up the same soft scale.
      const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
      osc.frequency.value = scale[Math.min(step, scale.length - 1)];
      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(0, ctx.currentTime);
      noteGain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.4);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3);
      osc.connect(noteGain);
      noteGain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 3.1);
    } catch {
      // A missed chime is nothing: the session goes on quietly.
    }
  }

  /** A low breath tone that swells with each inhale and ebbs with each exhale. */
  function breathTone(phase) {
    if (!ctx || !gain) return;
    try {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 130.81;
      const toneGain = ctx.createGain();
      const peak = 0.05 + 0.03 * phase;
      toneGain.gain.setValueAtTime(0, ctx.currentTime);
      toneGain.gain.linearRampToValueAtTime(peak, ctx.currentTime + 2);
      toneGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 5);
      osc.connect(toneGain);
      toneGain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 5.1);
    } catch {
      // Silence is an acceptable breath cue too.
    }
  }

  return { start, setCalm, chime, breathTone };
}
