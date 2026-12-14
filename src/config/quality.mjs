// Quality tiers in 3D_engine BUDGETS style. paper: bake scale of the parchment texture; dpr: cap on device pixel ratio.
export const QUALITY = {
  tiers: ['low', 'medium', 'high'],
  budgets: {
    low:    { dpr: 1.0, paper: 0.5, fx: false },
    medium: { dpr: 1.5, paper: 0.5, fx: true },
    high:   { dpr: 2.0, paper: 1.0, fx: true },
  },
  start: { phone: 'medium', desktop: 'high' },
  drop_ms: 1000 / 45, drop_after_s: 2,   // drop a tier when frames stay slower than this for this long
  raise_ms: 1000 / 58, raise_after_s: 10, // raise one tier once, after this long below this
};
