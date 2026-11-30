// The puzzle itself: three slow rings around a moon, and the night that dims as they settle.
// One session is one puzzle: turn each ring until its gold crescent meets the marker at the
// top. There is no score, no timer and no way to fail; a settled ring simply stays settled,
// and when the third settles the session exhales into the breathing cue.

import { BREATH, BRIGHT_END, BRIGHT_START, CENTRE, KEY_TURN_SPEED, RINGS, SNAP_SECONDS, SNAP_WINDOW, STEP } from './config.js';
import { createRandom, randomStartAngle } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_NIGHT = 'night';

const TAU = Math.PI * 2;
const SEGMENT = TAU / 8;

/** Wrap an angle difference into (-π, π]. */
export function wrapAngle(angle) {
  let wrapped = angle % TAU;
  if (wrapped > Math.PI) wrapped -= TAU;
  if (wrapped <= -Math.PI) wrapped += TAU;
  return wrapped;
}

/** The target angle for a ring: the rotation that puts its key segment at the top. */
function targetAngle(ring) {
  return -ring.key * SEGMENT;
}

function makeRing(spec, random) {
  const target = targetAngle(spec);
  return {
    name: spec.name,
    radius: spec.radius,
    segments: spec.segments,
    key: spec.key,
    glyph: spec.glyph,
    target,
    angle: randomStartAngle(random, target),
    settled: false,
    settling: 0,
    settleFrom: 0,
    velocity: 0,
    glow: 0,
  };
}

export function createPuzzle(seed) {
  const random = createRandom(seed);
  const state = {
    phase: PHASE_TITLE,
    time: 0,
    rings: RINGS.map((spec) => makeRing(spec, random)),
    selected: 1,
    brightness: BRIGHT_START,
    progress: 0,
    breathTime: 0,
    breathIndex: 0,
    stars: [],
    chimeRing: -1,
  };
  // A quiet field of stars, scattered once per session; they show as the night dims.
  for (let index = 0; index < 130; index += 1) {
    state.stars.push({
      x: random() * 1280,
      y: random() * 720,
      radius: 0.6 + random() * 1.5,
      twinkle: random() * TAU,
      speed: 0.25 + random() * 0.5,
    });
  }
  return state;
}

/** Start over from a fresh night with the same seed. */
export function resetPuzzle(state, seed) {
  const fresh = createPuzzle(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.phase = PHASE_PLAY;
}

/** How settled the night is: settled rings count most, the nearest ring's closeness a little. */
function measureProgress(state) {
  let settled = 0;
  let closest = 0;
  for (const ring of state.rings) {
    if (ring.settled) settled += 1;
    else {
      const closeness = 1 - Math.min(Math.abs(wrapAngle(ring.angle - ring.target)) / Math.PI, 1);
      if (closeness > closest) closest = closeness;
    }
  }
  return Math.min(1, settled / 3 + 0.12 * closest);
}

/** Turn a ring by `delta` radians (drag or keys). A settled ring does not move. */
export function turnRing(state, index, delta) {
  const ring = state.rings[index];
  if (!ring || ring.settled || ring.settling > 0) return;
  ring.angle = wrapAngle(ring.angle + delta);
  ring.velocity = delta / STEP;
}

/** The ring whose band a point (field coordinates) lies on, or -1 when it is not on a ring. */
export function ringAtPoint(state, x, y) {
  const dx = x - CENTRE.x;
  const dy = y - CENTRE.y;
  const distance = Math.hypot(dx, dy);
  let best = -1;
  let bestGap = Infinity;
  for (let index = 0; index < state.rings.length; index += 1) {
    const gap = Math.abs(distance - state.rings[index].radius);
    if (gap < 26 && gap < bestGap) {
      best = index;
      bestGap = gap;
    }
  }
  return best;
}

function beginSettle(ring) {
  ring.settling = SNAP_SECONDS;
  ring.settleFrom = ring.angle;
}

function finishSettle(state, index) {
  const ring = state.rings[index];
  ring.angle = ring.target;
  ring.settling = 0;
  ring.settled = true;
  ring.glow = 1;
  state.chimeRing = index;
}

/** Advance the world one fixed step. `keyTurn` is -1, 0 or 1 for the selected ring.
 *  Returns true when a ring settled on this step (the caller rings the bell). */
export function stepPuzzle(state, keyTurn) {
  state.time += STEP;
  state.chimeRing = -1;

  if (state.phase === PHASE_PLAY) {
    if (keyTurn !== 0) turnRing(state, state.selected, keyTurn * KEY_TURN_SPEED * STEP);
    for (let index = 0; index < state.rings.length; index += 1) {
      const ring = state.rings[index];
      if (ring.settled) continue;
      if (ring.settling > 0) {
        ring.settling -= STEP;
        const done = 1 - Math.max(ring.settling, 0) / SNAP_SECONDS;
        const eased = 1 - (1 - done) * (1 - done);
        ring.angle = wrapAngle(ring.settleFrom + wrapAngle(ring.target - ring.settleFrom) * eased);
        if (ring.settling <= 0) finishSettle(state, index);
        continue;
      }
      const diff = wrapAngle(ring.target - ring.angle);
      if (Math.abs(diff) < SNAP_WINDOW && Math.abs(ring.velocity) < 1.2) beginSettle(ring);
      ring.velocity *= 0.9;
    }
    // The night exhales on the very step the last ring settles, not a step later.
    if (state.rings.every((ring) => ring.settled)) {
      state.phase = PHASE_BREATH;
      state.breathTime = 0;
      state.breathIndex = 0;
    }
  }

  if (state.phase === PHASE_BREATH) {
    state.breathTime += STEP;
    const cycle = BREATH.inhale + BREATH.holdIn + BREATH.exhale + BREATH.holdOut;
    state.breathIndex = Math.floor(state.breathTime / cycle);
    if (state.breathIndex >= BREATH.count) {
      state.phase = PHASE_NIGHT;
    }
  }

  for (const ring of state.rings) ring.glow = Math.max(0, ring.glow - STEP * 0.25);

  const target = measureProgress(state);
  state.progress = target;
  // The brightness eases toward its target so the dimming is a slow fade, never a jump.
  const goal = BRIGHT_START + (BRIGHT_END - BRIGHT_START) * target;
  state.brightness += (goal - state.brightness) * Math.min(1, STEP * 0.9);

  if (state.chimeRing !== -1) return true;
  return false;
}

/** The breathing cue's current moment: 'in' | 'hold-in' | 'out' | 'hold-out', and how far
 *  through it (0..1), plus the circle's radius factor (0.55 small .. 1 full). */
export function breathMoment(state) {
  const cycle = BREATH.inhale + BREATH.holdIn + BREATH.exhale + BREATH.holdOut;
  const t = state.breathTime % cycle;
  if (t < BREATH.inhale) {
    const k = t / BREATH.inhale;
    return { label: 'breathe in', phase: 'in', k, radius: 0.55 + 0.45 * (k * k * (3 - 2 * k)) };
  }
  if (t < BREATH.inhale + BREATH.holdIn) {
    return { label: 'hold, softly', phase: 'hold-in', k: (t - BREATH.inhale) / BREATH.holdIn, radius: 1 };
  }
  if (t < BREATH.inhale + BREATH.holdIn + BREATH.exhale) {
    const k = (t - BREATH.inhale - BREATH.holdIn) / BREATH.exhale;
    return { label: 'breathe out', phase: 'out', k, radius: 1 - 0.45 * (k * k * (3 - 2 * k)) };
  }
  return { label: 'rest', phase: 'hold-out', k: (t - BREATH.inhale - BREATH.holdIn - BREATH.exhale) / BREATH.holdOut, radius: 0.55 };
}

/** One line of guidance for the current moment, shown under the dial. */
export function hintLine(state) {
  if (state.phase === PHASE_TITLE) return 'drag a ring, or press 1 2 3 and turn with ← →';
  if (state.phase === PHASE_BREATH) return `slow breath ${Math.min(state.breathIndex + 1, BREATH.count)} of ${BREATH.count} — nothing left to do`;
  if (state.phase === PHASE_NIGHT) return 'goodnight — press R to drift again, or just close the tab';
  const settled = state.rings.filter((ring) => ring.settled).length;
  if (settled === 0) return 'turn the rings until each gold crescent meets the marker at the top';
  if (settled === 3) return 'the night is aligned';
  const names = state.rings.filter((ring) => ring.settled).map((ring) => ring.name).join(', ');
  return `${names} settled — the night is dimming`;
}
