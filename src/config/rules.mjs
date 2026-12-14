// Every tunable for the rules lives here (and in the other config files). Units: sheet units, 780 x 1688 (2 per css px).
export const SHEET = { w: 780, h: 1688, max_creases: 2 };
export const INK = {
  threshold: 0.37,      // field value above which a cell counts as inked
  cap: 1.6,             // max field value per cell
  scale: 170,           // field value -> byte for the GPU texture
  soak: {
    enabled: true,      // toggle in settings (or ?soak=0): ink sinks into the paper over time
    seconds: 9,         // wet time until fully soaked in
    absorb_mult: 0.25,  // fully soaked ink is soaked up this much slower by a blotter
    ghost_floor: 0.30,  // fully soaked ink leaves a grey ghost (field value) that buffing can't lift; counts as clean
    every_ticks: 20,
  },
  stamp_chunks: 6,      // a splash is stamped over this many ticks (the grow-out)
};
export const RULES = {
  tick_hz: 60,
  seed: 1234,
  lose_below: 0.40,     // lose when clean fraction drops below this
  stars: [0.60, 0.75, 0.90],
  telegraph_s: 1.0,     // a ring shows where a drop lands this long before impact
  start_xp: 0,
};
export const ECONOMY = { xp_per_volume: 0.0016 };
export const ABILITIES = {
  still: { duration_s: 6, cooldown_s: 28 },   // stops ink soaking into the paper
  lift: { radius: 150, cooldown_s: 22 },      // clears a circle, stains included
};
export const STAIN = { blocks_placement: true, slows_blotters: true, slow_mult: 0.7 };
