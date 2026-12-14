// The authoritative ink field: one Float32 value per cell (1 cell = 1 sheet unit), plus when each cell was last inked
// (for drying). Clean fraction is tracked incrementally. The GPU copy (bytes) is only ever uploaded, never read back.
import { SHEET, INK } from '../config/rules.mjs';

export function createCoverage(w = SHEET.w, h = SHEET.h) {
  const F = new Float32Array(w * h);
  const born = new Uint32Array(w * h);   // wet-clock tick when the cell was last stamped
  const bytes = new Uint8Array(w * h * 2); // GPU copy, 2 bytes per cell: [min(255, F*scale), soak 0..255]
  const S = new Uint8Array(w * h);        // how far the ink has sunk into the paper (kept as a ghost after buffing)
  let inked = 0, dirty = true;
  const THR = INK.threshold, CAP = INK.cap, SC = INK.scale;
  let wetClock = 0;
  const set = (i, nv) => {
    const old = F[i];
    if (nv > CAP) nv = CAP; if (nv < 0) nv = 0;
    if (old === nv) return;
    F[i] = nv; bytes[i * 2] = Math.min(255, (nv * SC + 0.5) | 0);
    if (old <= THR && nv > THR) inked++; else if (old > THR && nv <= THR) inked--;
  };
  return {
    w, h, F, bytes,
    get inkedCells() { return inked; },
    get cleanFraction() { return 1 - inked / (w * h); },
    get dirty() { return dirty; }, markClean() { dirty = false; },
    setWetClock(t) { wetClock = t; },
    /** add one metaball: field += (1 - d^2/R^2)^2 with R = 1.6 r */
    stamp(x, y, r) {
      const R = r * 1.6, i2 = 1 / (R * R);
      const x0 = Math.max(0, Math.floor(x - R)), x1 = Math.min(w - 1, Math.ceil(x + R));
      const y0 = Math.max(0, Math.floor(y - R)), y1 = Math.min(h - 1, Math.ceil(y + R));
      for (let j = y0; j <= y1; j++) {
        const dy = j - y, row = j * w;
        for (let i = x0; i <= x1; i++) {
          const dx = i - x, q = 1 - (dx * dx + dy * dy) * i2;
          if (q > 0) { const k = row + i; set(k, F[k] + q * q); born[k] = wetClock; if (F[k] > THR) { S[k] = 0; bytes[k * 2 + 1] = 0; } }
        }
      }
      dirty = true;
    },
    /** how far this cell's ink has sunk into the paper, 0..1 */
    soakAt(k) { return S[k] / 255; },
    /** let inked cells sink further into the paper (call every INK.soak.every_ticks of wet time) */
    soakStep(inc) {
      for (let k = 0; k < F.length; k++) if (F[k] > THR && S[k] < 255) { const v = Math.min(255, S[k] + inc); S[k] = v; bytes[k * 2 + 1] = v; dirty = true; }
    },
    /** remove ink in a disc. take(F value at cell, cell index) returns how much to remove from that cell. Returns total removed. */
    cleanDisc(x, y, r, take, ghostFloor = 0) {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(w - 1, Math.ceil(x + r));
      const y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(h - 1, Math.ceil(y + r));
      const r2 = r * r; let total = 0;
      for (let j = y0; j <= y1; j++) {
        const dy = j - y, row = j * w;
        for (let i = x0; i <= x1; i++) {
          const dx = i - x; if (dx * dx + dy * dy > r2) continue;
          const k = row + i, v = F[k]; if (v <= 0) continue;
          const floor = ghostFloor ? (S[k] / 255) * ghostFloor : 0;
          if (v <= floor) continue;
          const rem = Math.min(v - floor, take(v, k)); if (rem > 0) { set(k, v - rem); total += rem; }
        }
      }
      if (total > 0) dirty = true;
      return total;
    },
    clearDisc(x, y, r) { const t = this.cleanDisc(x, y, r, (v) => v); this.wipeSoak(x, y, r); return t; },
    wipeSoak(x, y, r) { const r2 = r * r; for (let j = Math.max(0, (y - r) | 0); j <= Math.min(h - 1, (y + r) | 0); j++) for (let i = Math.max(0, (x - r) | 0); i <= Math.min(w - 1, (x + r) | 0); i++) if ((i - x) ** 2 + (j - y) ** 2 <= r2) { const k = j * w + i; S[k] = 0; bytes[k * 2 + 1] = 0; set(k, 0); } dirty = true; },
    valueAt(x, y) { const i = Math.round(x), j = Math.round(y); return i < 0 || j < 0 || i >= w || j >= h ? 0 : F[j * w + i]; },
  };
}
