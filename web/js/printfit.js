// Pure fit step for printed blocks: the largest scale (1 down to `floor`,
// in `step`s) at which `fits(scale)` is true. If nothing fits, the floor.
export function fitScale(fits, { step = 0.02, floor = 0.7 } = {}) {
  for (let s = 1; s > floor + 1e-9; s = Math.round((s - step) * 1000) / 1000) {
    if (fits(s)) return s;
  }
  return floor;
}
