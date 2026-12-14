// Drop types. Each makes a splash with the same generator (src/game/splash.mjs), shaped by these numbers.
// size: pool scale in sheet units; fingers: [min,max]; droplets: count of free droplets; speed: fall speed (push); volume: hp-like weight.
export const DROPS = {
  fall_height: 900,     // how far above the landing point a drop is drawn at the start of its fall (sheet units)
  types: {
    blot:      { size: 90, fingers: [13, 20], droplets: 150, pool_stretch: 1.0, ring: false, speed: 1.0, volume: 1.0 },
    drip:      { size: 40, fingers: [6, 9],   droplets: 50,  pool_stretch: 1.0, ring: false, speed: 1.4, volume: 0.35 },
    splatter:  { size: 75, fingers: [18, 26], droplets: 260, pool_stretch: 0.8, ring: false, speed: 1.1, volume: 0.8 },
    wash:      { size: 80, fingers: [3, 5],   droplets: 40,  pool_stretch: 2.4, ring: false, speed: 0.7, volume: 0.9 },
    stain:     { size: 60, fingers: [4, 7],   droplets: 40,  pool_stretch: 1.0, ring: true,  speed: 1.0, volume: 0.7 },
  },
  size_jitter: 0.18,
};
