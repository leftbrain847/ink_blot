// 10 waves. Each entry: [type, count, gap_s]. Drops of a wave start `start_s` after the previous wave ends.
export const WAVES = {
  between_s: 4,
  list: [
    [['blot', 2, 3.2], ['drip', 2, 1.5]],
    [['blot', 3, 3.0], ['drip', 3, 1.2]],
    [['splatter', 2, 3.0], ['blot', 2, 3.0], ['drip', 3, 1.2]],
    [['wash', 2, 3.5], ['blot', 3, 2.8]],
    [['stain', 2, 3.5], ['splatter', 2, 2.8], ['drip', 4, 1.0]],
    [['blot', 4, 2.6], ['wash', 2, 3.0], ['drip', 4, 1.0]],
    [['splatter', 3, 2.6], ['stain', 2, 3.0], ['blot', 3, 2.6]],
    [['wash', 3, 3.0], ['blot', 4, 2.4], ['drip', 5, 0.9]],
    [['splatter', 4, 2.4], ['stain', 3, 2.6], ['blot', 4, 2.4]],
    [['blot', 5, 2.2], ['splatter', 4, 2.2], ['wash', 3, 2.8], ['stain', 3, 2.4], ['drip', 6, 0.8]],
  ],
  margin: 120,          // landing points stay this far from the sheet edge
};
