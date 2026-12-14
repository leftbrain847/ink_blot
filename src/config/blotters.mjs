// Two stone-disc blotters. Each travels a circle around where it was dropped and soaks the ink under it, then lifts off.
export const BLOTTERS = {
  lifetime_s: 7,
  place_cooldown_s: 1.5,
  max_active: 3,
  push_scale: 1.0,      // ink field value -> push the ink puts on a blotter
  falloff: 1.5,         // how fast soaking drops when push is over hold
  types: {
    wide: {
      pad_radius: 46, hold: 1.05,
      tiers: [ // tier 0 is the base; each upgrade widens the circle
        { orbit: 110, speed: 140, absorb: 1.5, cost: 0 },
        { orbit: 145, speed: 140, absorb: 1.6, cost: 40 },
        { orbit: 185, speed: 150, absorb: 1.7, cost: 90 },
        { orbit: 230, speed: 160, absorb: 1.8, cost: 160 },
      ],
    },
    quick: {
      pad_radius: 34, hold: 0.9,
      tiers: [ // the circle stays small; each upgrade is faster
        { orbit: 48, speed: 300, absorb: 1.5, cost: 0 },
        { orbit: 48, speed: 400, absorb: 1.6, cost: 40 },
        { orbit: 48, speed: 520, absorb: 1.7, cost: 90 },
        { orbit: 48, speed: 660, absorb: 1.8, cost: 160 },
      ],
    },
  },
};
