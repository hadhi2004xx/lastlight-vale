// Seeded RNG for LASTLIGHT VALE. mulberry32 keeps every run and every
// screenshot identical for a given seed, with no reliance on clock time.

export function createRng(seedValue) {
  let state = (seedValue | 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function nextRange(min, max) {
    return min + nextFloat() * (max - min);
  }
  function nextInt(min, max) {
    return Math.floor(nextRange(min, max + 1));
  }
  function pick(list) {
    return list[Math.floor(nextFloat() * list.length)];
  }
  return { nextFloat, nextRange, nextInt, pick };
}

export function hashSeedFromText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
