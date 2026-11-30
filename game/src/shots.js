// The screenshot scenes behind ?shot=start|play|end. Each one is the real puzzle, played
// forward from a fresh night with the same seed, so the frame is what a short session really
// looks like: start bright with the rings unaligned, play with two rings settled and the sky
// already dimmed, end on the closing breathing cue.

import { BREATH, STEP } from './config.js';
import { PHASE_BREATH, PHASE_PLAY, stepPuzzle, wrapAngle } from './puzzle.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 2;
/** Steps a scripted turn may take to walk a ring home before it is placed exactly. */
const SETTLE_STEPS = 120;

/** Turn a ring straight to its target over a few steps, the way a player would. */
function settleRing(state, index) {
  const ring = state.rings[index];
  for (let step = 0; step < SETTLE_STEPS; step += 1) {
    const diff = wrapAngle(ring.target - ring.angle);
    if (Math.abs(diff) < 0.02) break;
    ring.angle = wrapAngle(ring.angle + diff * 0.2);
    stepPuzzle(state, 0);
  }
  ring.angle = ring.target;
  ring.settled = true;
  ring.glow = 1;
  stepPuzzle(state, 0);
}

function ambient(state, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) stepPuzzle(state, 0);
}

/** Put `state` into the named scene and return the phase to draw. */
export function stageShot(name, state) {
  state.phase = PHASE_PLAY;
  if (name === 'play') {
    settleRing(state, 0);
    settleRing(state, 1);
    // The last ring, turned part of the way: close, but not home yet.
    const ring = state.rings[2];
    ring.angle = wrapAngle(ring.target + 0.55);
    ambient(state, PLAY_SECONDS);
    return PHASE_PLAY;
  }
  if (name === 'end') {
    settleRing(state, 0);
    settleRing(state, 1);
    settleRing(state, 2);
    // The session has exhaled into the breathing cue: mid-way through the second breath,
    // the circle wide open on an inhale, so the cue reads at a glance.
    state.phase = PHASE_BREATH;
    const cycle = BREATH.inhale + BREATH.holdIn + BREATH.exhale + BREATH.holdOut;
    const target = cycle + BREATH.inhale * 0.85;
    while (state.breathTime < target) stepPuzzle(state, 0);
    return PHASE_BREATH;
  }
  ambient(state, START_SECONDS);
  return PHASE_PLAY;
}
