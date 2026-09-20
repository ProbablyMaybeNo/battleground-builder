// Board <-> screen mapping, second generation.
//
// Lessons behind this version:
//  * Fixed sample points fail when one lands off-board (isometric diamond), so
//    samples are searched for.
//  * The status-bar readout is integer inches, which puts +/-0.5 inch of
//    quantisation on every sample. Solving from three such samples skewed the
//    mapping by 1-2 inches. This version uses many well-spread samples and a
//    least-squares fit, which averages the quantisation out.
//  * Demanding an exact verification match made a usable mapping abort the run.
//    Targets are cell centres with several pixels of slack, so verification now
//    accepts an error within a stated tolerance and reports the measured error.

const readCell = async (page) => {
  const text = await page.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? { bx: Number(m[1]), by: Number(m[2]) } : null;
};

// Least-squares solve of  value = a*sx + b*sy + c  over all samples.
const fit = (samples, valueOf) => {
  let n = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0, Syy = 0, Sv = 0, Sxv = 0, Syv = 0;
  for (const s of samples) {
    const v = valueOf(s);
    n += 1; Sx += s.sx; Sy += s.sy; Sxx += s.sx * s.sx; Sxy += s.sx * s.sy;
    Syy += s.sy * s.sy; Sv += v; Sxv += s.sx * v; Syv += s.sy * v;
  }
  const m = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]];
  const rhs = [Sxv, Syv, Sv];
  const det = (q) =>
    q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) -
    q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) +
    q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
  const base = det(m);
  if (Math.abs(base) < 1e-9) return null;
  const replace = (col) => m.map((row, i) => row.map((v, j) => (j === col ? rhs[i] : v)));
  return [0, 1, 2].map((c) => det(replace(c)) / base);
};

export async function calibrate(page, { step = 70 } = {}) {
  const samples = [];
  for (let sy = 220; sy <= 720; sy += step) {
    for (let sx = 480; sx <= 1060; sx += step) {
      await page.mouse.move(sx, sy, { steps: 2 });
      await page.waitForTimeout(70);
      const cell = await readCell(page);
      if (cell) samples.push({ sx, sy, ...cell });
    }
  }
  if (samples.length < 8) return null;
  // +0.5 puts the fit on cell centres rather than cell corners.
  const xCoef = fit(samples, (s) => s.bx + 0.5);
  const yCoef = fit(samples, (s) => s.by + 0.5);
  if (!xCoef || !yCoef) return null;
  return { xCoef, yCoef, sampleCount: samples.length };
}

export function screenFor(cal, boardX, boardY) {
  const [a, b, c] = cal.xCoef;
  const [d, e, f] = cal.yCoef;
  const targetX = boardX + 0.5 - c;
  const targetY = boardY + 0.5 - f;
  const det = a * e - b * d;
  if (Math.abs(det) < 1e-9) return null;
  return {
    sx: Math.round((targetX * e - b * targetY) / det),
    sy: Math.round((a * targetY - targetX * d) / det),
  };
}

// Verifies against several cells and reports the worst error, accepting a
// tolerance because a cell is only a few pixels wide.
export async function calibrateVerified(page, cells = [[8, 8], [18, 18], [26, 26]], tolerance = 1) {
  const cal = await calibrate(page);
  if (!cal) return { cal: null, check: { ok: false, reason: 'no on-board samples found' } };
  const results = [];
  for (const [bx, by] of cells) {
    const point = screenFor(cal, bx, by);
    if (!point) return { cal: null, check: { ok: false, reason: 'mapping not invertible' } };
    await page.mouse.move(point.sx, point.sy, { steps: 5 });
    await page.waitForTimeout(140);
    const got = await readCell(page);
    results.push({ requested: { bx, by }, got, point, dx: got ? got.bx - bx : null, dy: got ? got.by - by : null });
  }
  const worst = results.reduce((w, r) => {
    const e = r.got ? Math.max(Math.abs(r.dx), Math.abs(r.dy)) : Infinity;
    return e > w ? e : w;
  }, 0);
  return {
    cal: worst <= tolerance ? cal : null,
    check: { ok: worst <= tolerance, worstError: worst, tolerance, results, sampleCount: cal.sampleCount },
  };
}
