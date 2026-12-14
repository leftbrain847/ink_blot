// The 2D overlay: telegraph rings, falling glossy drops, the paper flower gauge. Painted with soft light and shadow.
import { DROPS } from '../config/drops.mjs';
import { RULES } from '../config/rules.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function drawOverlay(ctx, k, world, opts) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save(); ctx.scale(k, k);
  const T = RULES.telegraph_s * RULES.tick_hz;
  for (const d of world.drops) {
    const rem = d.land - world.tick, u = clamp(1 - rem / T, 0, 1), type = DROPS.types[d.type];
    const size = type.size;
    // shadow ring, tightening to the landing point
    const rr = size * (1.5 - 1.0 * u);
    const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, rr);
    g.addColorStop(0, `rgba(40,35,30,${0.05 + 0.25 * u})`); g.addColorStop(1, 'rgba(40,35,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x, d.y, rr, rr * 0.8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(30,28,26,${0.25 + 0.3 * u})`; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(d.x, d.y, rr, rr * 0.8, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,28,26,.14)'; ctx.beginPath(); ctx.ellipse(d.x, d.y, rr * 1.5, rr * 1.2, 0, 0, 7); ctx.stroke();
    // the drop itself: a glossy teardrop falling from above
    const h = DROPS.fall_height * Math.pow(1 - u, 1.7), dr = size * (0.16 + 0.1 * u), dy = d.y - h;
    if (dy > -80) {
      ctx.save(); ctx.translate(d.x, dy);
      const gr = ctx.createRadialGradient(-dr * 0.3, -dr * 0.4, dr * 0.1, 0, 0, dr * 1.1);
      gr.addColorStop(0, '#7a7a82'); gr.addColorStop(0.3, '#141318'); gr.addColorStop(1, '#030304');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -dr * 2.6);
      ctx.bezierCurveTo(dr * 0.5, -dr * 1.6, dr * 1.05, -dr * 0.6, dr, 0); ctx.bezierCurveTo(dr * 0.9, dr * 0.9, -dr * 0.9, dr * 0.9, -dr, 0); ctx.bezierCurveTo(-dr * 1.05, -dr * 0.6, -dr * 0.5, -dr * 1.6, 0, -dr * 2.6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-dr * 0.35, -dr * 0.35, dr * 0.18, dr * 0.32, -0.3, 0, 7); ctx.fill();
      ctx.restore();
    }
  }
  if (opts.liftArmed) { ctx.strokeStyle = 'rgba(30,28,26,.4)'; ctx.setLineDash([10, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(opts.pointer.x, opts.pointer.y, opts.liftR, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  // paper flower gauge, bottom left: petals droop as the sheet gets dirtier
  const wilt = clamp((world.clean() - RULES.lose_below) / (1 - RULES.lose_below), 0, 1); // 1 = perky
  const fx = 62, fy = 1560;
  ctx.save(); ctx.translate(fx, fy);
  ctx.fillStyle = 'rgba(60,45,30,.22)'; ctx.beginPath(); ctx.ellipse(10, 38, 44, 14, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6c7a63'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 36); ctx.quadraticCurveTo(-6 - (1 - wilt) * 10, 12, (1 - wilt) * 14, -6 + (1 - wilt) * 10); ctx.stroke();
  ctx.translate((1 - wilt) * 14, -6 + (1 - wilt) * 10);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + 0.4, droop = 1 - wilt, len = 22 - droop * 5, wd = 11 - droop * 2;
    ctx.save(); ctx.rotate(a); ctx.scale(1, 1 - droop * 0.35);
    const g = ctx.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, '#d9d4c6'); g.addColorStop(1, droop > 0.5 ? '#c9c2ae' : '#fffdf6');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(70,60,45,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-wd, -len * 0.55, 0, -len); ctx.quadraticCurveTo(wd, -len * 0.55, 0, 0); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#c9a94a'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  ctx.restore(); ctx.restore(); ctx.restore();
}
