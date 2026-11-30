// A tiny seeded random generator (mulberry32) so a screenshot seed always stages the same
// night: the same stars, the same starting angles for the rings.

import { MIN_START_GAP } from './config.js';
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random angle in [0, 2π) that keeps a ring clearly away from its target, so the puzzle
 *  always starts unsolved. */
export function randomStartAngle(random, target) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const angle = random() * Math.PI * 2;
    let diff = Math.abs(angle - target) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > MIN_START_GAP) return angle;
  }
  return target + Math.PI;
}
