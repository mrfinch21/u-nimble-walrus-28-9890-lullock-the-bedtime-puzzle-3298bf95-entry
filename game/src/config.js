// Lullock — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so nothing below
// depends on the screen size. Everything here is slow on purpose: the whole session
// is one unhurried wind-down, so all times are in seconds and all motion is gentle.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon dial: eight star pieces ride a ring around this centre. */
export const DIAL = {
  x: 640,
  y: 392,
  moonRadius: 268,
  ringRadius: 196,
  pieceRadius: 30,
  pieces: 8,
  /** A piece settles when its angle is within this many radians of its home slot. */
  snapWindow: 0.055,
  /** The ring's spin decays by this factor every fixed step while untouched. */
  friction: 0.94,
  /** The fastest the ring may spin, radians per second: slow, always slow. */
  maxSpin: 0.9,
};

/** How the scene dims as pieces settle: calm runs 0 (dusk) to 1 (deep night). */
export const CALM = {
  /** Calm eases toward the settled share this quickly, per fixed step. */
  ease: 0.012,
  /** The pad's volume at dusk and at deep night: it quiets, never stops outright. */
  volumeStart: 0.16,
  volumeEnd: 0.045,
};

/** The closing breathing cue: four slow breaths, 4 s in and 6 s out. */
export const BREATH = {
  inSeconds: 4,
  outSeconds: 6,
  breaths: 4,
  /** A short hush between the last settled star and the first breath. */
  settlePause: 1.6,
};

export const PALETTE = {
  duskTop: '#2c3560',
  duskHorizon: '#8a6a86',
  duskGlow: '#d99a6c',
  nightTop: '#05070f',
  nightHorizon: '#111a33',
  moon: '#f4ead2',
  moonShade: '#ddd2b4',
  wood: '#6d4c33',
  woodDark: '#4a3220',
  brass: '#c9a86a',
  star: '#ffe9a8',
  starSettled: '#fff3c4',
  text: '#f2ead8',
  muted: '#b9aec4',
  breathRing: '#e8ddc0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
