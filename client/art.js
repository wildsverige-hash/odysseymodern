// All artwork is drawn in code – no external image files.
export const TS = 32;
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
  LANTERN: 20, BARREL: 21, CRATE: 22, TORCH: 23,
  SNOW: 24, SNOW_TREE: 25, ICE: 26, SWAMP: 27, MURK: 28, REEDS: 29, SWAMP_TREE: 30,
  RUIN_FLOOR: 31, RUIN_WALL: 32, PALM: 33, CHEST: 34, SIGN: 35,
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

function snow(ctx, v) {
  px(ctx, '#dfe8f0', 0, 0, TS, TS);
  for (let i = 0; i < 24; i++) { ctx.globalAlpha = 0.7; px(ctx, hash(i, v, 70) < 0.5 ? '#c8d4e2' : '#f4f8fc', hash(i, v, 71) * 29, hash(v, i, 72) * 30, 4, 2); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 6; i++) px(ctx, '#ffffff', hash(i, v, 73) * 31, hash(v, i, 74) * 31, 1, 1);
  for (let i = 0; i < 2; i++) { const x = hash(i, v, 75) * 24, y = hash(v, i, 76) * 26; px(ctx, '#b4c2d4', x, y + 2, 7, 1); px(ctx, '#ffffff', x + 1, y, 5, 2); }
}
function ice(ctx, v) {
  px(ctx, '#9cc8e4', 0, 0, TS, TS);
  for (let i = 0; i < 10; i++) { ctx.globalAlpha = 0.5; px(ctx, hash(i, v, 77) < 0.5 ? '#88b8d8' : '#b8dcf0', hash(i, v, 78) * 26, hash(v, i, 79) * 28, 6, 3); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 1; ctx.beginPath();
  const a = hash(v, 1, 80) * 32; ctx.moveTo(a, 0); ctx.lineTo(a + 6, 12); ctx.lineTo(a - 3, 22); ctx.lineTo(a + 4, 32); ctx.stroke();
  px(ctx, '#ffffff', 5 + v * 3, 6, 4, 1); px(ctx, '#ffffff', 6 + v * 3, 7, 2, 1);
}
function swamp(ctx, v) {
  px(ctx, '#3e4a26', 0, 0, TS, TS);
  for (let i = 0; i < 28; i++) { ctx.globalAlpha = 0.6; px(ctx, hash(i, v, 81) < 0.5 ? '#333e1e' : '#4c5a2e', hash(i, v, 82) * 30, hash(v, i, 83) * 30, 3, 3); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2; i++) { const x = 3 + hash(i, v, 84) * 22, y = 3 + hash(v, i, 85) * 22; ellipse(ctx, '#2a3218', x + 3, y + 2, 4, 2); ellipse(ctx, '#45542c', x + 2, y + 1, 2, 1); }
  for (let i = 0; i < 12; i++) { const x = hash(i, v, 86) * 31, y = hash(v, i, 87) * 29; px(ctx, '#29331a', x, y + 1, 1, 3); px(ctx, '#5f6e36', x, y, 1, 2); }
}
function ruinFloor(ctx, v) {
  px(ctx, '#5e5a52', 0, 0, TS, TS);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
    const off = r % 2 ? 8 : 0, x = (c * 16 + off) % 32, y = r * 8;
    const sh = hash(r, c + v, 88);
    px(ctx, sh < 0.3 ? '#6e6a60' : sh < 0.7 ? '#66625a' : '#57534b', x + 1, y + 1, 14, 6);
    px(ctx, '#7c786e', x + 1, y + 1, 14, 1);
  }
  for (let i = 0; i < 5; i++) { const x = hash(i, v, 89) * 28, y = hash(v, i, 90) * 28; px(ctx, '#4f6a32', x, y, 3, 2); px(ctx, '#6a8a40', x + 1, y, 1, 1); }
  if (v % 3 === 0) { ctx.strokeStyle = '#3e3a34'; ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(12, 14); ctx.lineTo(9, 24); ctx.stroke(); }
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
      case T.SNOW: case T.SNOW_TREE: snow(ctx, v); break;
      case T.ICE: ice(ctx, v); break;
      case T.SWAMP: case T.REEDS: case T.SWAMP_TREE: swamp(ctx, v); break;
      case T.RUIN_FLOOR: ruinFloor(ctx, v); break;
      case T.PALM: sand(ctx, v); break;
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
      case T.REEDS:
        for (let i = 0; i < 9; i++) {
          const rx = 3 + hash(i, v, 91) * 25, ry = 10 + hash(v, i, 92) * 14, h = 8 + hash(i, i, v) * 10;
          px(ctx, '#2a3418', rx + 1, ry - h + 1, 1, h);
          px(ctx, i % 2 ? '#7a8a3e' : '#5e7030', rx, ry - h, 1, h);
          if (i % 3 === 0) { px(ctx, '#4a2e18', rx - 1, ry - h - 3, 3, 5); px(ctx, '#6a4426', rx - 1, ry - h - 3, 1, 4); }
        } break;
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

function ruinWallImage(v, faceBelow, crypt) {
  return cached(`rw${v}:${faceBelow}:${crypt}`, (ctx) => {
    const top = crypt ? '#2c2a30' : '#4a463e', face = crypt ? '#4a4652' : '#7a746a', faceDk = crypt ? '#34303a' : '#5e594f', hi = crypt ? '#5e5a68' : '#958e82';
    px(ctx, top, 0, 0, TS, TS);
    for (let i = 0; i < 5; i++) { const x = hash(i, v, 93) * 26, y = hash(v, i, 94) * 18; px(ctx, crypt ? '#38343e' : '#57524a', x, y, 7, 4); }
    if (faceBelow) {
      px(ctx, face, 0, 12, TS, 20);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = c * 11 + (r % 2 ? -5 : 0), y = 13 + r * 6;
        px(ctx, faceDk, x, y + 5, 11, 1); px(ctx, faceDk, x + 10, y, 1, 6); px(ctx, hi, x + 1, y, 9, 1);
      }
      px(ctx, hi, 0, 12, TS, 2); px(ctx, 'rgba(0,0,0,.45)', 0, 30, TS, 2);
      if (!crypt && v % 2 === 0) { px(ctx, '#3e6a2a', 2 + v * 3, 12, 6, 3); px(ctx, '#4e7e32', 4 + v * 3, 15, 2, 6); }
      if (crypt && v % 3 === 0) { px(ctx, '#d8d4c4', 14, 19, 4, 3); px(ctx, '#1a1418', 15, 20, 1, 1); px(ctx, '#1a1418', 17, 20, 1, 1); }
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
const isSnowy = (t) => t === T.SNOW || t === T.SNOW_TREE;
const isSwampy = (t) => t === T.SWAMP || t === T.REEDS || t === T.SWAMP_TREE;
const isWater = (t) => t === T.WATER || t === T.BRIDGE || t === T.MURK;
// Props that sit on top of whatever ground surrounds them
const ON_GROUND = new Set([T.CHEST, T.SIGN, T.LANTERN, T.BARREL, T.CRATE]);
function groundUnder(getTile, x, y) {
  for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
    const n = getTile(x + dx, y + dy);
    if (n === T.CAVE_FLOOR || n === T.STAIRS_UP) return T.CAVE_FLOOR;
    if (n === T.RUIN_FLOOR) return T.RUIN_FLOOR;
    if (n === T.DIRT || n === T.SAND || n === T.SNOW || n === T.SWAMP || n === T.GRASS || n === T.ICE) return n;
  }
  return T.GRASS;
}
// Trees, rocks and bushes take the ground of the biome they stand in
const NATURE = new Set([T.DEAD_TREE, T.ROCK, T.BUSH, T.TREE, T.FIRE]);
function natureGround(getTile, x, y) {
  let snowN = 0, swampN = 0, sandN = 0;
  for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const n = getTile(x + dx, y + dy);
    if (n === T.SNOW || n === T.SNOW_TREE || n === T.ICE) snowN++;
    else if (n === T.SWAMP || n === T.REEDS || n === T.SWAMP_TREE || n === T.MURK) swampN++;
    else if (n === T.SAND || n === T.PALM) sandN++;
  }
  const best = Math.max(snowN, swampN, sandN);
  if (best < 3) return T.GRASS;
  return best === snowN ? T.SNOW : best === swampN ? T.SWAMP : T.SAND;
}
export let mapTheme = '';
export function setMapTheme(t) { mapTheme = t || ''; }

export function drawGround(ctx, getTile, x, y, sx, sy, time) {
  const t = getTile(x, y);
  const v = Math.floor(hash(x, y) * 6);
  if (t === T.WATER || t === T.BRIDGE || t === T.MURK) return drawWater(ctx, getTile, x, y, sx, sy, time, t === T.BRIDGE, t === T.MURK);
  if (t === T.RUIN_WALL) {
    const b = getTile(x, y + 1);
    ctx.drawImage(ruinWallImage(v % 3, b !== T.RUIN_WALL && b !== T.TORCH, mapTheme === 'crypt'), sx, sy);
    return;
  }
  if (ON_GROUND.has(t)) { ctx.drawImage(groundImage(groundUnder(getTile, x, y), v), sx, sy); return; }
  if (NATURE.has(t)) { const g = natureGround(getTile, x, y); if (g !== T.GRASS) { ctx.drawImage(groundImage(g, v), sx, sy); return; } }
  if (t === T.CAVE_WALL || t === T.TORCH) {
    const below = getTile(x, y + 1);
    if (mapTheme === 'crypt') ctx.drawImage(ruinWallImage(v % 3, below !== T.CAVE_WALL && below !== T.TORCH && below !== T.RUIN_WALL, true), sx, sy);
    else ctx.drawImage(caveWallImage(v % 3, below !== T.CAVE_WALL && below !== T.TORCH), sx, sy);
    if (t === T.TORCH) {
      px(ctx, OUTLINE, sx + 13, sy + 14, 6, 12); px(ctx, '#5a3a1e', sx + 14, sy + 15, 4, 10); px(ctx, '#8a8278', sx + 12, sy + 13, 8, 3);
      drawSmallFlame(ctx, sx + 16, sy + 12, time, x * 7 + y, mapTheme === 'crypt');
    }
    return;
  }
  if (t === T.ROOF || t === T.WALL) { ctx.drawImage(groundImage(T.DIRT, v), sx, sy); return; }
  ctx.drawImage(groundImage(t, v), sx, sy);
  if (t === T.DIRT || t === T.SAND || t === T.STAIRS_DOWN || t === T.DOOR || t === T.WELL || t === T.ICE || t === T.RUIN_FLOOR) {
    const n = [getTile(x, y - 1), getTile(x, y + 1), getTile(x - 1, y), getTile(x + 1, y)];
    const nxy = [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]];
    n.forEach((nt, side) => {
      const k = NATURE.has(nt) ? natureGround(getTile, nxy[side][0], nxy[side][1]) : nt;
      if (isGrassy(k)) fringe(ctx, sx, sy, side, x, y, GRASS.base, GRASS.light);
      else if (isSnowy(k)) fringe(ctx, sx, sy, side, x, y, '#dfe8f0', '#ffffff');
      else if (isSwampy(k)) fringe(ctx, sx, sy, side, x, y, '#3e4a26', '#5f6e36');
    });
  }
  if (t === T.SNOW) {
    const n = [getTile(x, y - 1), getTile(x, y + 1), getTile(x - 1, y), getTile(x + 1, y)];
    n.forEach((nt, side) => { if (nt === T.GRASS || nt === T.FLOWERS) fringe(ctx, sx, sy, side, x, y, '#4f8a3a', '#cfe0d0'); });
  }
  if (t === T.CAVE_FLOOR || t === T.STAIRS_UP) {
    if (getTile(x, y - 1) === T.CAVE_WALL) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(sx, sy, TS, 6); }
  }
  if (t === T.FLOWERS || t === T.STAIRS_DOWN || t === T.STAIRS_UP || t === T.REEDS) ctx.drawImage(propImage(t, v), sx, sy);
}

function drawWater(ctx, getTile, x, y, sx, sy, time, bridge, murk) {
  if (murk) {
    px(ctx, '#2a3a24', sx, sy, TS, TS);
    for (let i = 0; i < 3; i++) {
      const wx = (hash(x, y, i) * TS + time * 0.004 * (i + 1)) % (TS - 6), wy = Math.floor(hash(y, x, i) * 28);
      ctx.globalAlpha = 0.3 + 0.2 * Math.sin(time / 700 + i * 2 + x + y); px(ctx, '#4a5e36', sx + wx, sy + wy, 6, 1); ctx.globalAlpha = 1;
    }
    if (hash(x, y, 95) < 0.35) { const lx = sx + 6 + hash(x, y, 96) * 16, ly = sy + 6 + hash(y, x, 97) * 16; ellipse(ctx, '#2e5a22', lx, ly, 5, 3); ellipse(ctx, '#4a8a32', lx - 1, ly - 1, 3.5, 2); }
    const bub = (time / 900 + hash(x, y, 98) * 10) % 10;
    if (bub < 1) { ctx.globalAlpha = 1 - bub; circle(ctx, '#7a9a5a', sx + 10 + hash(x, y, 99) * 12, sy + 14, 1 + bub * 2); ctx.globalAlpha = 1; }
    const n = [getTile(x, y - 1), getTile(x, y + 1), getTile(x - 1, y), getTile(x + 1, y)];
    n.forEach((nt, side) => {
      if (isWater(nt)) return;
      ctx.fillStyle = '#1a2414';
      if (side === 0) ctx.fillRect(sx, sy, TS, 4); if (side === 1) ctx.fillRect(sx, sy + TS - 3, TS, 3);
      if (side === 2) ctx.fillRect(sx, sy, 3, TS); if (side === 3) ctx.fillRect(sx + TS - 3, sy, 3, TS);
    });
    return;
  }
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
    if (kind === 'snowpine') {
      px(ctx, OUTLINE, 28, 60, 8, 18); px(ctx, '#5a3a20', 29, 60, 6, 17);
      const layers = [[64, 22], [52, 18], [40, 14], [28, 10]];
      layers.forEach(([by, hw]) => {
        ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(32, by - 26); ctx.lineTo(32 + hw + 2, by + 1); ctx.lineTo(32 - hw - 2, by + 1); ctx.fill();
        ctx.fillStyle = '#1c4a34'; ctx.beginPath(); ctx.moveTo(32, by - 24); ctx.lineTo(32 + hw, by); ctx.lineTo(32 - hw, by); ctx.fill();
        ctx.fillStyle = '#123626'; ctx.beginPath(); ctx.moveTo(32, by - 24); ctx.lineTo(32 + hw, by); ctx.lineTo(32 + hw / 2, by); ctx.fill();
        // snow caps
        ctx.fillStyle = '#eef4fa'; ctx.beginPath(); ctx.moveTo(32, by - 24); ctx.lineTo(32 + hw * 0.55, by - 11); ctx.lineTo(32 + hw * 0.2, by - 9); ctx.lineTo(32 - hw * 0.3, by - 12); ctx.lineTo(32 - hw * 0.6, by - 10); ctx.fill();
        px(ctx, '#ffffff', 32 - hw + 2, by - 2, hw - 2, 2); px(ctx, '#c8d6e4', 32 + 2, by - 2, hw - 4, 2);
      });
      return;
    }
    if (kind === 'willow') {
      px(ctx, OUTLINE, 27, 50, 10, 28); px(ctx, '#3a3020', 28, 50, 8, 27); px(ctx, '#2a2216', 33, 50, 3, 27);
      px(ctx, OUTLINE, 21, 74, 22, 4); px(ctx, '#3a3020', 22, 74, 20, 3);
      const blobs = [[32, 26, 16], [18, 34, 12], [46, 34, 12], [32, 38, 13]];
      for (const [x, y, r] of blobs) circle(ctx, OUTLINE, x, y, r + 1.5);
      const p = [['#2e3e1e', '#3e5228', '#566a34'], ['#33401c', '#465626', '#62723a'], ['#2a3a22', '#3a4e2c', '#506a3c']][v];
      for (const [x, y, r] of blobs) circle(ctx, p[0], x, y, r);
      for (const [x, y, r] of blobs) circle(ctx, p[1], x - 2, y - 2, r * 0.7);
      // hanging strands of moss
      for (let i = 0; i < 14; i++) { const hx = 8 + hash(i, v, 66) * 48, hl = 8 + hash(v, i, 67) * 22; px(ctx, OUTLINE, hx - 1, 34, 3, hl + 1); px(ctx, i % 2 ? p[1] : p[2], hx, 34, 1, hl); }
      return;
    }
    if (kind === 'palm') {
      ctx.lineCap = 'round';
      for (const pass of [0, 1]) {
        ctx.strokeStyle = pass ? '#9a7448' : OUTLINE; ctx.lineWidth = pass ? 5 : 7;
        ctx.beginPath(); ctx.moveTo(30, 78); ctx.quadraticCurveTo(26 + v * 8, 50, 34, 24); ctx.stroke();
      }
      for (let i = 0; i < 6; i++) px(ctx, '#6e5030', 27 + (i * 0.6) + v * 2, 70 - i * 8, 6, 1);
      const fronds = [[-1, -0.3], [1, -0.3], [-0.9, 0.4], [0.9, 0.4], [-0.3, -1], [0.4, -0.9]];
      for (const pass of [0, 1, 2]) for (const [fx, fy] of fronds) {
        ctx.strokeStyle = pass === 0 ? OUTLINE : pass === 1 ? '#2e7a2a' : '#5aa83a'; ctx.lineWidth = pass === 0 ? 6 : pass === 1 ? 4 : 1.5;
        ctx.beginPath(); ctx.moveTo(34, 24); ctx.quadraticCurveTo(34 + fx * 14, 24 + fy * 14 - 6, 34 + fx * 26, 24 + fy * 18 + 8); ctx.stroke();
      }
      circle(ctx, '#5a3a1e', 31, 27, 3); circle(ctx, '#6a4426', 37, 27, 3);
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
  } else if (t === T.SNOW_TREE) {
    const img = treeImage('snowpine', v);
    const k = Math.sin(time / 1100 + x * 0.7 + y * 0.3) * 0.01;
    ctx.save(); ctx.translate(sx + 16, sy + 32); ctx.transform(1, 0, -k, 1, 0, 0); ctx.drawImage(img, -32, -80); ctx.restore();
  } else if (t === T.SWAMP_TREE) {
    const k = Math.sin(time / 1400 + x * 0.5) * 0.012;
    ctx.save(); ctx.translate(sx + 16, sy + 32); ctx.transform(1, 0, -k, 1, 0, 0); ctx.drawImage(treeImage('willow', v % 3), -32, -80); ctx.restore();
  } else if (t === T.PALM) {
    const k = Math.sin(time / 1000 + x) * 0.025 + Math.max(0, Math.sin(time / 2600 - x * 0.18)) ** 4 * 0.03;
    ctx.save(); ctx.translate(sx + 16, sy + 32); ctx.transform(1, 0, -k, 1, 0, 0); ctx.drawImage(treeImage('palm', v % 2), -32, -80); ctx.restore();
  } else if (t === T.CHEST) {
    ctx.drawImage(chestImage(), sx, sy);
    const g = 0.5 + 0.5 * Math.sin(time / 300 + x);
    ctx.globalAlpha = g; px(ctx, '#fff6c0', sx + 7 + ((time / 120 + x * 5) % 18), sy + 12, 1, 1); ctx.globalAlpha = 1;
  } else if (t === T.SIGN) {
    ctx.drawImage(signImage(), sx, sy - 6);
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
function chestImage() {
  return cached('chest', (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.35)', 16, 28, 13, 3.5);
    px(ctx, OUTLINE, 3, 9, 26, 20);
    px(ctx, '#8a5424', 4, 15, 24, 13); px(ctx, '#6a3e18', 4, 24, 24, 4);
    px(ctx, '#a8682e', 4, 10, 24, 6); px(ctx, '#c4833e', 4, 10, 24, 2);
    px(ctx, OUTLINE, 3, 15, 26, 1);
    for (const x of [7, 23]) { px(ctx, '#d8a830', x, 10, 3, 18); px(ctx, '#fff0a0', x, 10, 1, 18); }
    px(ctx, OUTLINE, 13, 14, 6, 7); px(ctx, '#f0c040', 14, 15, 4, 5); px(ctx, OUTLINE, 15, 17, 2, 2);
  });
}
function signImage() {
  return cached('sign', (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.3)', 16, 33, 8, 2);
    px(ctx, OUTLINE, 14, 14, 5, 20); px(ctx, '#6a4426', 15, 14, 3, 19);
    px(ctx, OUTLINE, 3, 4, 26, 14); px(ctx, '#a87a48', 4, 5, 24, 12); px(ctx, '#c4955e', 4, 5, 24, 2); px(ctx, '#7a5430', 4, 15, 24, 2);
    for (let i = 0; i < 3; i++) px(ctx, '#4a2e18', 7, 8 + i * 3, 10 + (i * 5) % 9, 1);
    px(ctx, '#3a2414', 26, 7, 1, 1); px(ctx, '#3a2414', 5, 7, 1, 1);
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

function drawSmallFlame(ctx, x, y, time, seed, ghost) {
  const f = Math.sin(time / 70 + seed) * 1.5;
  ctx.fillStyle = ghost ? '#1a8a40' : '#e04000'; ctx.beginPath(); ctx.ellipse(x, y, 4, 7 + f, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ghost ? '#50e070' : '#ffa000'; ctx.beginPath(); ctx.ellipse(x, y + 1, 2.6, 5 + f / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ghost ? '#d0ffd0' : '#fff0a0'; ctx.beginPath(); ctx.ellipse(x, y + 3, 1.3, 2.5, 0, 0, Math.PI * 2); ctx.fill();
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
const ARMOR = { leather: ['#7a4e2a', '#5a361a'], chain: ['#a0a6ae', '#6e747c'], plate: ['#d0d4dc', '#8e949e'], furcoat: ['#b8a080', '#7a644a'], scalemail: ['#3a8a7a', '#22584e'] };
const WEAPON_COLOR = { stick: '#8a6238', dagger: '#c8c8d0', ironsword: '#dcdce4', steelaxe: '#a8b0c0', runeblade: '#7af0ff', saber: '#e8e0d0', cutlass: '#d8d0c0', tidecaller: '#40d0c0', frostbrand: '#c0e8ff' };
const WEAPON_LEN = { stick: 12, dagger: 7, ironsword: 12, runeblade: 13, saber: 12, cutlass: 11, tidecaller: 14, frostbrand: 14 };
const WEAPON_GLOW = { runeblade: '#7af0ff', tidecaller: '#40ffd0', frostbrand: '#c0f0ff' };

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
  const L = typeof look === 'object' ? look : LOOKS[look % LOOKS.length];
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
  if (opts.armor === 'furcoat') { px(ctx, '#e8dcc8', tx, y + 13 - bob, tw, 2); px(ctx, '#e8dcc8', tx, y + 21 - bob, tw, 1); }
  if (opts.armor === 'scalemail') for (let i = 0; i < 8; i++) px(ctx, '#5ab0a0', tx + 1 + (i % 4) * 3, y + 14 + Math.floor(i / 4) * 3 - bob, 2, 1);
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
  const len = WEAPON_LEN[kind] || 10;
  const wide = kind === 'cutlass' || kind === 'frostbrand' || kind === 'tidecaller';
  px(ctx, c, x, y + 12 - len, wide ? 3 : 2, len); px(ctx, '#ffffff', x, y + 12 - len, 1, len - 1);
  if (kind === 'saber' || kind === 'cutlass') px(ctx, c, x + 2, y + 12 - len, 1, 3);
  if (kind !== 'stick') { px(ctx, kind === 'frostbrand' ? '#8ab0e0' : '#c8a030', x - 2, y + 12, 6, 2); px(ctx, '#4a2e18', x, y + 14, 2, 3); }
  if (WEAPON_GLOW[kind]) { ctx.globalAlpha = 0.35; px(ctx, WEAPON_GLOW[kind], x - 1, y + 11 - len, 4, len + 2); ctx.globalAlpha = 1; }
}

export function drawHumanoid(ctx, x, y, look, dir, step, opts = {}) {
  outlined(ctx, x, y, (c, ox, oy) => humanoidRaw(c, ox, oy, look, dir, step, opts), opts.flash || 0);
}

const MLOOKS = {
  bandit: { tunic: '#3a3428', hair: '#2a1a10', skin: '#c89068', pants: '#2a2420' },
  zombie: { tunic: '#4a4a3a', hair: '#3a3a2a', skin: '#8aa878', pants: '#3a3428' },
  drowned: { tunic: '#2a5a5a', hair: '#1a3a3a', skin: '#7ab0a8', pants: '#1a3030' },
};
const WOLF_PAL = {
  wolf: ['#5a5a62', '#7a7a84', '#4a4a52', '#6a6a74', '#84848e', '#a8a8b0', '#5c5c66', '#9a9aa4', '#ffd000'],
  icewolf: ['#8aa0b8', '#c8d8e8', '#6a7e96', '#a8bcd0', '#dce8f4', '#f4f8fc', '#90a4bc', '#e8f0f8', '#60d0ff'],
};
function wolfRaw(ctx, x, y, dir, ph, P) {
  const leg = Math.sin(ph * 2) > 0 ? 1 : 0;
  ctx.save(); if (dir === 'left') { ctx.translate(x * 2 + 32, 0); ctx.scale(-1, 1); }
  px(ctx, P[0], x + 2, y + 13, 6, 3); px(ctx, P[1], x + 1, y + 12, 3, 2);
  px(ctx, P[2], x + 7 + leg, y + 21, 3, 8); px(ctx, P[2], x + 20 - leg, y + 21, 3, 8);
  px(ctx, P[3], x + 6, y + 13, 18, 10); px(ctx, P[4], x + 7, y + 13, 16, 3); px(ctx, P[5], x + 9, y + 20, 12, 3);
  px(ctx, P[6], x + 10 - leg, y + 21, 3, 8); px(ctx, P[6], x + 17 + leg, y + 21, 3, 8);
  px(ctx, P[1], x + 20, y + 8, 9, 9); px(ctx, P[7], x + 27, y + 12, 5, 4); px(ctx, '#1a1a1a', x + 31, y + 12, 1, 2);
  px(ctx, P[0], x + 21, y + 5, 3, 4); px(ctx, P[0], x + 25, y + 5, 3, 4);
  px(ctx, P[8], x + 25, y + 10, 2, 2); px(ctx, '#fff', x + 28, y + 16, 1, 1);
  ctx.restore();
}
function yetiRaw(ctx, x, y, ph, boss) {
  const step = Math.sin(ph) > 0 ? 1 : 0;
  const fur = boss ? '#a8c8e0' : '#e8eef4', dk = boss ? '#7898b8' : '#b8c4d0', face = boss ? '#3a4a6a' : '#6a7a8a';
  px(ctx, dk, x + 9, y + 23 - step, 5, 7); px(ctx, dk, x + 18, y + 23 - (1 - step), 5, 7);
  circle(ctx, fur, x + 16, y + 17, 10); px(ctx, dk, x + 20, y + 10, 6, 14);
  px(ctx, fur, x + 3, y + 12 + step, 5, 12); px(ctx, fur, x + 24, y + 12 + (1 - step), 5, 12);
  px(ctx, dk, x + 3, y + 22 + step, 5, 3); px(ctx, dk, x + 24, y + 22 + (1 - step), 5, 3);
  circle(ctx, fur, x + 16, y + 7, 7);
  px(ctx, face, x + 11, y + 6, 10, 6);
  px(ctx, boss ? '#ff4060' : '#60c0ff', x + 12, y + 7, 2, 2); px(ctx, boss ? '#ff4060' : '#60c0ff', x + 18, y + 7, 2, 2);
  px(ctx, '#fff', x + 13, y + 11, 1, 2); px(ctx, '#fff', x + 18, y + 11, 1, 2);
  for (let i = 0; i < 5; i++) px(ctx, '#ffffff', x + 9 + i * 3, y + 13 + (i % 2), 2, 2);
  if (boss) { for (const hx of [8, 22]) { px(ctx, '#e8e0c8', x + hx, y - 3, 3, 6); px(ctx, '#e8e0c8', x + hx + (hx < 16 ? -2 : 2), y - 5, 3, 3); } }
}
function monsterRaw(ctx, kind, x, y, dir, time, id) {
  const ph = time / 150 + (id ? id.length * 7 + id.charCodeAt(id.length - 1) : 0);
  const scaled = (k, fn) => { ctx.save(); ctx.translate(x + 16, y + 30); ctx.scale(k, k); ctx.translate(-x - 16, -y - 30); fn(); ctx.restore(); };
  switch (kind) {
    case 'bandit': {
      const step = Math.floor(ph / 2) % 3;
      humanoidRaw(ctx, x, y, MLOOKS.bandit, dir, step, { weapon: 'saber', armor: 'leather' });
      if (dir !== 'up') { px(ctx, '#7a1a1a', x + 10, y + 7, 12, 4); px(ctx, '#a02a2a', x + 10, y + 7, 12, 1); }
      px(ctx, '#3a2a1a', x + 8, y + 1, 16, 3);
      break;
    }
    case 'zombie': case 'drowned': {
      const step = Math.floor(ph / 3) % 3, boss = kind === 'drowned';
      const draw = () => {
        humanoidRaw(ctx, x, y + Math.sin(ph / 2), MLOOKS[kind], dir, step, { weapon: boss ? 'tidecaller' : null });
        if (dir === 'down') { px(ctx, boss ? '#a0ffe0' : '#e0ff80', x + 12, y + 8, 2, 1); px(ctx, boss ? '#a0ffe0' : '#e0ff80', x + 17, y + 8, 2, 1); }
        px(ctx, '#2a2a1a', x + 11, y + 15, 2, 4); px(ctx, '#2a2a1a', x + 19, y + 18, 3, 2);
        if (boss) {
          px(ctx, '#e0b030', x + 9, y - 1, 14, 3);
          px(ctx, '#e0b030', x + 9, y - 4, 2, 3); px(ctx, '#e0b030', x + 15, y - 5, 2, 4); px(ctx, '#e0b030', x + 21, y - 4, 2, 3);
          px(ctx, '#40ffd0', x + 15, y, 2, 1);
          for (let i = 0; i < 4; i++) px(ctx, '#2e6a3a', x + 8 + i * 5, y + 22, 2, 5 + (i % 2) * 3);
        }
      };
      if (boss) scaled(1.5, draw); else draw();
      break;
    }
    case 'crab': {
      const sc = Math.sin(ph * 2) * 2, open = Math.sin(ph) > 0.3 ? 2 : 0;
      for (let i = 0; i < 3; i++) { px(ctx, '#a02a1a', x + 4 - i, y + 20 + i * 2 + (i % 2 ? sc / 2 : 0), 5, 2); px(ctx, '#a02a1a', x + 24 + i, y + 20 + i * 2 - (i % 2 ? sc / 2 : 0), 5, 2); }
      ellipse(ctx, '#c83a22', x + 16, y + 21, 11, 7); ellipse(ctx, '#e85a36', x + 14, y + 19, 7, 4);
      px(ctx, '#c83a22', x + 3, y + 10 + sc / 2, 7, 6); px(ctx, '#c83a22', x + 3, y + 9 - open + sc / 2, 3, 3);
      px(ctx, '#c83a22', x + 22, y + 10 - sc / 2, 7, 6); px(ctx, '#c83a22', x + 26, y + 9 - open - sc / 2, 3, 3);
      px(ctx, '#7a1a10', x + 12, y + 12, 1, 4); px(ctx, '#7a1a10', x + 19, y + 12, 1, 4);
      px(ctx, '#fff', x + 11, y + 11, 3, 3); px(ctx, '#fff', x + 18, y + 11, 3, 3); px(ctx, '#000', x + 12, y + 12, 1, 1); px(ctx, '#000', x + 19, y + 12, 1, 1);
      break;
    }
    case 'toad': {
      const hop = Math.max(0, Math.sin(ph / 1.5)) * 4, puff = Math.sin(ph * 2) > 0.6 ? 2 : 0;
      const yy = y - hop;
      ellipse(ctx, '#4a6a2a', x + 7, yy + 26, 5, 3); ellipse(ctx, '#4a6a2a', x + 25, yy + 26, 5, 3);
      ellipse(ctx, '#5e8a34', x + 16, yy + 20, 12, 9); ellipse(ctx, '#e0d890', x + 16, yy + 24 + puff / 2, 7 + puff, 4 + puff);
      for (const [wx, wy] of [[10, 16], [20, 14], [15, 19], [23, 19]]) circle(ctx, '#3e5a20', x + wx, yy + wy, 1.5);
      circle(ctx, '#5e8a34', x + 10, yy + 11, 4); circle(ctx, '#5e8a34', x + 22, yy + 11, 4);
      circle(ctx, '#ffd030', x + 10, yy + 10, 2.5); circle(ctx, '#ffd030', x + 22, yy + 10, 2.5);
      px(ctx, '#000', x + 9, yy + 10, 3, 1); px(ctx, '#000', x + 21, yy + 10, 3, 1);
      px(ctx, '#2a3a14', x + 11, yy + 21, 10, 1);
      break;
    }
    case 'icewolf': wolfRaw(ctx, x, y, dir, ph, WOLF_PAL.icewolf); break;
    case 'yeti': yetiRaw(ctx, x, y, ph, false); break;
    case 'frostjaw': scaled(1.6, () => yetiRaw(ctx, x, y, ph, true)); break;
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
    case 'wolf': wolfRaw(ctx, x, y, dir, ph, WOLF_PAL.wolf); break;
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
    case 'elixir':
      px(ctx, '#8a6238', x + 13, y + 2, 6, 3); px(ctx, '#d8d8e0', x + 14, y + 5, 4, 5);
      ctx.fillStyle = '#d8d8e0'; ctx.beginPath(); ctx.moveTo(x + 13, y + 9); ctx.lineTo(x + 6, y + 27); ctx.lineTo(x + 26, y + 27); ctx.lineTo(x + 19, y + 9); ctx.fill();
      ctx.fillStyle = '#c040ff'; ctx.beginPath(); ctx.moveTo(x + 11, y + 16); ctx.lineTo(x + 8, y + 25); ctx.lineTo(x + 24, y + 25); ctx.lineTo(x + 21, y + 16); ctx.fill();
      px(ctx, '#f0c0ff', x + 11, y + 17, 2, 4); px(ctx, '#fff', x + 19, y + 20, 1, 1); px(ctx, '#fff', x + 15, y + 23, 1, 1);
      break;
    case 'potion': case 'bigpotion': {
      const big = kind === 'bigpotion', col = big ? '#c02040' : '#e04848';
      px(ctx, '#8a6238', x + 13, y + 3, 6, 3); px(ctx, '#d8d8e0', x + 14, y + 6, 4, 4);
      circle(ctx, '#d8d8e0', x + 16, y + 18, big ? 10 : 8);
      circle(ctx, col, x + 16, y + 19, big ? 8.5 : 6.5);
      px(ctx, '#fff', x + (big ? 10 : 12), y + 14, 2, 3);
      break;
    }
    case 'stick': case 'dagger': case 'ironsword': case 'runeblade': case 'saber': case 'cutlass': case 'tidecaller': case 'frostbrand': {
      const c = WEAPON_COLOR[kind];
      const len = { stick: 18, dagger: 11, ironsword: 19, runeblade: 21, saber: 20, cutlass: 18, tidecaller: 22, frostbrand: 22 }[kind];
      const w = kind === 'cutlass' || kind === 'frostbrand' || kind === 'tidecaller' ? 6 : 4;
      ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(Math.PI / 4);
      if (WEAPON_GLOW[kind]) { ctx.globalAlpha = 0.35; px(ctx, WEAPON_GLOW[kind], -w / 2 - 2, -len / 2 - 6, w + 4, len + 4); ctx.globalAlpha = 1; }
      px(ctx, c, -w / 2, -len / 2 - 4, w, len); px(ctx, '#fff', -w / 2, -len / 2 - 4, 1, len);
      if (kind === 'saber' || kind === 'cutlass') px(ctx, c, w / 2, -len / 2 - 4, 2, 5);
      if (kind === 'tidecaller') { px(ctx, c, -5, -len / 2 - 4, 2, 5); px(ctx, c, 3, -len / 2 - 4, 2, 5); }
      if (kind !== 'stick') { px(ctx, kind === 'frostbrand' ? '#8ab0e0' : '#e0b030', -6, len / 2 - 4, 12, 3); px(ctx, '#5a3a1e', -2, len / 2 - 1, 4, 6); }
      ctx.restore(); break;
    }
    case 'steelaxe':
      ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(Math.PI / 4);
      px(ctx, '#5a3a1e', -1, -12, 3, 26); px(ctx, '#a8b0c0', 2, -12, 8, 10); px(ctx, '#eef', 9, -12, 1, 10); ctx.restore(); break;
    case 'leather': case 'chain': case 'plate': case 'cloth': case 'furcoat': case 'scalemail': {
      const [c, d] = ARMOR[kind] || ['#a0906a', '#7a6a4a'];
      px(ctx, c, x + 8, y + 8, 16, 18); px(ctx, c, x + 4, y + 8, 4, 10); px(ctx, c, x + 24, y + 8, 4, 10);
      px(ctx, d, x + 20, y + 8, 4, 18); px(ctx, '#0004', x + 13, y + 8, 6, 4);
      if (kind === 'chain') for (let i = 0; i < 6; i++) px(ctx, '#6a7078', x + 9 + (i % 3) * 5, y + 13 + Math.floor(i / 3) * 6, 3, 2);
      if (kind === 'furcoat') { px(ctx, '#f0e8d8', x + 6, y + 7, 20, 3); px(ctx, '#f0e8d8', x + 8, y + 24, 16, 2); }
      if (kind === 'scalemail') for (let i = 0; i < 9; i++) px(ctx, '#6ac0b0', x + 9 + (i % 3) * 5, y + 11 + Math.floor(i / 3) * 5, 3, 2);
      break;
    }
  }
}

export function drawNpc(ctx, x, y, look, time, dir = 'down', step = 0, marker = 'talk') {
  shadow(ctx, x, y);
  drawHumanoid(ctx, x, y, look, dir, step, {});
  if (!marker) return;
  const b = Math.sin(time / 300) * 2;
  if (marker === '!' || marker === '?') {
    const col = marker === '!' ? '#ffd23a' : '#7dff9b', dk = marker === '!' ? '#a07010' : '#208a40';
    const cx = x + 13, cy = y - 18 + b * 1.5;
    ctx.globalAlpha = 0.3 + 0.15 * Math.sin(time / 200); circle(ctx, col, cx + 3, cy + 7, 9); ctx.globalAlpha = 1;
    if (marker === '!') {
      px(ctx, OUTLINE, cx, cy, 7, 11); px(ctx, OUTLINE, cx, cy + 12, 7, 5);
      px(ctx, col, cx + 1, cy + 1, 5, 9); px(ctx, dk, cx + 4, cy + 1, 2, 9); px(ctx, col, cx + 1, cy + 13, 5, 3);
    } else {
      px(ctx, OUTLINE, cx - 2, cy - 1, 11, 6); px(ctx, OUTLINE, cx + 4, cy + 3, 5, 6); px(ctx, OUTLINE, cx + 1, cy + 7, 5, 5); px(ctx, OUTLINE, cx + 1, cy + 12, 5, 5);
      px(ctx, col, cx - 1, cy, 9, 3); px(ctx, col, cx + 5, cy + 2, 3, 5); px(ctx, col, cx + 2, cy + 7, 4, 3); px(ctx, col, cx + 2, cy + 13, 3, 3);
      px(ctx, col, cx - 1, cy + 2, 3, 2);
    }
    return;
  }
  px(ctx, OUTLINE, x + 21, y - 13 + b, 12, 10);
  px(ctx, '#fff', x + 22, y - 12 + b, 10, 8); px(ctx, '#fff', x + 23, y - 4 + b, 2, 2);
  px(ctx, '#e0a020', x + 26, y - 11 + b, 2, 4); px(ctx, '#e0a020', x + 26, y - 6 + b, 2, 1);
}
