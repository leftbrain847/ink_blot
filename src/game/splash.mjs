// Seeded splash generator: a list of balls [x, y, r] in sheet units, in the order they are stamped
// (pool first, then fingers and bead chains, droplets last). Splatter v2, after the reference photo: a lumpy
// off-centre pool, mixed-length fingers that neck and break into bead chains, power-law droplets thrown forward.
export function makeSplash(R, type, cx, cy, size, dir) {
  const balls = [];
  const ball = (x, y, r) => balls.push([x, y, r]);
  const rr = R.range;
  const fwd = (a) => Math.cos(a - dir);
  const drop = (x, y, r, ang, stretch) => {
    ball(x, y, r);
    if (stretch > 1) for (let k = 1; k < 4; k++) ball(x - Math.cos(ang) * r * k * 0.55 * stretch, y - Math.sin(ang) * r * k * 0.55 * stretch, r * (1 - k * 0.22));
  };
  const S = size, st = type.pool_stretch ?? 1, ca = Math.cos(dir), sa = Math.sin(dir);
  const stretchPt = (x, y) => { // stretch the pool along the throw direction (wash)
    if (st === 1) return [x, y];
    const dx = x - cx, dy = y - cy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    const u2 = u * st, x2 = cx + u2 * ca - v * sa, y2 = cy + u2 * sa + v * ca;
    return [x2, y2];
  };
  // pool: a wandering spine along the throw direction
  let px = cx - ca * S * 0.35, py = cy - sa * S * 0.35, a = dir;
  for (let k = 0; k < 16; k++) {
    a += (R() - 0.5) * 0.9; px += Math.cos(a) * S * 0.06; py += Math.sin(a) * S * 0.06;
    const [x, y] = stretchPt(px + (R() - 0.5) * S * 0.25, py + (R() - 0.5) * S * 0.25);
    ball(x, y, S * rr(type.ring ? 0.12 : 0.22, type.ring ? 0.2 : 0.42));
  }
  for (let k = 0; k < 28; k++) {
    const b = R() * 6.283, d = S * rr(0.35, 0.7) * (1 + 0.25 * fwd(b));
    const [x, y] = stretchPt(cx + Math.cos(b) * d, cy + Math.sin(b) * d);
    ball(x, y, S * rr(0.06, 0.17));
  }
  if (type.ring) { // a ring of ink, hollow in the middle: reads as a stain mark
    for (let k = 0; k < 40; k++) { const b = (k / 40) * 6.283; ball(cx + Math.cos(b) * S * 0.95, cy + Math.sin(b) * S * 0.95, S * 0.1); }
  }
  // fingers: heavy-tailed lengths, biased forward
  const nf = R.int(type.fingers[0], type.fingers[1]);
  for (let k = 0; k < nf; k++) {
    const b = R() < 0.8 ? dir + (R() - 0.5) * 3.6 : R() * 6.283, f = Math.max(0.15, 0.5 + 0.5 * fwd(b));
    const len = S * (0.25 + Math.pow(R(), 2.2) * 2.4) * (0.5 + f), w0 = S * rr(0.08, 0.16) * (0.7 + 0.6 * f), w1 = w0 * rr(0.18, 0.35);
    const sd = S * rr(0.45, 0.65);
    let x = cx + Math.cos(b) * sd, y = cy + Math.sin(b) * sd, aa = b;
    const n = Math.ceil(len / (S * 0.03)); // steps scale with the splash, so a smaller splash is the same pattern
    for (let m = 0; m <= n; m++) {
      const t = m / n; aa += (R() - 0.5) * 0.08; x += Math.cos(aa) * len / n; y += Math.sin(aa) * len / n;
      const neck = 1 - 0.35 * Math.max(0, Math.sin(t * 9 + k)) * t;
      ball(x, y, Math.max(1.5, (w0 + (w1 - w0) * Math.pow(t, 0.6)) * neck));
    }
    ball(x + Math.cos(aa) * w1 * 0.8, y + Math.sin(aa) * w1 * 0.8, w1 * rr(1.5, 2.3));
    // bead chain past the tip
    let gap = w1 * 3, r = w1 * rr(1.1, 1.7);
    const beads = Math.floor(rr(1, 6) * (0.4 + f));
    for (let m = 0; m < beads; m++) {
      x += Math.cos(aa) * gap; y += Math.sin(aa) * gap; aa += (R() - 0.5) * 0.15;
      drop(x, y, r, aa, rr(1, 1.8)); gap *= rr(1.2, 1.6); r *= rr(0.6, 0.85); if (r < S * 0.02) break;
    }
  }
  // free droplets: power-law sizes, mostly forward, size falls with distance
  const nd = type.droplets;
  for (let k = 0; k < nd; k++) {
    const b = R() < 0.8 ? dir + (R() - 0.5) * 3.8 : R() * 6.283, f = Math.max(0.15, fwd(b) + 0.3);
    const d = S * (1 + Math.pow(R(), 1.8) * 3.2 * f), raw = S * 0.11 * Math.pow(R(), 2.2) * Math.exp(-(d / S - 1) * 0.5), r = Math.max(1.6, raw);
    drop(cx + Math.cos(b) * d, cy + Math.sin(b) * d, r, b, raw > S * 0.045 && R() < 0.5 ? rr(1.3, 2.4) : 1);
  }
  for (let k = 0; k < Math.round(nd / 4); k++) { const b = dir + (R() - 0.5) * 2.8, d = S * rr(1.2, 4.5); ball(cx + Math.cos(b) * d, cy + Math.sin(b) * d, rr(1.4, 2.4)); }
  return balls;
}
