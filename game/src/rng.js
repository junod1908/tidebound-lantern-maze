// RNG: deterministic seeded random numbers (mulberry32) for ?seed= runs.
// Deterministic seeded random numbers so a ?seed= run always
// generates the same mazes.

export function createRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(rng, exclusiveMax) {
  return Math.floor(rng() * exclusiveMax);
}

export function shuffleInPlace(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

export function pickRandom(rng, list) {
  return list[randomInt(rng, list.length)];
}
