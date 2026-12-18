// All grafik ritas med kod – inga externa bildfiler.
export const TS = 32;
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
};
// Tiles som ritas ovanpå en grund (gräs/grotta) och sticker upp
const OVERLAY = { [T.TREE]: T.GRASS, [T.FLOWERS]: T.GRASS, [T.BUSH]: T.GRASS, [T.DEAD_TREE]: T.GRASS, [T.WELL]: T.DIRT, [T.FIRE]: T.GRASS, [T.ROCK]: T.GRASS };

function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function px(ctx, color, x, y, w = 1, h = 1) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

function noise(ctx, base, colors, seed, density = 0.25) {
  px(ctx, base, 0, 0, TS, TS);
  for (let y = 0; y < TS; y += 2) for (let x = 0; x < TS; x += 2) {
    const r = hash(x, y, seed);
    if (r < density) px(ctx, colors[Math.floor(r / density * colors.length)], x, y, 2, 2);
  }
}

function makeCanvas(w = TS, h = TS) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------- Tiles ----------
const tileCache = new Map();
function drawBase(ctx, t, v) {
  switch (t) {
    case T.GRASS: noise(ctx, '#3f7a2a', ['#4c8a33', '#356b23', '#5a9a3c'], v); break;
    case T.DIRT: noise(ctx, '#7a5a36', ['#8a6840', '#6a4c2c', '#94744a'], v + 10, 0.3); break;
    case T.SAND: noise(ctx, '#cdb57a', ['#d8c28a', '#bba068'], v + 20); break;
    case T.CAVE_FLOOR: noise(ctx, '#3a3530', ['#45403a', '#2f2a26', '#4c463f'], v + 30, 0.3); break;
    case T.FLOOR: px(ctx, '#8a6238', 0, 0, TS, TS); for (let y = 0; y < TS; y += 8) px(ctx, '#6a4826', 0, y, TS, 1); break;
    default: px(ctx, '#000', 0, 0, TS, TS);
  }
}

function tree(ctx, v) {
  px(ctx, 'rgba(0,0,0,.25)', 6, 24, 22, 6);
  px(ctx, '#5a3a1e', 13, 20, 6, 10);
  const greens = ['#1f5a1c', '#2b7224', '#3b8c2e'];
  const blobs = [[16, 12, 12], [9, 15, 8], [23, 15, 8], [16, 7, 8]];
  blobs.forEach(([cx, cy, r], i) => {
    ctx.fillStyle = greens[(i + Math.floor(v * 3)) % 3];
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  });
  for (let i = 0; i < 8; i++) px(ctx, '#4aa03a', 6 + hash(i, v * 99) * 18, 3 + hash(v * 77, i) * 14, 2, 2);
}

function tileImage(t, x, y) {
  const v = Math.floor(hash(x, y) * 4);
  const key = `${t}:${v}`;
  if (tileCache.has(key)) return tileCache.get(key);
  const c = makeCanvas(); const ctx = c.getContext('2d');
  if (OVERLAY[t] !== undefined) drawBase(ctx, OVERLAY[t], v);
  switch (t) {
    case T.GRASS: case T.DIRT: case T.SAND: case T.CAVE_FLOOR: case T.FLOOR: drawBase(ctx, t, v); break;
    case T.TREE: tree(ctx, v); break;
    case T.DEAD_TREE:
      px(ctx, '#4a3220', 14, 8, 4, 22); px(ctx, '#4a3220', 8, 10, 6, 2); px(ctx, '#4a3220', 18, 6, 6, 2);
      px(ctx, '#4a3220', 8, 6, 2, 4); px(ctx, '#4a3220', 22, 2, 2, 4); px(ctx, '#4a3220', 18, 14, 8, 2); break;
    case T.FLOWERS:
      for (let i = 0; i < 6; i++) {
        const fx = 3 + hash(i, v) * 24, fy = 3 + hash(v, i) * 24;
        px(ctx, '#2b6a1f', fx + 1, fy + 2, 1, 3);
        px(ctx, ['#ff6b8a', '#ffe14b', '#fff', '#b58cff'][(i + v) % 4], fx, fy, 3, 3);
      } break;
    case T.BUSH:
      ctx.fillStyle = '#2a6b22'; ctx.beginPath(); ctx.arc(16, 20, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d8a2f'; ctx.beginPath(); ctx.arc(13, 17, 5, 0, Math.PI * 2); ctx.fill();
      px(ctx, '#d8263a', 20, 16, 2, 2); px(ctx, '#d8263a', 11, 22, 2, 2); break;
    case T.ROCK: case T.CAVE_WALL: {
      const base = t === T.ROCK ? '#6b6660' : '#26221e';
      px(ctx, base, 0, 0, TS, TS);
      for (let i = 0; i < 5; i++) {
        const rx = hash(i, v + t) * 24, ry = hash(v + t, i) * 24;
        px(ctx, t === T.ROCK ? '#86807a' : '#36302a', rx, ry, 8, 6);
        px(ctx, t === T.ROCK ? '#4c4844' : '#191612', rx, ry + 6, 8, 2);
      } break;
    }
    case T.WALL:
      px(ctx, '#8a8278', 0, 0, TS, TS);
      for (let y = 0; y < TS; y += 8) {
        px(ctx, '#5c564e', 0, y, TS, 1);
        for (let x = (y / 8) % 2 ? 0 : 8; x < TS; x += 16) px(ctx, '#5c564e', x, y, 1, 8);
      } break;
    case T.ROOF:
      px(ctx, '#7a2e22', 0, 0, TS, TS);
      for (let y = 0; y < TS; y += 6) { px(ctx, '#5a1e16', 0, y + 4, TS, 2); for (let x = (y / 6) % 2 ? 0 : 6; x < TS; x += 12) px(ctx, '#943a2c', x, y, 6, 4); }
      break;
    case T.DOOR:
      px(ctx, '#8a8278', 0, 0, TS, TS); px(ctx, '#4a2e18', 8, 4, 16, 28); px(ctx, '#6a4424', 10, 6, 12, 26); px(ctx, '#e0c060', 19, 18, 2, 2); break;
    case T.BRIDGE:
      px(ctx, '#2a5a8a', 0, 0, TS, TS);
      for (let x = 0; x < TS; x += 8) { px(ctx, '#8a6238', x, 0, 7, TS); px(ctx, '#6a4826', x + 6, 0, 1, TS); }
      px(ctx, '#4a2e18', 0, 0, TS, 2); px(ctx, '#4a2e18', 0, 30, TS, 2); break;
    case T.STAIRS_DOWN: case T.STAIRS_UP:
      drawBase(ctx, t === T.STAIRS_DOWN ? T.DIRT : T.CAVE_FLOOR, v);
      for (let i = 0; i < 4; i++) { const c2 = t === T.STAIRS_DOWN ? 20 + i * 12 : 80 - i * 12; px(ctx, `rgb(${c2},${c2 - 5},${c2 - 10})`, 4, 4 + i * 6, 24, 6); }
      break;
    case T.WELL:
      ctx.fillStyle = '#7a7268'; ctx.beginPath(); ctx.arc(16, 18, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a3a5a'; ctx.beginPath(); ctx.arc(16, 18, 8, 0, Math.PI * 2); ctx.fill();
      px(ctx, '#5a3a1e', 4, 2, 3, 16); px(ctx, '#5a3a1e', 25, 2, 3, 16); px(ctx, '#5a3a1e', 4, 2, 24, 3); break;
    case T.FIRE:
      for (let i = 0; i < 5; i++) px(ctx, '#7a7268', 6 + i * 4, 24, 4, 4);
      px(ctx, '#5a3a1e', 8, 20, 16, 3); break;
    case T.WATER: px(ctx, '#2a5a8a', 0, 0, TS, TS); break;
  }
  tileCache.set(key, c);
  return c;
}

export function drawTile(ctx, t, x, y, sx, sy, time) {
  if (t === T.WATER) {
    px(ctx, '#2a5a8a', sx, sy, TS, TS);
    for (let i = 0; i < 3; i++) {
      const wx = (hash(x, y, i) * TS + time * 0.01 * (i + 1)) % TS;
      const wy = Math.floor(hash(y, x, i) * 28);
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(time / 400 + i + x);
      px(ctx, '#6aa8d8', sx + wx, sy + wy, 6, 2);
      ctx.globalAlpha = 1;
    }
    return;
  }
  ctx.drawImage(tileImage(t, x, y), sx, sy);
  if (t === T.FIRE) {
    const f = Math.sin(time / 90 + x) * 2;
    px(ctx, '#ff6a00', sx + 10, sy + 12 - f, 12, 10 + f);
    px(ctx, '#ffb300', sx + 13, sy + 14 - f, 6, 8 + f);
    px(ctx, '#fff3a0', sx + 15, sy + 17, 2, 4);
  }
}

// ---------- Figurer ----------
export const LOOKS = [
  { tunic: '#2f5fb0', hair: '#3a2410', skin: '#f0c8a0' },
  { tunic: '#b03030', hair: '#e0c050', skin: '#f0c8a0' },
  { tunic: '#2e8a3e', hair: '#1a1a1a', skin: '#c89068' },
  { tunic: '#7a3aa0', hair: '#c0c0c0', skin: '#f0c8a0' },
  { tunic: '#a0702a', hair: '#8a2a10', skin: '#e8b890' },
  { tunic: '#3a3a3a', hair: '#5a3a1a', skin: '#8a5a3a' },
  { tunic: '#2aa0a0', hair: '#f0f0f0', skin: '#f0c8a0' },
  { tunic: '#d0a020', hair: '#2a1a0a', skin: '#c89068' },
];
const ARMOR_TINT = { leather: '#6a4424', chain: '#9aa0a8', plate: '#c8ccd4' };
const WEAPON_COLOR = { stick: '#8a6238', dagger: '#c0c0c0', ironsword: '#d8d8e0', steelaxe: '#a8b0c0', runeblade: '#7af0ff' };

export function drawHumanoid(ctx, x, y, look, dir, step, opts = {}) {
  const L = LOOKS[look % LOOKS.length];
  const bob = step ? 1 : 0;
  px(ctx, 'rgba(0,0,0,.3)', x + 8, y + 28, 16, 4);
  // Ben
  const legA = step === 1 ? 2 : 0, legB = step === 2 ? 2 : 0;
  px(ctx, '#3a2a1a', x + 11, y + 22 - legA, 4, 8);
  px(ctx, '#3a2a1a', x + 17, y + 22 - legB, 4, 8);
  // Kropp
  const body = opts.armor && ARMOR_TINT[opts.armor] ? ARMOR_TINT[opts.armor] : L.tunic;
  px(ctx, body, x + 9, y + 13 - bob, 14, 11);
  px(ctx, L.tunic, x + 9, y + 21 - bob, 14, 3);
  px(ctx, '#4a2e18', x + 9, y + 20 - bob, 14, 2);
  // Armar
  px(ctx, body, x + 6, y + 14 - bob, 3, 8); px(ctx, body, x + 23, y + 14 - bob, 3, 8);
  px(ctx, L.skin, x + 6, y + 22 - bob, 3, 2); px(ctx, L.skin, x + 23, y + 22 - bob, 3, 2);
  // Huvud
  px(ctx, L.skin, x + 10, y + 3 - bob, 12, 11);
  px(ctx, L.hair, x + 9, y + 1 - bob, 14, 4);
  if (dir === 'up') px(ctx, L.hair, x + 9, y + 1 - bob, 14, 10);
  else {
    px(ctx, L.hair, x + 9, y + 3 - bob, 2, 6); px(ctx, L.hair, x + 21, y + 3 - bob, 2, 6);
    if (dir === 'down') { px(ctx, '#1a1a1a', x + 13, y + 7 - bob, 2, 2); px(ctx, '#1a1a1a', x + 18, y + 7 - bob, 2, 2); }
    if (dir === 'left') { px(ctx, '#1a1a1a', x + 11, y + 7 - bob, 2, 2); px(ctx, L.hair, x + 17, y + 3 - bob, 6, 6); }
    if (dir === 'right') { px(ctx, '#1a1a1a', x + 19, y + 7 - bob, 2, 2); px(ctx, L.hair, x + 9, y + 3 - bob, 6, 6); }
  }
  // Vapen
  if (opts.weapon) {
    const c = WEAPON_COLOR[opts.weapon] || '#ccc';
    const wx = dir === 'left' ? x + 2 : x + 26;
    px(ctx, c, wx, y + 10 - bob, 2, 12);
    px(ctx, '#5a3a1e', wx - 1, y + 20 - bob, 4, 2);
    if (opts.weapon === 'runeblade') { ctx.globalAlpha = 0.4; px(ctx, '#7af0ff', wx - 1, y + 9 - bob, 4, 14); ctx.globalAlpha = 1; }
  }
}

export function drawMonster(ctx, kind, x, y, dir, time, id) {
  const ph = (time / 150 + (id ? id.length * 7 + id.charCodeAt(id.length - 1) : 0));
  switch (kind) {
    case 'slime': {
      const s = Math.sin(ph) * 2;
      px(ctx, 'rgba(0,0,0,.3)', x + 6, y + 27, 20, 4);
      ctx.fillStyle = '#5ad04a';
      ctx.beginPath(); ctx.ellipse(x + 16, y + 21 - s / 2, 11 + s / 2, 8 - s / 2, 0, Math.PI, 0); ctx.fill();
      px(ctx, '#5ad04a', x + 5 - s / 2, y + 21, 22 + s, 6);
      px(ctx, '#a8ff98', x + 10, y + 15 - s / 2, 4, 3);
      px(ctx, '#123', x + 12, y + 19, 2, 3); px(ctx, '#123', x + 19, y + 19, 2, 3);
      break;
    }
    case 'wolf': {
      const leg = Math.sin(ph * 2) > 0 ? 1 : 0;
      const flip = dir === 'left';
      ctx.save(); if (flip) { ctx.translate(x * 2 + 32, 0); ctx.scale(-1, 1); }
      px(ctx, 'rgba(0,0,0,.3)', x + 4, y + 27, 24, 4);
      px(ctx, '#6a6a70', x + 6, y + 14, 18, 9);
      px(ctx, '#55555c', x + 7 + leg, y + 22, 3, 7); px(ctx, '#55555c', x + 20 - leg, y + 22, 3, 7);
      px(ctx, '#7a7a82', x + 21, y + 9, 9, 8); px(ctx, '#7a7a82', x + 28, y + 12, 4, 4);
      px(ctx, '#55555c', x + 22, y + 6, 3, 4);
      px(ctx, '#ffd000', x + 26, y + 11, 2, 2);
      px(ctx, '#6a6a70', x + 1, y + 12, 6, 3);
      ctx.restore();
      break;
    }
    case 'bat': {
      const w = Math.sin(ph * 3) * 6;
      const hy = y + 10 + Math.sin(ph) * 3;
      px(ctx, 'rgba(0,0,0,.25)', x + 10, y + 28, 12, 3);
      ctx.fillStyle = '#3a2a4a';
      ctx.beginPath(); ctx.moveTo(x + 16, hy + 4); ctx.lineTo(x + 2, hy - w); ctx.lineTo(x + 6, hy + 8); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 16, hy + 4); ctx.lineTo(x + 30, hy - w); ctx.lineTo(x + 26, hy + 8); ctx.fill();
      px(ctx, '#4a3a5a', x + 12, hy, 8, 9);
      px(ctx, '#ff3030', x + 13, hy + 3, 2, 2); px(ctx, '#ff3030', x + 17, hy + 3, 2, 2);
      break;
    }
    case 'skeleton': case 'boneking': {
      const big = kind === 'boneking';
      ctx.save();
      if (big) { ctx.translate(x + 16, y + 30); ctx.scale(1.5, 1.5); ctx.translate(-x - 16, -y - 30); }
      const step = Math.sin(ph) > 0 ? 1 : 0;
      px(ctx, 'rgba(0,0,0,.3)', x + 8, y + 28, 16, 4);
      px(ctx, '#e8e4d8', x + 11, y + 22 - step, 3, 8); px(ctx, '#e8e4d8', x + 18, y + 22 - (1 - step), 3, 8);
      for (let i = 0; i < 4; i++) px(ctx, '#e8e4d8', x + 10, y + 13 + i * 2, 12, 1);
      px(ctx, '#e8e4d8', x + 15, y + 13, 2, 9);
      px(ctx, '#e8e4d8', x + 7, y + 13, 2, 9); px(ctx, '#e8e4d8', x + 23, y + 13, 2, 9);
      px(ctx, '#f0ece0', x + 10, y + 2, 12, 10);
      px(ctx, '#1a1010', x + 12, y + 5, 3, 3); px(ctx, '#1a1010', x + 17, y + 5, 3, 3);
      px(ctx, '#1a1010', x + 13, y + 10, 6, 1);
      if (big) {
        px(ctx, '#e0b030', x + 9, y - 1, 14, 3);
        px(ctx, '#e0b030', x + 9, y - 4, 2, 3); px(ctx, '#e0b030', x + 15, y - 4, 2, 3); px(ctx, '#e0b030', x + 21, y - 4, 2, 3);
        px(ctx, '#ff3030', x + 13, y + 6, 1, 1); px(ctx, '#ff3030', x + 18, y + 6, 1, 1);
        px(ctx, '#6a1a8a', x + 9, y + 12, 14, 10);
      }
      px(ctx, '#a0a0a8', x + 25, y + 6, 2, 16);
      ctx.restore();
      break;
    }
  }
}

export function drawNpc(ctx, x, y, look, time) {
  drawHumanoid(ctx, x, y, look, 'down', 0, {});
  // liten pratbubbla-ikon som guppar
  const b = Math.sin(time / 300) * 2;
  px(ctx, '#fff', x + 22, y - 10 + b, 10, 8); px(ctx, '#fff', x + 24, y - 2 + b, 2, 2);
  px(ctx, '#333', x + 24, y - 7 + b, 6, 1); px(ctx, '#333', x + 24, y - 5 + b, 4, 1);
}

export function drawItemIcon(ctx, kind, x, y) {
  switch (kind) {
    case 'gold':
      for (const [dx, dy] of [[8, 16], [16, 18], [12, 11]]) {
        px(ctx, '#a07a10', x + dx, y + dy + 2, 9, 3); px(ctx, '#ffd700', x + dx, y + dy, 9, 3); px(ctx, '#fff3a0', x + dx + 2, y + dy, 3, 1);
      } break;
    case 'potion': case 'bigpotion': {
      const big = kind === 'bigpotion';
      px(ctx, '#d8d8e0', x + 13, y + 5, 6, 5); px(ctx, '#8a6238', x + 13, y + 3, 6, 3);
      px(ctx, '#d8d8e0', x + (big ? 7 : 9), y + 10, big ? 18 : 14, big ? 16 : 14);
      px(ctx, big ? '#c02040' : '#e04848', x + (big ? 8 : 10), y + 14, big ? 16 : 12, big ? 11 : 9);
      px(ctx, '#fff', x + (big ? 9 : 11), y + 12, 2, 4);
      break;
    }
    case 'dagger': case 'ironsword': case 'runeblade': case 'stick': {
      const c = WEAPON_COLOR[kind];
      const len = { stick: 18, dagger: 12, ironsword: 20, runeblade: 22 }[kind];
      ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(-Math.PI / 4);
      px(ctx, c, -2, -len / 2 - 4, 4, len); px(ctx, '#e0b030', -6, len / 2 - 4, 12, 3); px(ctx, '#5a3a1e', -2, len / 2 - 1, 4, 6);
      ctx.restore(); break;
    }
    case 'steelaxe':
      ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(-Math.PI / 4);
      px(ctx, '#5a3a1e', -1, -12, 3, 26); px(ctx, '#a8b0c0', 2, -12, 8, 10); ctx.restore(); break;
    case 'leather': case 'chain': case 'plate': case 'cloth': {
      const c = ARMOR_TINT[kind] || '#a0906a';
      px(ctx, c, x + 8, y + 8, 16, 18); px(ctx, c, x + 4, y + 8, 4, 10); px(ctx, c, x + 24, y + 8, 4, 10);
      px(ctx, '#0003', x + 13, y + 8, 6, 4);
      if (kind === 'chain') for (let i = 0; i < 6; i++) px(ctx, '#6a7078', x + 9 + (i % 3) * 5, y + 13 + Math.floor(i / 3) * 6, 3, 2);
      break;
    }
  }
}
