// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock is a bedtime puzzle: everything here is slow, soft and low-contrast.

export const FIELD = { width: 1280, height: 720 };
export const CENTRE = { x: 640, y: 356 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The three rings, outside in. Each ring turns slowly and settles when its gold crescent
 *  reaches the marker at the top (twelve o'clock). */
export const RINGS = [
  { name: 'star ring', radius: 252, segments: 8, key: 0, glyph: 'star' },
  { name: 'moon ring', radius: 186, segments: 8, key: 3, glyph: 'moon' },
  { name: 'firefly ring', radius: 120, segments: 8, key: 5, glyph: 'firefly' },
];

/** How close (radians) a ring must be to its target before it gently snaps home. */
export const SNAP_WINDOW = 0.09;
/** Seconds the snap easing takes once a ring is inside the window. */
export const SNAP_SECONDS = 0.9;
/** Keyboard turning speed, radians per second: deliberately unhurried. */
export const KEY_TURN_SPEED = 0.85;
/** How quickly a dragged ring follows the pointer (0..1 per step): soft, never snappy. */
export const DRAG_FOLLOW = 0.22;

/** The sky's brightness: 1 at the start, this at the end, reached smoothly as rings settle. */
export const BRIGHT_START = 1;
export const BRIGHT_END = 0.36;

/** The drone's starting level, how much of it fades away by the end, and its low-pass. */
export const DRONE = { level: 0.14, fade: 0.72, filterHz: 420 };

/** How far (radians) a ring's starting angle must sit from its target, so the puzzle
 *  always starts unsolved. */
export const MIN_START_GAP = 0.9;

/** One breath: in, hold, out, hold, in seconds. Three breaths close the session. */
export const BREATH = { inhale: 4, holdIn: 1, exhale: 4, holdOut: 1, count: 3 };

export const PALETTE = {
  backdrop: '#0a0d1a',
  skyTop: '#2c3358',
  skyBottom: '#141a33',
  skyTopDim: '#141828',
  skyBottomDim: '#080a16',
  moon: '#f4e8c8',
  moonGlow: '#e8d9a8',
  gold: '#d9b96a',
  goldSoft: '#a98f52',
  star: '#cfd6f2',
  ringTrack: '#3a4066',
  ringTrackSelected: '#6d76a8',
  glyph: '#8d94bd',
  glyphKey: '#e8c87e',
  text: '#e6e2d4',
  muted: '#9aa0bd',
  faint: '#6b7099',
  breath: '#c9d4f2',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
