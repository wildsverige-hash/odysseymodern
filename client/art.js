// All artwork is drawn in code – no external image files.
export const TS = 32;
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
  LANTERN: 20, BARREL: 21, CRATE: 22, TORCH: 23,
};
const OUTLINE = '#120d08';

export function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function px(ctx, color, x, y, w = 1, h = 1) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function circle(ctx, color, x, y, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function ellipse(ctx, color, x, y, rx, ry) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function makeCanvas(w = TS, h = TS) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------- Ground tiles ----------
const GRASS = { base: '#3b7a2a', dark: '#2c6420', mid: '#357224', light: '#4f9334', tip: '#66a843' };

function grass(ctx, v) {
  px(ctx, GRASS.base, 0, 0, TS, TS);
  for (let i = 0; i < 26; i++) {
    const r = hash(i, v, 1);
    ctx.globalAlpha = 0.6; px(ctx, r < 0.5 ? GRASS.dark : GRASS.mid, hash(v, i, 2) * 30, hash(i, v, 3) * 30, 3, 3); ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 22; i++) {
    const x = hash(i, v, 4) * 31, y = hash(v, i, 5) * 29;
    px(ctx, GRASS.dark, x, y + 1, 1, 3);
    px(ctx, hash(i, i, v) < 0.5 ? GRASS.light : GRASS.tip, x, y, 1, 2);
  }
}
function dirt(ctx, v) {
  px(ctx, '#7d5c3a', 0, 0, TS, TS);
  for (let i = 0; i < 30; i++) { ctx.globalAlpha = 0.5; px(ctx, hash(i, v, 6) < 0.5 ? '#6c4e30' : '#8c6a45', hash(i, v, 7) * 30, hash(v, i, 8) * 30, 3, 2); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) { const x = hash(i, v, 9) * 28, y = hash(v, i, 10) * 28; px(ctx, '#9c7f5c', x, y, 3, 2); px(ctx, '#55402a', x, y + 2, 3, 1); }
}
function caveFloor(ctx, v) {
  px(ctx, '#3d362f', 0, 0, TS, TS);
  for (let i = 0; i < 30; i++) { ctx.globalAlpha = 0.6; px(ctx, hash(i, v, 11) < 0.5 ? '#332d27' : '#4a423a', hash(i, v, 12) * 30, hash(v, i, 13) * 30, 3, 3); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const x = hash(i, v, 14) * 26, y = hash(v, i, 15) * 26; px(ctx, '#5a5048', x, y, 4, 3); px(ctx, '#221e1a', x, y + 3, 4, 1); }
}
function sand(ctx, v) {
  px(ctx, '#cfb57c', 0, 0, TS, TS);
  for (let i = 0; i < 30; i++) px(ctx, hash(i, v, 16) < 0.5 ? '#bda067' : '#dcc795', hash(i, v, 17) * 31, hash(v, i, 18) * 31, 1, 1);
}

const tileCache = new Map();
function cached(key, fn) {
  let c = tileCache.get(key);
  if (!c) { c = makeCanvas(); fn(c.getContext('2d')); tileCache.set(key, c); }
  return c;
}

function groundImage(t, v) {
  return cached(`g${t}:${v}`, (ctx) => {
    switch (t) {
      case T.DIRT: case T.DOOR: case T.WELL: case T.STAIRS_DOWN: dirt(ctx, v); break;
      case T.SAND: sand(ctx, v); break;
      case T.CAVE_FLOOR: case T.STAIRS_UP: caveFloor(ctx, v); break;
      default: grass(ctx, v);
    }
  });
}

function propImage(t, v) {
  return cached(`p${t}:${v}`, (ctx) => {
    switch (t) {
      case T.FLOWERS:
        for (let i = 0; i < 7; i++) {
          const fx = 3 + hash(i, v, 20) * 24, fy = 4 + hash(v, i, 21) * 22;
          const col = ['#ff6b8a', '#ffe14b', '#ffffff', '#b58cff', '#ff9a3c'][(i + v) % 5];
          px(ctx, '#245a1a', fx + 1, fy + 2, 1, 4);
          px(ctx, col, fx, fy + 1, 3, 1); px(ctx, col, fx + 1, fy, 1, 3); px(ctx, '#ffe9a0', fx + 1, fy + 1, 1, 1);
        } break;
      case T.BUSH:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 26, 12, 4);
        circle(ctx, OUTLINE, 16, 18, 12);
        circle(ctx, '#245e1c', 16, 18, 11);
        circle(ctx, '#2f7425', 13, 15, 7); circle(ctx, '#3f8a30', 11, 13, 4);
        for (const [bx, by] of [[20, 14], [11, 21], [19, 22], [15, 11]]) { px(ctx, '#7a0e1a', bx, by + 1, 3, 2); px(ctx, '#e0283c', bx, by, 2, 2); }
        break;
      case T.ROCK: {
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 27, 14, 4);
        ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(2, 28); ctx.lineTo(5, 9); ctx.lineTo(14, 3); ctx.lineTo(26, 6); ctx.lineTo(31, 20); ctx.lineTo(29, 29); ctx.fill();
        ctx.fillStyle = '#77716a'; ctx.beginPath(); ctx.moveTo(3, 27); ctx.lineTo(6, 10); ctx.lineTo(14, 4); ctx.lineTo(25, 7); ctx.lineTo(30, 20); ctx.lineTo(28, 28); ctx.fill();
        ctx.fillStyle = '#968f87'; ctx.beginPath(); ctx.moveTo(7, 11); ctx.lineTo(14, 5); ctx.lineTo(24, 8); ctx.lineTo(18, 15); ctx.fill();
        ctx.fillStyle = '#56514b'; ctx.beginPath(); ctx.moveTo(4, 27); ctx.lineTo(18, 16); ctx.lineTo(29, 21); ctx.lineTo(28, 28); ctx.fill();
        break;
      }
      case T.WELL:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 28, 14, 4);
        circle(ctx, OUTLINE, 16, 20, 13); circle(ctx, '#8a847a', 16, 20, 12); circle(ctx, '#6a645c', 16, 20, 9);
        circle(ctx, '#173a5c', 16, 20, 7); px(ctx, '#3a6a9a', 12, 18, 4, 1);
        for (let a = 0; a < 8; a++) px(ctx, '#a8a298', 16 + Math.cos(a * 0.8) * 10.5 - 1, 20 + Math.sin(a * 0.8) * 10.5 - 1, 2, 1);
        px(ctx, OUTLINE, 3, 0, 5, 20); px(ctx, '#6a4424', 4, 1, 3, 18);
        px(ctx, OUTLINE, 24, 0, 5, 20); px(ctx, '#6a4424', 25, 1, 3, 18);
        px(ctx, OUTLINE, 3, 0, 26, 4); px(ctx, '#8a5a30', 4, 1, 24, 2);
        px(ctx, '#3a2a18', 15, 3, 1, 10); px(ctx, '#7a5a3a', 13, 12, 5, 4);
        break;
      case T.FIRE:
        ellipse(ctx, 'rgba(0,0,0,.35)', 16, 25, 13, 5);
        for (let a = 0; a < 9; a++) { const x = 16 + Math.cos(a * 0.7) * 10, y = 23 + Math.sin(a * 0.7) * 4; circle(ctx, OUTLINE, x, y, 3); circle(ctx, '#7a746c', x, y, 2.3); }
        px(ctx, '#3a2414', 8, 20, 16, 3); px(ctx, '#5a3a1e', 10, 18, 12, 3);
        break;
      case T.STAIRS_DOWN:
        px(ctx, OUTLINE, 3, 2, 26, 28);
        for (let i = 0; i < 5; i++) { const c = 70 - i * 13; px(ctx, `rgb(${c + 20},${c + 12},${c})`, 4, 3 + i * 5, 24, 4); px(ctx, `rgb(${c - 10},${c - 14},${c - 18})`, 4, 7 + i * 5, 24, 1); }
        break;
      case T.STAIRS_UP:
        px(ctx, OUTLINE, 3, 2, 26, 28);
        for (let i = 0; i < 5; i++) { const c = 40 + i * 14; px(ctx, `rgb(${c + 20},${c + 12},${c})`, 4, 3 + i * 5, 24, 4); px(ctx, `rgb(${c - 10},${c - 14},${c - 18})`, 4, 7 + i * 5, 24, 1); }
        break;
    }
  });
}

function caveWallImage(v, faceBelow) {
  return cached(`cw${v}:${faceBelow}`, (ctx) => {
    px(ctx, '#1c1814', 0, 0, TS, TS);
    for (let i = 0; i < 6; i++) { const x = hash(i, v, 30) * 26, y = hash(v, i, 31) * 20; px(ctx, '#2a241e', x, y, 7, 5); px(ctx, '#14110e', x, y + 5, 7, 1); }
    if (faceBelow) {
      px(ctx, '#4a3e32', 0, 14, TS, 18);
      for (let i = 0; i < 8; i++) { const x = hash(i, v, 32) * 28; px(ctx, '#5c4e40', x, 15 + hash(v, i, 33) * 10, 4, 3); px(ctx, '#2e261e', x + 1, 18 + hash(i, v, 34) * 12, 1, 4); }
      px(ctx, '#6a5a4a', 0, 14, TS, 2); px(ctx, '#231c16', 0, 30, TS, 2);
    }
  });
}

// Grass fringes that spill over the edges of paths
function fringe(ctx, sx, sy, side, x, y, color, light) {
  for (let i = 0; i < TS; i += 2) {
    const h = 2 + Math.floor(hash(x * 7 + i, y * 3 + side, 40) * 5);
    ctx.fillStyle = color;
    if (side === 0) ctx.fillRect(sx + i, sy, 2, h);
    if (side === 1) ctx.fillRect(sx + i, sy + TS - h, 2, h);
    if (side === 2) ctx.fillRect(sx, sy + i, h, 2);
    if (side === 3) ctx.fillRect(sx + TS - h, sy + i, h, 2);
    if (light && h > 4) {
      ctx.fillStyle = light;
      if (side === 0) ctx.fillRect(sx + i, sy + h - 1, 1, 1);
      if (side === 1) ctx.fillRect(sx + i, sy + TS - h, 1, 1);
    }
  }
}

const isGrassy = (t) => t === T.GRASS || t === T.TREE || t === T.FLOWERS || t === T.BUSH || t === T.DEAD_TREE || t === T.ROCK || t === T.FIRE;
const isWater = (t) => t === T.WATER || t === T.BRIDGE;

export function drawGround(ctx, getTile, x, y, sx, sy, time) {
  const t = getTile(x, y);
  const v = Math.floor(hash(x, y) * 6);
  if (t === T.WATER || t === T.BRIDGE) return drawWater(ctx, getTile, x, y, sx, sy, time, t === T.BRIDGE);
  if (t === T.CAVE_WALL || t === T.TORCH) {
    ctx.drawImage(caveWallImage(v % 3, getTile(x, y + 1) !== T.CAVE_WALL && getTile(x, y + 1) !== T.TORCH), sx, sy);
    if (t === T.TORCH) {
      px(ctx, OUTLINE, sx + 13, sy + 14, 6, 12); px(ctx, '#5a3a1e', sx + 14, sy + 15, 4, 10); px(ctx, '#8a8278', sx + 12, sy + 13, 8, 3);
      drawSmallFlame(ctx, sx + 16, sy + 12, time, x * 7 + y);
    }
    return;
  }
  if (t === T.ROOF || t === T.WALL) { ctx.drawImage(groundImage(T.DIRT, v), sx, sy); return; }
  ctx.drawImage(groundImage(t, v), sx, sy);
  if (t === T.DIRT || t === T.SAND || t === T.STAIRS_DOWN || t === T.DOOR || t === T.WELL) {
    const n = [getTile(x, y - 1), getTile(x, y + 1), getTile(x - 1, y), getTile(x + 1, y)];
    n.forEach((nt, side) => { if (isGrassy(nt)) fringe(ctx, sx, sy, side, x, y, GRASS.base, GRASS.light); });
  }
  if (t === T.CAVE_FLOOR || t === T.STAIRS_UP) {
    if (getTile(x, y - 1) === T.CAVE_WALL) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(sx, sy, TS, 6); }
  }
  if (t === T.FLOWERS || t === T.STAIRS_DOWN || t === T.STAIRS_UP) ctx.drawImage(propImage(t, v), sx, sy);
}

function drawWater(ctx, getTile, x, y, sx, sy, time, bridge) {
  px(ctx, '#1f5486', sx, sy, TS, TS);
  for (let i = 0; i < 4; i++) {
    const wx = (hash(x, y, i) * TS + time * 0.008 * (i + 1)) % (TS - 6);
    const wy = Math.floor(hash(y, x, i) * 28);
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time / 500 + i * 2 + x + y);
    px(ctx, '#5c9ad0', sx + wx, sy + wy, 6, 1); px(ctx, '#2c6aa0', sx + wx + 1, sy + wy + 1, 4, 1);
    ctx.globalAlpha = 1;
  }
  // Shoreline: dark edge + animated foam
  const n = [getTile(x, y - 1), getTile(x, y + 1), getTile(x - 1, y), getTile(x + 1, y)];
  const foam = 0.5 + 0.3 * Math.sin(time / 400 + x + y);
  n.forEach((nt, side) => {
    if (isWater(nt)) return;
    ctx.fillStyle = '#163c60';
    if (side === 0) ctx.fillRect(sx, sy, TS, 5); if (side === 1) ctx.fillRect(sx, sy + TS - 3, TS, 3);
    if (side === 2) ctx.fillRect(sx, sy, 4, TS); if (side === 3) ctx.fillRect(sx + TS - 4, sy, 4, TS);
    ctx.globalAlpha = foam; ctx.fillStyle = '#cfe6ff';
    for (let i = 0; i < TS; i += 3) {
      const o = Math.floor(hash(x + i, y + side, 50) * 2);
      if (side === 0) ctx.fillRect(sx + i, sy + 5 + o, 2, 1); if (side === 1) ctx.fillRect(sx + i, sy + TS - 4 - o, 2, 1);
      if (side === 2) ctx.fillRect(sx + 4 + o, sy + i, 1, 2); if (side === 3) ctx.fillRect(sx + TS - 5 - o, sy + i, 1, 2);
    }
    ctx.globalAlpha = 1;
  });
  if (bridge) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(sx, sy + 4, TS, TS - 2);
    for (let i = 0; i < TS; i += 8) {
      px(ctx, OUTLINE, sx + i, sy, 8, TS);
      px(ctx, '#8c6238', sx + i + 1, sy, 6, TS);
      px(ctx, '#a67a4a', sx + i + 1, sy, 2, TS);
      px(ctx, '#5a3a1e', sx + i + 3, sy + 6 + (i % 16), 1, 1);
    }
    if (!isWater(getTile(x, y - 1)) || getTile(x, y - 1) === T.WATER) { px(ctx, OUTLINE, sx, sy, TS, 3); px(ctx, '#5a3a1e', sx, sy, TS, 2); }
    if (getTile(x, y + 1) === T.WATER) { px(ctx, OUTLINE, sx, sy + TS - 3, TS, 3); px(ctx, '#5a3a1e', sx, sy + TS - 3, TS, 2); }
  }
}

// ---------- Tall props (y-sorted) ----------
function treeImage(kind, v) {
  return tallCache(`tree${kind}:${v}`, 64, 80, (ctx) => {
    // Anchored so the tile is at (16, 48) .. (48, 80)
    ellipse(ctx, 'rgba(0,0,0,.32)', 32, 76, 18, 5);
    if (kind === 'pine') {
      px(ctx, OUTLINE, 28, 60, 8, 18); px(ctx, '#5a3a20', 29, 60, 6, 17); px(ctx, '#3e2814', 33, 60, 2, 17);
      const layers = [[64, 22], [52, 18], [40, 14], [28, 10]];
      layers.forEach(([by, hw], i) => {
        ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(32, by - 26); ctx.lineTo(32 + hw + 2, by + 1); ctx.lineTo(32 - hw - 2, by + 1); ctx.fill();
        ctx.fillStyle = i % 2 ? '#1e5a2a' : '#1a5024'; ctx.beginPath(); ctx.moveTo(32, by - 24); ctx.lineTo(32 + hw, by); ctx.lineTo(32 - hw, by); ctx.fill();
        ctx.fillStyle = '#2d7a38'; ctx.beginPath(); ctx.moveTo(32, by - 24); ctx.lineTo(32 - hw, by); ctx.lineTo(32 - hw / 3, by); ctx.fill();
        ctx.fillStyle = '#123e1a'; ctx.beginPath(); ctx.moveTo(32, by - 24); ctx.lineTo(32 + hw, by); ctx.lineTo(32 + hw / 2, by); ctx.fill();
      });
      return;
    }
    if (kind === 'dead') {
      ctx.strokeStyle = OUTLINE; ctx.lineCap = 'round';
      const branches = [[32, 78, 32, 40, 6], [32, 52, 18, 38, 4], [32, 46, 46, 30, 4], [22, 42, 16, 28, 3], [42, 34, 50, 24, 3], [32, 42, 30, 24, 3]];
      for (const pass of [0, 1]) for (const [x1, y1, x2, y2, w] of branches) {
        ctx.strokeStyle = pass ? '#6a4a32' : OUTLINE; ctx.lineWidth = pass ? w : w + 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.strokeStyle = '#8a6a4e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(30, 76); ctx.lineTo(30, 44); ctx.stroke();
      return;
    }
    // Broadleaf tree
    px(ctx, OUTLINE, 27, 52, 10, 26); px(ctx, '#6a4426', 28, 52, 8, 25); px(ctx, '#4a2e18', 33, 52, 3, 25); px(ctx, '#8a5e36', 29, 56, 1, 16);
    px(ctx, OUTLINE, 23, 74, 18, 4); px(ctx, '#5a3a20', 24, 74, 16, 3);
    const blobs = [[32, 22, 17], [19, 34, 13], [45, 34, 13], [32, 40, 15], [24, 18, 10], [41, 20, 10]];
    for (const [x, y, r] of blobs) circle(ctx, OUTLINE, x, y, r + 1.5);
    const palettes = [['#1d5a1e', '#2a7428', '#3d9234', '#62b048'], ['#22571c', '#327026', '#468c30', '#6aa840'], ['#1b4f26', '#286a32', '#3a8640', '#5aa85a']];
    const p = palettes[v % 3];
    for (const [x, y, r] of blobs) circle(ctx, p[0], x, y, r);
    for (const [x, y, r] of blobs) circle(ctx, p[1], x - 2, y - 2, r * 0.8);
    for (const [x, y, r] of blobs) circle(ctx, p[2], x - 4, y - 4, r * 0.45);
    for (let i = 0; i < 18; i++) px(ctx, p[3], 14 + hash(i, v, 60) * 34, 8 + hash(v, i, 61) * 34, 2, 2);
    for (let i = 0; i < 14; i++) px(ctx, '#123e12', 18 + hash(i, v, 62) * 30, 22 + hash(v, i, 63) * 28, 2, 2);
    if (v === 4) for (let i = 0; i < 6; i++) { const ax = 18 + hash(i, v, 64) * 28, ay = 18 + hash(v, i, 65) * 26; circle(ctx, '#7a0e10', ax + 0.5, ay + 0.5, 2); circle(ctx, '#e0342a', ax, ay, 1.6); }
  });
}
const tall = new Map();
function tallCache(key, w, h, fn) {
  let c = tall.get(key);
  if (!c) { c = makeCanvas(w, h); fn(c.getContext('2d')); tall.set(key, c); }
  return c;
}

export function drawTallProp(ctx, t, x, y, sx, sy, time) {
  const v = Math.floor(hash(x, y, 7) * 6);
  if (t === T.TREE || t === T.DEAD_TREE) {
    const img = t === T.TREE ? treeImage(hash(x, y, 8) < 0.3 ? 'pine' : 'leaf', v) : treeImage('dead', 0);
    // Wind: a slow sway plus gusts that roll across the map
    const gust = Math.max(0, Math.sin(time / 2600 - x * 0.18)) ** 4;
    const k = Math.sin(time / 900 + x * 0.7 + y * 0.3) * (0.012 + gust * 0.03) + gust * 0.02;
    ctx.save(); ctx.translate(sx + 16, sy + 32); ctx.transform(1, 0, -k, 1, 0, 0);
    ctx.drawImage(img, -32, -80); ctx.restore();
  } else if (t === T.LANTERN) {
    ctx.drawImage(lanternImage(), sx, sy - 32);
    const on = lampsOn;
    px(ctx, on ? '#ffd27a' : '#c8b890', sx + 13, sy - 24, 6, 7);
    if (on) px(ctx, '#fff6d0', sx + 15, sy - 22, 2, 3);
  } else if (t === T.BARREL || t === T.CRATE) {
    ctx.drawImage(t === T.BARREL ? barrelImage() : crateImage(), sx, sy);
  } else if (t === T.BUSH || t === T.ROCK || t === T.WELL || t === T.FIRE) {
    ctx.drawImage(propImage(t, v), sx, sy);
    if (t === T.FIRE) drawFlame(ctx, sx, sy, time, x);
  }
}

export let lampsOn = false;
export function setLampsOn(v) { lampsOn = v; }

function lanternImage() {
  return tallCache('lantern', 32, 64, (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.3)', 16, 60, 7, 3);
    px(ctx, OUTLINE, 13, 14, 6, 48); px(ctx, '#3a3a42', 14, 15, 4, 46); px(ctx, '#5a5a66', 14, 15, 1, 46);
    px(ctx, OUTLINE, 10, 56, 12, 6); px(ctx, '#3a3a42', 11, 57, 10, 4);
    px(ctx, OUTLINE, 10, 4, 12, 13); px(ctx, '#2a2a30', 11, 5, 10, 11);
    px(ctx, OUTLINE, 9, 2, 14, 3); px(ctx, '#4a4a54', 10, 2, 12, 2); px(ctx, OUTLINE, 15, 0, 2, 3);
  });
}
function barrelImage() {
  return cached('barrel', (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.3)', 16, 29, 11, 3);
    px(ctx, OUTLINE, 6, 6, 20, 24); px(ctx, '#7a4e2a', 7, 7, 18, 22); px(ctx, '#956238', 8, 7, 5, 22); px(ctx, '#5a361a', 21, 7, 4, 22);
    for (const y of [10, 24]) { px(ctx, '#3a3a42', 7, y, 18, 2); px(ctx, '#6a6a74', 8, y, 6, 1); }
    ellipse(ctx, OUTLINE, 16, 7, 10, 3.5); ellipse(ctx, '#8a5a30', 16, 7, 9, 2.6); ellipse(ctx, '#6a4424', 16, 7, 5, 1.4);
  });
}
function crateImage() {
  return cached('crate', (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.3)', 16, 29, 13, 3);
    px(ctx, OUTLINE, 4, 6, 24, 24); px(ctx, '#a07440', 5, 7, 22, 22);
    px(ctx, '#7a5428', 5, 7, 22, 3); px(ctx, '#7a5428', 5, 26, 22, 3); px(ctx, '#7a5428', 5, 7, 3, 22); px(ctx, '#7a5428', 24, 7, 3, 22);
    ctx.strokeStyle = '#7a5428'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(7, 9); ctx.lineTo(25, 27); ctx.stroke();
    px(ctx, '#c09060', 6, 8, 20, 1);
  });
}

function drawSmallFlame(ctx, x, y, time, seed) {
  const f = Math.sin(time / 70 + seed) * 1.5;
  ctx.fillStyle = '#e04000'; ctx.beginPath(); ctx.ellipse(x, y, 4, 7 + f, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffa000'; ctx.beginPath(); ctx.ellipse(x, y + 1, 2.6, 5 + f / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.ellipse(x, y + 3, 1.3, 2.5, 0, 0, Math.PI * 2); ctx.fill();
}

function drawFlame(ctx, sx, sy, time, seed) {
  const f = Math.sin(time / 80 + seed) * 2, g = Math.cos(time / 110 + seed) * 2;
  ctx.fillStyle = '#d83a00'; ctx.beginPath(); ctx.moveTo(sx + 7, sy + 22); ctx.quadraticCurveTo(sx + 8 + g, sy + 6 - f, sx + 16, sy + 1 - f); ctx.quadraticCurveTo(sx + 24 - g, sy + 8, sx + 25, sy + 22); ctx.fill();
  ctx.fillStyle = '#ff9a00'; ctx.beginPath(); ctx.moveTo(sx + 10, sy + 22); ctx.quadraticCurveTo(sx + 11 - g, sy + 11, sx + 16, sy + 7 + f); ctx.quadraticCurveTo(sx + 21, sy + 12, sx + 22, sy + 22); ctx.fill();
  ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.moveTo(sx + 13, sy + 22); ctx.quadraticCurveTo(sx + 14, sy + 15, sx + 16, sy + 13 - g / 2); ctx.quadraticCurveTo(sx + 18, sy + 16, sx + 19, sy + 22); ctx.fill();
  const sp = (time / 6 + seed * 40) % 30;
  px(ctx, '#ffd060', sx + 14 + Math.sin(time / 200) * 4, sy + 4 - sp, 1, 1);
}

// ---------- Buildings ----------
export function buildingImage(b) {
  const key = `b${b.style}:${b.w}x${b.h}`;
  const W = b.w * TS, H = b.h * TS;
  return tallCache(key, W + 16, H + 24, (ctx) => {
    ctx.translate(8, 16);
    const wallH = Math.round(TS * 1.45), wallY = H - wallH;
    const roofTop = 0;
    ellipse(ctx, 'rgba(0,0,0,.3)', W / 2, H + 2, W / 2 + 6, 6);
    // Walls
    px(ctx, OUTLINE, -1, wallY - 1, W + 2, wallH + 2);
    if (b.style === 'cabin') {
      for (let y = wallY; y < wallY + wallH; y += 6) {
        px(ctx, '#7a4e2a', 0, y, W, 6); px(ctx, '#956238', 0, y + 1, W, 2); px(ctx, '#4e2e16', 0, y + 5, W, 1);
        for (const ex of [0, W - 5]) { circle(ctx, '#4e2e16', ex + 2.5, y + 3, 3); circle(ctx, '#b08458', ex + 2.5, y + 3, 2); circle(ctx, '#7a4e2a', ex + 2.5, y + 3, 0.8); }
      }
    } else {
      px(ctx, '#8d877d', 0, wallY, W, wallH);
      for (let y = wallY, row = 0; y < wallY + wallH; y += 6, row++) {
        px(ctx, '#5e594f', 0, y + 5, W, 1);
        for (let x = row % 2 ? 0 : 6; x < W; x += 12) { px(ctx, '#5e594f', x, y, 1, 5); px(ctx, '#a8a296', x + 1, y, 10, 1); }
      }
    }
    // Door
    const dx = Math.floor(b.w / 2) * TS + 6;
    px(ctx, OUTLINE, dx - 1, wallY + 7, 22, wallH - 7);
    px(ctx, '#3e2410', dx, wallY + 8, 20, wallH - 8);
    for (let i = 0; i < 4; i++) px(ctx, i % 2 ? '#6a4020' : '#5a361a', dx + 1 + i * 5, wallY + 9, 4, wallH - 9);
    px(ctx, '#e0c060', dx + 15, wallY + 22, 2, 2);
    // Windows with warm light
    for (const wx of [10, W - 26]) {
      if (Math.abs(wx - dx) < 26) continue;
      px(ctx, OUTLINE, wx - 1, wallY + 9, 18, 14);
      px(ctx, '#f0c050', wx, wallY + 10, 16, 12);
      px(ctx, '#ffe9a0', wx + 1, wallY + 11, 6, 4);
      px(ctx, '#5a3a1e', wx + 7, wallY + 10, 2, 12); px(ctx, '#5a3a1e', wx, wallY + 15, 16, 2);
      px(ctx, '#5a3a1e', wx - 2, wallY + 22, 20, 2);
    }
    // Hipped roof seen from above at an angle
    const rx = -6, rw = W + 12, rh = wallY + 6 - roofTop;
    const ridge = Math.floor(rh * 0.45), inset = Math.min(22, rw / 4);
    const [back, backHi, front, frontDk, edge] = b.style === 'cabin'
      ? ['#6a3a1e', '#7e4a28', '#8a4c26', '#6a3418', '#3e1e0c']
      : ['#3e4652', '#4c5664', '#4a5462', '#363e4a', '#22262e'];
    const poly = (color, pts) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill(); };
    poly(OUTLINE, [[rx + inset - 1, roofTop - 1], [rx + rw - inset + 1, roofTop - 1], [rx + rw + 1, ridge], [rx + rw + 1, rh + 2], [rx - 1, rh + 2], [rx - 1, ridge]]);
    poly(back, [[rx + inset, roofTop], [rx + rw - inset, roofTop], [rx + rw, ridge], [rx, ridge]]);
    ctx.save(); ctx.beginPath(); ctx.moveTo(rx + inset, roofTop); ctx.lineTo(rx + rw - inset, roofTop); ctx.lineTo(rx + rw, ridge); ctx.lineTo(rx, ridge); ctx.clip();
    for (let y = roofTop + 3; y < ridge; y += 5) px(ctx, backHi, rx, y, rw, 1);
    ctx.restore();
    px(ctx, front, rx, ridge, rw, rh - ridge);
    for (let y = ridge, row = 0; y < rh; y += 6, row++) {
      px(ctx, frontDk, rx, y + 5, rw, 1);
      for (let x = rx + (row % 2 ? 0 : 5); x < rx + rw; x += 10) px(ctx, frontDk, x, y, 1, 5);
    }
    // Hip ends (darker side faces)
    poly('rgba(0,0,0,.28)', [[rx, ridge], [rx + inset, roofTop], [rx + inset, ridge]]);
    poly('rgba(0,0,0,.4)', [[rx + rw, ridge], [rx + rw - inset, roofTop], [rx + rw - inset, ridge]]);
    px(ctx, edge, rx + inset, ridge - 1, rw - inset * 2, 2);
    px(ctx, edge, rx, rh - 2, rw, 3);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(rx, ridge, rw / 3, rh - ridge);
    // Chimney
    const cx = W - 22;
    px(ctx, OUTLINE, cx - 1, -9, 12, 20);
    px(ctx, b.style === 'cabin' ? '#7a6a5a' : '#6a6460', cx, -8, 10, 18);
    px(ctx, '#2a2420', cx, -8, 10, 3);
    for (let y = -4; y < 10; y += 4) px(ctx, '#4a443e', cx, y, 10, 1);
  });
}

// Window centres (world pixels relative to the building's top-left tile)
export function buildingWindows(b) {
  const W = b.w * TS, H = b.h * TS, wallY = H - Math.round(TS * 1.45);
  const dx = Math.floor(b.w / 2) * TS + 6;
  return [10, W - 26].filter((wx) => Math.abs(wx - dx) >= 26).map((wx) => ({ x: wx + 8, y: wallY + 16 }));
}

export function drawSmoke(ctx, b, sx, sy, time) {
  const cx = sx + 8 + b.w * TS - 17, cy = sy + 16 - 10;
  for (let i = 0; i < 4; i++) {
    const t = ((time / 1400 + i / 4) % 1);
    ctx.globalAlpha = 0.35 * (1 - t);
    circle(ctx, '#c8c8c8', cx + Math.sin(time / 600 + i) * 3 + t * 8, cy - t * 34, 3 + t * 6);
  }
  ctx.globalAlpha = 1;
}

// ---------- Characters ----------
export const LOOKS = [
  { tunic: '#2f5fb0', hair: '#3a2410', skin: '#f0c8a0', pants: '#3a3226' },
  { tunic: '#b03030', hair: '#e0c050', skin: '#f0c8a0', pants: '#2e2a3a' },
  { tunic: '#2e8a3e', hair: '#1a1a1a', skin: '#c89068', pants: '#4a3a26' },
  { tunic: '#7a3aa0', hair: '#c8c8c8', skin: '#f0c8a0', pants: '#2a2a2a' },
  { tunic: '#a0702a', hair: '#8a2a10', skin: '#e8b890', pants: '#3a2a1a' },
  { tunic: '#3a3a3a', hair: '#5a3a1a', skin: '#8a5a3a', pants: '#5a1a1a' },
  { tunic: '#2aa0a0', hair: '#f0f0f0', skin: '#f0c8a0', pants: '#2a3a4a' },
  { tunic: '#d0a020', hair: '#2a1a0a', skin: '#c89068', pants: '#3a2a3a' },
];
const ARMOR = { leather: ['#7a4e2a', '#5a361a'], chain: ['#a0a6ae', '#6e747c'], plate: ['#d0d4dc', '#8e949e'] };
const WEAPON_COLOR = { stick: '#8a6238', dagger: '#c8c8d0', ironsword: '#dcdce4', steelaxe: '#a8b0c0', runeblade: '#7af0ff' };

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

// Draw a sprite into a scratch canvas and stamp a dark 1px outline around it
const scratch = makeCanvas(96, 96), sil = makeCanvas(96, 96);
const sctx = scratch.getContext('2d'), silctx = sil.getContext('2d');
function outlined(ctx, x, y, fn, flash = 0) {
  sctx.clearRect(0, 0, 96, 96);
  fn(sctx, 32, 32);
  if (flash > 0) {
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = `rgba(255,255,255,${flash})`; sctx.fillRect(0, 0, 96, 96);
    sctx.globalCompositeOperation = 'source-over';
  }
  silctx.globalCompositeOperation = 'source-over';
  silctx.clearRect(0, 0, 96, 96); silctx.drawImage(scratch, 0, 0);
  silctx.globalCompositeOperation = 'source-in'; silctx.fillStyle = OUTLINE; silctx.fillRect(0, 0, 96, 96);
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(sil, Math.round(x) - 32 + ox, Math.round(y) - 32 + oy);
  ctx.drawImage(scratch, Math.round(x) - 32, Math.round(y) - 32);
}

export function shadow(ctx, x, y, w = 11) { ellipse(ctx, 'rgba(0,0,0,.3)', x + 16, y + 29, w, 3.5); }

function humanoidRaw(ctx, x, y, look, dir, step, opts) {
  const L = LOOKS[look % LOOKS.length];
  const bob = step ? 1 : 0;
  const [body, bodyDk] = ARMOR[opts.armor] || [L.tunic, shade(L.tunic, 0.7)];
  const side = dir === 'left' || dir === 'right';
  // Legs & boots
  const la = step === 1 ? 2 : 0, lb = step === 2 ? 2 : 0;
  if (side) {
    px(ctx, L.pants, x + 13 - la, y + 22, 3, 6); px(ctx, L.pants, x + 16 + lb, y + 22, 3, 6);
    px(ctx, '#2a1a0e', x + 12 - la, y + 27, 5, 3); px(ctx, '#2a1a0e', x + 16 + lb, y + 27, 5, 3);
  } else {
    px(ctx, L.pants, x + 11, y + 22 - la, 4, 6); px(ctx, L.pants, x + 17, y + 22 - lb, 4, 6);
    px(ctx, '#2a1a0e', x + 11, y + 27 - la, 4, 3); px(ctx, '#2a1a0e', x + 17, y + 27 - lb, 4, 3);
  }
  // Weapon behind the body when facing up
  if (opts.weapon && dir === 'up') weapon(ctx, x + 24, y + 6 - bob, opts.weapon);
  // Torso
  const tx = side ? x + 11 : x + 9, tw = side ? 10 : 14;
  px(ctx, body, tx, y + 13 - bob, tw, 10);
  px(ctx, bodyDk, tx + tw - 3, y + 13 - bob, 3, 10);
  px(ctx, shade(body, 1.2), tx + 1, y + 13 - bob, 2, 8);
  px(ctx, '#4a2e18', tx, y + 20 - bob, tw, 2);
  px(ctx, '#d8b040', tx + Math.floor(tw / 2) - 1, y + 20 - bob, 2, 2);
  if (opts.armor === 'chain') for (let i = 0; i < 6; i++) px(ctx, '#7e848c', tx + 2 + (i % 3) * 3, y + 15 + Math.floor(i / 3) * 3 - bob, 1, 1);
  if (opts.armor === 'plate') { px(ctx, '#eef0f4', tx + 3, y + 14 - bob, 2, 5); px(ctx, '#8e949e', tx + 1, y + 13 - bob, tw - 2, 1); }
  // Arms
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (side) {
    px(ctx, bodyDk, x + 14, y + 14 - bob + swing, 4, 7); px(ctx, L.skin, x + 14, y + 21 - bob + swing, 4, 2);
  } else {
    px(ctx, body, x + 6, y + 14 - bob + swing, 3, 7); px(ctx, bodyDk, x + 23, y + 14 - bob - swing, 3, 7);
    px(ctx, L.skin, x + 6, y + 21 - bob + swing, 3, 2); px(ctx, L.skin, x + 23, y + 21 - bob - swing, 3, 2);
  }
  // Head
  const hx = x + 10, hy = y + 2 - bob;
  px(ctx, L.skin, hx, hy + 2, 12, 10);
  px(ctx, shade(L.skin, 0.82), hx + 9, hy + 3, 3, 9);
  px(ctx, L.hair, hx - 1, hy, 14, 4);
  px(ctx, shade(L.hair, 1.4), hx + 2, hy, 5, 1);
  if (dir === 'up') px(ctx, L.hair, hx - 1, hy, 14, 11);
  else if (dir === 'down') {
    px(ctx, L.hair, hx - 1, hy + 3, 2, 6); px(ctx, L.hair, hx + 11, hy + 3, 2, 6); px(ctx, L.hair, hx + 2, hy + 3, 4, 1);
    px(ctx, '#fff', hx + 2, hy + 6, 3, 2); px(ctx, '#fff', hx + 7, hy + 6, 3, 2);
    px(ctx, '#1a1a1a', hx + 3, hy + 6, 2, 2); px(ctx, '#1a1a1a', hx + 7, hy + 6, 2, 2);
    px(ctx, shade(L.skin, 0.7), hx + 5, hy + 10, 2, 1);
  } else {
    const back = dir === 'left' ? hx + 7 : hx - 1, eye = dir === 'left' ? hx + 1 : hx + 8;
    px(ctx, L.hair, back, hy + 2, 6, 8);
    px(ctx, '#fff', eye, hy + 6, 3, 2); px(ctx, '#1a1a1a', dir === 'left' ? eye : eye + 1, hy + 6, 2, 2);
  }
  // Weapon in hand
  if (opts.weapon && dir !== 'up') {
    if (dir === 'left') weapon(ctx, x + 12, y + 9 - bob + swing, opts.weapon);
    else if (dir === 'right') weapon(ctx, x + 17, y + 9 - bob + swing, opts.weapon);
    else weapon(ctx, x + 24, y + 10 - bob - swing, opts.weapon);
  }
}

function weapon(ctx, x, y, kind) {
  const c = WEAPON_COLOR[kind] || '#ccc';
  if (kind === 'steelaxe') { px(ctx, '#5a3a1e', x, y, 2, 14); px(ctx, c, x - 3, y, 5, 5); px(ctx, '#eef', x - 3, y, 1, 5); return; }
  const len = { stick: 12, dagger: 7, ironsword: 12, runeblade: 13 }[kind] || 10;
  px(ctx, c, x, y + 12 - len, 2, len); px(ctx, '#ffffff', x, y + 12 - len, 1, len - 1);
  if (kind !== 'stick') { px(ctx, '#c8a030', x - 2, y + 12, 6, 2); px(ctx, '#4a2e18', x, y + 14, 2, 3); }
  if (kind === 'runeblade') { ctx.globalAlpha = 0.35; px(ctx, '#7af0ff', x - 1, y + 11 - len, 4, len + 2); ctx.globalAlpha = 1; }
}

export function drawHumanoid(ctx, x, y, look, dir, step, opts = {}) {
  outlined(ctx, x, y, (c, ox, oy) => humanoidRaw(c, ox, oy, look, dir, step, opts), opts.flash || 0);
}

function monsterRaw(ctx, kind, x, y, dir, time, id) {
  const ph = time / 150 + (id ? id.length * 7 + id.charCodeAt(id.length - 1) : 0);
  switch (kind) {
    case 'slime': {
      const s = Math.sin(ph) * 2;
      ctx.fillStyle = '#3aa83a';
      ctx.beginPath(); ctx.ellipse(x + 16, y + 28, 12 + s / 2, 16 - s / 2, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#5cd04a';
      ctx.beginPath(); ctx.ellipse(x + 15, y + 27, 9 + s / 2, 13 - s / 2, 0, Math.PI, 0); ctx.fill();
      ellipse(ctx, '#b0ff98', x + 11, y + 18 - s / 2, 3, 2);
      px(ctx, '#123', x + 11, y + 21, 3, 4); px(ctx, '#123', x + 18, y + 21, 3, 4);
      px(ctx, '#fff', x + 11, y + 21, 1, 1); px(ctx, '#fff', x + 18, y + 21, 1, 1);
      break;
    }
    case 'wolf': {
      const leg = Math.sin(ph * 2) > 0 ? 1 : 0;
      ctx.save(); if (dir === 'left') { ctx.translate(x * 2 + 32, 0); ctx.scale(-1, 1); }
      px(ctx, '#5a5a62', x + 2, y + 13, 6, 3); px(ctx, '#7a7a84', x + 1, y + 12, 3, 2);
      px(ctx, '#4a4a52', x + 7 + leg, y + 21, 3, 8); px(ctx, '#4a4a52', x + 20 - leg, y + 21, 3, 8);
      px(ctx, '#6a6a74', x + 6, y + 13, 18, 10); px(ctx, '#84848e', x + 7, y + 13, 16, 3); px(ctx, '#a8a8b0', x + 9, y + 20, 12, 3);
      px(ctx, '#5c5c66', x + 10 - leg, y + 21, 3, 8); px(ctx, '#5c5c66', x + 17 + leg, y + 21, 3, 8);
      px(ctx, '#7a7a84', x + 20, y + 8, 9, 9); px(ctx, '#9a9aa4', x + 27, y + 12, 5, 4); px(ctx, '#1a1a1a', x + 31, y + 12, 1, 2);
      px(ctx, '#5a5a62', x + 21, y + 5, 3, 4); px(ctx, '#5a5a62', x + 25, y + 5, 3, 4);
      px(ctx, '#ffd000', x + 25, y + 10, 2, 2); px(ctx, '#fff', x + 28, y + 16, 1, 1);
      ctx.restore();
      break;
    }
    case 'bat': {
      const w = Math.sin(ph * 3) * 6;
      const hy = y + 10 + Math.sin(ph) * 3;
      ctx.fillStyle = '#3a2a4a';
      ctx.beginPath(); ctx.moveTo(x + 16, hy + 4); ctx.lineTo(x + 1, hy - w); ctx.lineTo(x + 4, hy + 6); ctx.lineTo(x + 8, hy + 4); ctx.lineTo(x + 10, hy + 9); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 16, hy + 4); ctx.lineTo(x + 31, hy - w); ctx.lineTo(x + 28, hy + 6); ctx.lineTo(x + 24, hy + 4); ctx.lineTo(x + 22, hy + 9); ctx.fill();
      px(ctx, '#4e3c60', x + 12, hy, 8, 10); px(ctx, '#4e3c60', x + 12, hy - 3, 2, 3); px(ctx, '#4e3c60', x + 18, hy - 3, 2, 3);
      px(ctx, '#ff3030', x + 13, hy + 3, 2, 2); px(ctx, '#ff3030', x + 17, hy + 3, 2, 2); px(ctx, '#fff', x + 14, hy + 8, 1, 2); px(ctx, '#fff', x + 17, hy + 8, 1, 2);
      break;
    }
    case 'skeleton': case 'boneking': {
      const big = kind === 'boneking';
      if (big) { ctx.save(); ctx.translate(x + 16, y + 30); ctx.scale(1.5, 1.5); ctx.translate(-x - 16, -y - 30); }
      const step = Math.sin(ph) > 0 ? 1 : 0, bone = '#e8e4d8', dk = '#b0ac9e';
      px(ctx, bone, x + 11, y + 22 - step, 3, 8); px(ctx, bone, x + 18, y + 22 - (1 - step), 3, 8);
      px(ctx, dk, x + 10, y + 21, 12, 2);
      if (big) { px(ctx, '#5a1a7a', x + 8, y + 12, 16, 12); px(ctx, '#7a2aa0', x + 9, y + 12, 5, 12); px(ctx, '#e0b030', x + 8, y + 19, 16, 2); }
      else { for (let i = 0; i < 4; i++) px(ctx, bone, x + 10, y + 13 + i * 2, 12, 1); px(ctx, bone, x + 15, y + 13, 2, 9); }
      px(ctx, bone, x + 6, y + 13, 3, 9); px(ctx, bone, x + 23, y + 13, 3, 9);
      px(ctx, '#f4f0e6', x + 10, y + 2, 12, 10); px(ctx, dk, x + 19, y + 3, 3, 9);
      px(ctx, '#1a1010', x + 12, y + 5, 3, 3); px(ctx, '#1a1010', x + 17, y + 5, 3, 3);
      px(ctx, '#1a1010', x + 13, y + 10, 6, 1); px(ctx, '#f4f0e6', x + 14, y + 10, 1, 1); px(ctx, '#f4f0e6', x + 16, y + 10, 1, 1);
      if (big) {
        px(ctx, '#e0b030', x + 9, y - 1, 14, 3);
        px(ctx, '#e0b030', x + 9, y - 4, 2, 3); px(ctx, '#e0b030', x + 15, y - 5, 2, 4); px(ctx, '#e0b030', x + 21, y - 4, 2, 3);
        px(ctx, '#ff2050', x + 15, y, 2, 1);
        px(ctx, '#ff3030', x + 13, y + 6, 1, 1); px(ctx, '#ff3030', x + 18, y + 6, 1, 1);
      }
      px(ctx, '#9aa0a8', x + 25, y + 3, 2, 18); px(ctx, '#fff', x + 25, y + 3, 1, 17); px(ctx, '#8a6a30', x + 23, y + 20, 6, 2);
      if (big) ctx.restore();
      break;
    }
  }
}

export function drawMonster(ctx, kind, x, y, dir, time, id, flash = 0) {
  outlined(ctx, x, y, (c, ox, oy) => monsterRaw(c, kind, ox, oy, dir, time, id), flash);
}

// ---------- Critters ----------
export function drawButterfly(ctx, x, y, time, color, seed) {
  const f = Math.abs(Math.sin(time / 70 + seed));
  px(ctx, 'rgba(0,0,0,.18)', x - 1, y + 10, 3, 1);
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x - 1 - 3 * f), Math.round(y - 2), Math.max(1, Math.round(3 * f)), 3);
  ctx.fillRect(Math.round(x + 1), Math.round(y - 2), Math.max(1, Math.round(3 * f)), 3);
  px(ctx, '#2a1a0e', x, y - 2, 1, 4);
}
export function drawBird(ctx, x, y, time, seed, shadowY) {
  const f = Math.sin(time / 90 + seed);
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(Math.round(x - 3), Math.round(shadowY), 7, 2);
  ctx.strokeStyle = '#1e1e24'; ctx.lineWidth = 1.5; ctx.beginPath();
  ctx.moveTo(x - 5, y - 2 * f); ctx.lineTo(x, y + 1); ctx.lineTo(x + 5, y - 2 * f); ctx.stroke();
}

export function drawItemIcon(ctx, kind, x, y) {
  outlined(ctx, x, y, (c, ox, oy) => itemRaw(c, kind, ox, oy));
}

function itemRaw(ctx, kind, x, y) {
  switch (kind) {
    case 'gold':
      for (const [dx, dy] of [[7, 17], [15, 19], [11, 12]]) {
        ellipse(ctx, '#a07a10', x + dx + 5, y + dy + 3, 5, 2.5); ellipse(ctx, '#ffd700', x + dx + 5, y + dy + 1.5, 5, 2.5); px(ctx, '#fff3a0', x + dx + 3, y + dy, 3, 1);
      } break;
    case 'potion': case 'bigpotion': {
      const big = kind === 'bigpotion', col = big ? '#c02040' : '#e04848';
      px(ctx, '#8a6238', x + 13, y + 3, 6, 3); px(ctx, '#d8d8e0', x + 14, y + 6, 4, 4);
      circle(ctx, '#d8d8e0', x + 16, y + 18, big ? 10 : 8);
      circle(ctx, col, x + 16, y + 19, big ? 8.5 : 6.5);
      px(ctx, '#fff', x + (big ? 10 : 12), y + 14, 2, 3);
      break;
    }
    case 'stick': case 'dagger': case 'ironsword': case 'runeblade': {
      const c = WEAPON_COLOR[kind];
      const len = { stick: 18, dagger: 11, ironsword: 19, runeblade: 21 }[kind];
      ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(Math.PI / 4);
      px(ctx, c, -2, -len / 2 - 4, 4, len); px(ctx, '#fff', -2, -len / 2 - 4, 1, len);
      if (kind !== 'stick') { px(ctx, '#e0b030', -6, len / 2 - 4, 12, 3); px(ctx, '#5a3a1e', -2, len / 2 - 1, 4, 6); }
      ctx.restore(); break;
    }
    case 'steelaxe':
      ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(Math.PI / 4);
      px(ctx, '#5a3a1e', -1, -12, 3, 26); px(ctx, '#a8b0c0', 2, -12, 8, 10); px(ctx, '#eef', 9, -12, 1, 10); ctx.restore(); break;
    case 'leather': case 'chain': case 'plate': case 'cloth': {
      const [c, d] = ARMOR[kind] || ['#a0906a', '#7a6a4a'];
      px(ctx, c, x + 8, y + 8, 16, 18); px(ctx, c, x + 4, y + 8, 4, 10); px(ctx, c, x + 24, y + 8, 4, 10);
      px(ctx, d, x + 20, y + 8, 4, 18); px(ctx, '#0004', x + 13, y + 8, 6, 4);
      if (kind === 'chain') for (let i = 0; i < 6; i++) px(ctx, '#6a7078', x + 9 + (i % 3) * 5, y + 13 + Math.floor(i / 3) * 6, 3, 2);
      break;
    }
  }
}

export function drawNpc(ctx, x, y, look, time, dir = 'down', step = 0, marker = true) {
  shadow(ctx, x, y);
  drawHumanoid(ctx, x, y, look, dir, step, {});
  if (!marker) return;
  const b = Math.sin(time / 300) * 2;
  px(ctx, OUTLINE, x + 21, y - 13 + b, 12, 10);
  px(ctx, '#fff', x + 22, y - 12 + b, 10, 8); px(ctx, '#fff', x + 23, y - 4 + b, 2, 2);
  px(ctx, '#e0a020', x + 26, y - 11 + b, 2, 4); px(ctx, '#e0a020', x + 26, y - 6 + b, 2, 1);
}
