// Shapes for the land of a stage that wants more than a flat disc.

export function fractal(world: { random(): number }, wide: number, octaves = 4): (x: number, y: number) => number {
  const seed = Math.floor(world.random() * 2 ** 32);
  const slope = (i: number, j: number, octave: number): number => {
    let mixed = seed ^ Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(octave + 1, 1274126177);
    mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
    return (((mixed ^ (mixed >>> 16)) >>> 0) / 2 ** 32) * Math.PI * 2;
  };
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const layer = (x: number, y: number, octave: number): number => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const from = (di: number, dj: number) => {
      const angle = slope(i + di, j + dj, octave);
      return Math.cos(angle) * (u - di) + Math.sin(angle) * (v - dj);
    };
    const south = from(0, 0) + (from(1, 0) - from(0, 0)) * ease(u), north = from(0, 1) + (from(1, 1) - from(0, 1)) * ease(u);
    return (south + (north - south) * ease(v)) * Math.SQRT2;
  };
  return (x, y) => {
    let sum = 0, most = 0;
    for (let octave = 0, size = wide, weight = 1; octave < octaves; octave++, size /= 2, weight /= 2) {
      sum += layer(x / size, y / size, octave) * weight;
      most += weight;
    }
    return Math.min(1, Math.max(0, 0.5 + sum / most * 0.85));
  };
}
