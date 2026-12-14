// 2D canvas renderer for browsers without WebGL2: same game, plainer look. Ink comes from the same field bytes.
export function createFallbackLayer(canvas, { sheetW, sheetH, bytes }) {
  const ctx = canvas.getContext('2d');
  const lw = Math.round(sheetW / 2), lh = Math.round(sheetH / 2);
  const off = document.createElement('canvas'); off.width = lw; off.height = lh; const octx = off.getContext('2d');
  const img = octx.createImageData(lw, lh);
  const paper = document.createElement('canvas'); paper.width = lw; paper.height = lh; const pctx = paper.getContext('2d');
  let creases = [];
  const state = { tier: 'low', dpr: 1, paperScale: 0.5 };
  function bakePaper(c) {
    if (c) creases = c;
    const g = pctx.createRadialGradient(lw / 2, lh / 2, lh * 0.2, lw / 2, lh / 2, lh * 0.75);
    g.addColorStop(0, '#ece4d2'); g.addColorStop(1, '#cdbf9e'); pctx.fillStyle = g; pctx.fillRect(0, 0, lw, lh);
    for (let i = 0; i < 2500; i++) { pctx.fillStyle = `rgba(${Math.random() < 0.5 ? '120,95,60' : '255,250,240'},0.06)`; pctx.fillRect(Math.random() * lw, Math.random() * lh, 2, 2); }
    pctx.lineWidth = 1.5;
    for (const c2 of creases) { const dx = Math.cos(c2.a) * lw * 2, dy = Math.sin(c2.a) * lw * 2; pctx.strokeStyle = 'rgba(110,85,55,.25)'; pctx.beginPath(); pctx.moveTo(c2.x / 2 - dx, c2.y / 2 - dy); pctx.lineTo(c2.x / 2 + dx, c2.y / 2 + dy); pctx.stroke(); pctx.strokeStyle = 'rgba(255,253,245,.4)'; pctx.beginPath(); pctx.moveTo(c2.x / 2 - dx - 1, c2.y / 2 - dy - 1); pctx.lineTo(c2.x / 2 + dx - 1, c2.y / 2 + dy - 1); pctx.stroke(); }
  }
  function setSize(w, h) { canvas.width = w; canvas.height = h; }
  return {
    renderer: null, state,
    setTier(t, w, h) { state.tier = t; if (w) setSize(w, h); },
    resize(w, h) { setSize(w, h); }, bakePaper, setSoak() {},
    draw(blotters, { inkDirty = true, clouding = 0 } = {}) {
      const d = img.data; const thr = 0.37 * 170;
      if (inkDirty) for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const k = ((y * 2) * sheetW + x * 2) * 4, v = bytes[k], o = (y * lw + x) * 4; const a = v > thr ? bytes[k + 2] : 0; d[o] = 12; d[o + 1] = 12; d[o + 2] = 14; d[o + 3] = a; }
      octx.putImageData(img, 0, 0);
      const W = canvas.width, H = canvas.height; ctx.drawImage(paper, 0, 0, W, H); ctx.drawImage(off, 0, 0, W, H);
      const k = W / sheetW;
      for (const b of blotters) { ctx.globalAlpha = b.alpha; const g = ctx.createRadialGradient((b.x - b.r * 0.3) * k, (b.y - b.r * 0.3) * k, b.r * 0.1 * k, b.x * k, b.y * k, b.r * k); g.addColorStop(0, '#b9b5ab'); g.addColorStop(1, '#8c887f'); ctx.fillStyle = g; ctx.shadowColor = 'rgba(40,30,20,.4)'; ctx.shadowBlur = 8 * k; ctx.beginPath(); ctx.arc(b.x * k, b.y * k, b.r * k, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
    },
    dispose() {},
  };
}
