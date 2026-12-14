// The authoritative ink field, one cell per sheet unit. Each cell has:
//   F  shape/thickness of the ink (stamped by splashes, capped)
//   D  pigment density 0..255 (255 when fresh; blotting fades it: black -> grey -> damp paper -> paper)
//   S  how far the ink has sunk into the paper (a faint ghost stays after buffing)
// A cell counts as inked while F > threshold and D > clean_density. The GPU copy is only ever uploaded, never read back.
import { SHEET, INK } from '../config/rules.mjs';

export function createCoverage(w = SHEET.w, h = SHEET.h) {
  const F = new Float32Array(w * h);
  const D = new Uint8Array(w * h);
  const S = new Uint8Array(w * h);
  const bytes = new Uint8Array(w * h * 4);
  for (let k = 3; k < bytes.length; k += 4) bytes[k] = 255; // GPU copy per cell: [min(255, F*scale), soak, density, unused]
  let inked = 0, dirty = true;
  const THR = INK.threshold, CAP = INK.cap, SC = INK.scale, CLEAN_D = Math.round(INK.clean_density * 255);
  const isInked = (k) => F[k] > THR && D[k] > CLEAN_D;
  const api = {
    w, h, F, D, S, bytes,
    get inkedCells() { return inked; },
    get cleanFraction() { return 1 - inked / (w * h); },
    get dirty() { return dirty; }, markClean() { dirty = false; },
    /** add one metaball: field += (1 - d^2/R^2)^2 with R = 1.6 r. Where the ink is thick enough it is fresh again. */
    stamp(x, y, r) {
      const R = r * 1.6, i2 = 1 / (R * R);
      const x0 = Math.max(0, Math.floor(x - R)), x1 = Math.min(w - 1, Math.ceil(x + R));
      const y0 = Math.max(0, Math.floor(y - R)), y1 = Math.min(h - 1, Math.ceil(y + R));
      for (let j = y0; j <= y1; j++) {
        const dy = j - y, row = j * w;
        for (let i = x0; i <= x1; i++) {
          const dx = i - x, q = 1 - (dx * dx + dy * dy) * i2;
          if (q <= 0) continue;
          const k = row + i, was = isInked(k);
          let nv = F[k] + q * q; if (nv > CAP) nv = CAP;
          F[k] = nv; bytes[k * 4] = Math.min(255, (nv * SC + 0.5) | 0);
          if (nv > THR) { D[k] = 255; bytes[k * 4 + 2] = 255; S[k] = 0; bytes[k * 4 + 1] = 0; }
          const now = isInked(k); if (now !== was) inked += now ? 1 : -1;
        }
      }
      dirty = true;
    },
    soakAt(k) { return S[k] / 255; },
    /** let visible ink sink further into the paper (every INK.soak.every_ticks of wet time) */
    soakStep(inc) {
      for (let k = 0; k < F.length; k++) if (F[k] > THR && D[k] > CLEAN_D && S[k] < 255) { const v = Math.min(255, S[k] + inc); S[k] = v; bytes[k * 4 + 1] = v; dirty = true; }
    },
    /** fade pigment under a disc. take(push, k) returns the density fraction (0..1) to remove from that cell this call.
     *  ghostFloor (0..1): soaked ink can't be faded below soak * ghostFloor. Returns the ink volume faded (F-weighted). */
    cleanDisc(x, y, r, take, ghostFloor = 0) {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(w - 1, Math.ceil(x + r));
      const y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(h - 1, Math.ceil(y + r));
      const r2 = r * r; let total = 0;
      for (let j = y0; j <= y1; j++) {
        const dy = j - y, row = j * w;
        for (let i = x0; i <= x1; i++) {
          const dx = i - x; if (dx * dx + dy * dy > r2) continue;
          const k = row + i, d = D[k]; if (d === 0 || F[k] <= THR) continue;
          const floor = ghostFloor ? Math.round((S[k] / 255) * ghostFloor * 255) : 0;
          if (d <= floor) continue;
          const push = F[k] * (d / 255);
          let rem = take(push, k) * 255; if (rem <= 0) continue;
          const nd = Math.max(floor, d - rem), was = d > CLEAN_D;
          rem = d - nd; if (rem <= 0) continue;
          D[k] = nd; bytes[k * 4 + 2] = nd; total += (rem / 255) * F[k];
          if (D[k] <= CLEAN_D && was) inked--;
        }
      }
      if (total > 0) dirty = true;
      return total;
    },
    inkedAt(x, y) { const i = Math.round(x), j = Math.round(y); return i >= 0 && j >= 0 && i < w && j < h && isInked(j * w + i); },
  };
  return api;
}
