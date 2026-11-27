// A tiny seeded random number generator (mulberry32). The course is laid out from a seed so a
// screenshot pose (and a replayed run) always builds the same farm, while a fresh game reseeds.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random float in [min, max). */
export function range(next, min, max) {
  return min + next() * (max - min);
}

/** Random integer in [min, max]. */
export function intRange(next, min, max) {
  return Math.floor(range(next, min, max + 1));
}

/** True with probability p. */
export function chance(next, p) {
  return next() < p;
}
