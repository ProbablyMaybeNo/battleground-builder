// Board <-> screen mapping for the live acceptance driver.
//
// The board is rendered with an affine projection, so three sampled points solve
// the mapping exactly. Earlier versions used three FIXED screen points, which
// failed whenever one of them fell outside the board (for example in the
// isometric view, where the board is a diamond): a single off-board sample made
// calibration return null and every derived click became a no-op. This version
// searches a coarse grid for valid on-board samples and only gives up if it
// cannot find three non-collinear ones.
//
// The status-bar readout is integer inches, so treat results as accurate to about
// half an inch and aim at cell centres.

const readCell = async (page) => {
  const text = await page.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? { bx: Number(m[1]), by: Number(m[2]) } : null;
};

const solve3 = (rows, values) => {
  const det = (m) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const base = det(rows);
  if (Math.abs(base) < 1e-9) return null;
  const replace = (col) => rows.map((row, i) => row.map((v, j) => (j === col ? values[i] : v)));
  return [0, 1, 2].map((c) => det(replace(c)) / base);
};

// Collects on-board samples across the canvas rather than trusting fixed points.
async function collectSamples(page, wanted = 3) {
  const xs = [520, 620, 720, 820, 920, 1020];
  const ys = [240, 330, 420, 510, 600, 690];
  const found = [];
  for (const sy of ys) {
    for (const sx of xs) {
      await page.mouse.move(sx, sy, { steps: 3 });
      await page.waitForTimeout(90);
      const cell = await readCell(page);
      if (!cell) continue;
      found.push({ sx, sy, ...cell });
      if (found.length >= wanted * 3) return found;
    }
  }
  return found;
}

// Picks three samples that are not collinear, so the affine solve is stable.
function pickTriple(samples) {
  for (let i = 0; i < samples.length; i++) {
    for (let j = i + 1; j < samples.length; j++) {
      for (let k = j + 1; k < samples.length; k++) {
        const [a, b, c] = [samples[i], samples[j], samples[k]];
        const area = Math.abs((b.sx - a.sx) * (c.sy - a.sy) - (c.sx - a.sx) * (b.sy - a.sy));
        if (area > 5000) return [a, b, c];
      }
    }
  }
  return null;
}

export async function calibrate(page) {
  const samples = await collectSamples(page);
  const triple = pickTriple(samples);
  if (!triple) return null;
  const rows = triple.map((o) => [o.sx, o.sy, 1]);
  const xCoef = solve3(rows, triple.map((o) => o.bx + 0.5));
  const yCoef = solve3(rows, triple.map((o) => o.by + 0.5));
  if (!xCoef || !yCoef) return null;
  return { xCoef, yCoef, samples: triple, sampleCount: samples.length };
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

// Confirms the mapping by pointing at a cell and reading the coordinate back.
export async function verify(page, cal, boardX, boardY) {
  const point = screenFor(cal, boardX, boardY);
  if (!point) return { ok: false, reason: 'mapping not invertible' };
  await page.mouse.move(point.sx, point.sy, { steps: 6 });
  await page.waitForTimeout(140);
  const cell = await readCell(page);
  return {
    ok: Boolean(cell) && cell.bx === boardX && cell.by === boardY,
    requested: { boardX, boardY },
    got: cell,
    point,
  };
}

// Calibrate, then verify; returns null unless the mapping is proven on a real cell.
export async function calibrateVerified(page, testX, testY) {
  const cal = await calibrate(page);
  if (!cal) return { cal: null, check: { ok: false, reason: 'no valid samples' } };
  const check = await verify(page, cal, testX, testY);
  return { cal: check.ok ? cal : null, check };
}
