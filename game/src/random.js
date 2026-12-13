// Seeded RNG so ?seed= staging and playtests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return {
    next() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; },
    range(a, b) { return a + this.next() * (b - a); },
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); },
    chance(p) { return this.next() * 100 < p; },
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; },
  };
}
export function hash2(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634211) >>> 0;
  h = (h ^ (h >> 13)) >>> 0; h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
