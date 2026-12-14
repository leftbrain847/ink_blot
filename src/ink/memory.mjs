/** GPU memory estimate for one quality tier, in MB: the ink field texture (ink, soak, density), the baked paper, the canvas back buffer. */
export function memoryMB({ sheetW, sheetH, inkBytesPerCell = 4, paperScale, dpr, cssW, cssH }) {
  const ink = sheetW * sheetH * inkBytesPerCell;
  const paper = Math.round(sheetW * paperScale) * Math.round(sheetH * paperScale) * 4;
  const back = Math.round(cssW * dpr) * Math.round(cssH * dpr) * 4 * 2; // colour + depth/stencil, rough
  const mb = (n) => Math.round((n / 1048576) * 100) / 100;
  return { ink: mb(ink), paper: mb(paper), back: mb(back), total: mb(ink + paper + back) };
}
