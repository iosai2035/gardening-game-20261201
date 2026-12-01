// A small deterministic random source (mulberry32). Every number the game draws from a
// seed comes through here, so the same seed always grows the same garden: the title
// screen's backdrop, the weather rolls and the screenshot scenes all replay exactly.

/** Build a generator from a 32-bit seed; every call returns a float in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `list` with the generator. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** An integer in [min, max] with the generator. */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** A stable per-plot jitter in [-1, 1] from a plot index and a salt, for decoration that
 *  must not shimmer: the same plot always draws the same tufts and pebbles. */
export function plotJitter(plotIndex, salt) {
  const gen = createRandom((plotIndex + 1) * 2654435761 + salt * 40503);
  return gen() * 2 - 1;
}
