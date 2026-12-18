// Day/night cycle and dynamic lighting.
const lightCanvas = document.createElement('canvas');
const lctx = lightCanvas.getContext('2d');

// phase: 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset
export function skyAt(phase, rain) {
  const sun = -Math.cos(phase * Math.PI * 2);
  let dark = Math.min(1, Math.max(0, (0.3 - sun) / 0.8)) * 0.82;
  if (rain) dark = Math.min(0.9, dark + 0.22);
  const warm = Math.max(0, 1 - Math.abs(sun) / 0.35);   // golden hour around sunrise and sunset
  return { dark, warm, sun, night: dark > 0.35 };
}

export function clockText(phase) {
  const mins = Math.floor(phase * 24 * 60);
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m - (m % 10)).padStart(2, '0')}`;
}

// lights: [{x, y, r, i, color}] in view-local world pixels
export function applyLighting(ctx, w, h, sky, lights, cave) {
  const dark = cave ? 0.9 : sky.dark;
  if (sky.warm > 0 && !cave) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = `rgba(255,130,50,${0.45 * sky.warm})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (dark <= 0.01) return;
  if (lightCanvas.width !== Math.ceil(w) || lightCanvas.height !== Math.ceil(h)) {
    lightCanvas.width = Math.ceil(w); lightCanvas.height = Math.ceil(h);
  }
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, lightCanvas.width, lightCanvas.height);
  lctx.fillStyle = cave ? `rgba(4,3,8,${dark})` : sky.indoor ? `rgba(22,12,6,${dark})` : `rgba(8,12,38,${dark})`;
  lctx.fillRect(0, 0, lightCanvas.width, lightCanvas.height);
  lctx.globalCompositeOperation = 'destination-out';
  for (const L of lights) {
    const g = lctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
    g.addColorStop(0, `rgba(0,0,0,${L.i})`);
    g.addColorStop(0.5, `rgba(0,0,0,${L.i * 0.6})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
  }
  ctx.drawImage(lightCanvas, 0, 0);
  // Coloured glow on top
  ctx.globalCompositeOperation = 'lighter';
  for (const L of lights) {
    if (!L.color) continue;
    const r = L.r * 0.7;
    const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, r);
    g.addColorStop(0, L.color.replace('A', String(0.28 * dark * L.i)));
    g.addColorStop(1, L.color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.fillRect(L.x - r, L.y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}
