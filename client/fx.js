// Particle system. Coordinates are world pixels.
const MAX = 2000;
const rnd = (a, b) => a + Math.random() * (b - a);

export class Particles {
  constructor() { this.list = []; }

  add(p) {
    if (this.list.length >= MAX) return;
    this.list.push({ vx: 0, vy: 0, g: 0, drag: 0, size: 2, age: 0, life: 600, glow: false, shape: 'sq', alpha: 1, ...p });
  }

  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(o.speedMin ?? 20, o.speed ?? 90);
      const colors = o.colors || ['#fff'];
      this.add({
        x: x + rnd(-(o.spread ?? 4), o.spread ?? 4), y: y + rnd(-(o.spread ?? 4), o.spread ?? 4),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up ?? 0),
        g: o.g ?? 200, drag: o.drag ?? 2, size: o.size ?? rnd(1, 3), life: rnd(o.lifeMin ?? 300, o.life ?? 700),
        color: colors[Math.floor(Math.random() * colors.length)], glow: !!o.glow, shape: o.shape || 'sq', floor: o.floor,
      });
    }
  }

  update(dt) {
    const s = dt / 1000;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.age += dt;
      if (p.age >= p.life) { this.list.splice(i, 1); continue; }
      p.vx *= 1 - Math.min(1, p.drag * s);
      p.vy *= 1 - Math.min(1, p.drag * s);
      p.vy += p.g * s;
      p.x += p.vx * s; p.y += p.vy * s;
      if (p.floor !== undefined && p.y > p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.6; }
      if (p.shape === 'leaf') p.vx += Math.sin(p.age / 300 + p.seed) * 30 * s;
    }
  }

  draw(ctx, glowPass) {
    for (const p of this.list) {
      if (p.glow !== glowPass) continue;
      const t = p.age / p.life;
      const fade = p.shape === 'smoke' ? (1 - t) * 0.5 : t > 0.7 ? (1 - t) / 0.3 : 1;
      ctx.globalAlpha = Math.max(0, fade * p.alpha);
      ctx.fillStyle = p.color;
      if (p.shape === 'smoke') {
        const r = p.size * (1 + t * 2.5);
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
      } else if (p.shape === 'glow') {
        const r = p.size * (0.8 + 0.4 * Math.sin(p.age / 120 + (p.seed || 0)));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
        g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6);
      } else if (p.shape === 'leaf') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.age / 200 + p.seed) * 1.2);
        ctx.fillRect(-2, -1, 4, 2); ctx.restore();
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 2 * (1 - t) + 0.5;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (0.3 + t), p.size * (0.3 + t) * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}

export const HIT_COLORS = {
  slime: ['#5cd04a', '#3aa83a', '#b0ff98'],
  wolf: ['#c02020', '#8a1010', '#7a7a84'],
  bat: ['#7a2a6a', '#4e3c60', '#c02020'],
  skeleton: ['#f4f0e6', '#d8d4c8', '#b0ac9e'],
  boneking: ['#f4f0e6', '#a040d0', '#e0b030'],
  slimeking: ['#5cd04a', '#3aa83a', '#ffd700'],
  boar: ['#c02020', '#8a1010', '#6a4a30'],
  spider: ['#9aff40', '#3a3a2a', '#5a5a3a'],
  wraith: ['#a0c8ff', '#e0f0ff', '#6080c0'],
  lich: ['#f4f0e6', '#b070ff', '#4a1a6a'],
  wisp: ['#7dffb0', '#d0fff0', '#40c080'],
  crab: ['#e85a36', '#c83a22', '#ffd0a0'],
  crabking: ['#e85a36', '#c83a22', '#ffd700'],
  pirate: ['#d02828', '#8a1010', '#ff6060'],
  player: ['#d02828', '#8a1010', '#ff6060'],
};
