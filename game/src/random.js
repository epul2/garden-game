// A tiny seeded random source, so a screenshot seed always stages the same
// garden. Mulberry32: small, fast, and good enough for weather rolls and
// decorative scatter. Every call site passes its own stream around.

/** Make a stream from an integer seed. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    /** Next float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Next integer in [min, max] (both ends included). */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Pick one entry from a non-empty list. */
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    /** True with the given probability (0..1). */
    chance(p) {
      return this.next() < p;
    },
  };
}

/** Roll one of the weather kinds using the configured odds. */
export function rollWeather(random, odds) {
  const r = random.next();
  if (r < odds.sunny) return 'sunny';
  if (r < odds.sunny + odds.rainy) return 'rainy';
  return 'cloudy';
}
