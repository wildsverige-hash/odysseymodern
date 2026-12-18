// All artwork is drawn in code – no external image files.
export const TS = 32;
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
  LANTERN: 20, BARREL: 21, CRATE: 22, TORCH: 23,
  SNOW: 24, SNOW_TREE: 25, ICE: 26, SWAMP: 27, MURK: 28, REEDS: 29, SWAMP_TREE: 30,
  RUIN_FLOOR: 31, RUIN_WALL: 32, PALM: 33, CHEST: 34, SIGN: 35, STUMP: 36, RUBBLE: 37,
  GRAVE: 38, INWALL: 39, BED: 40, TABLE: 41, SHELF: 42, ANVIL: 43, RUG: 44, COUNTER: 45, STASH: 46, FENCE: 47, PLANT: 48,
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
const ON_GROUND = new Set([T.CHEST, T.SIGN, T.LANTERN, T.BARREL, T.CRATE, T.FENCE, T.GRAVE]);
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
const NATURE = new Set([T.DEAD_TREE, T.ROCK, T.BUSH, T.TREE, T.FIRE, T.STUMP, T.RUBBLE]);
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
export let mapStyle = 'cabin';
export function setMapStyle(s) { mapStyle = s || 'cabin'; }

export function drawGround(ctx, getTile, x, y, sx, sy, time) {
  const t = getTile(x, y);
  const v = Math.floor(hash(x, y) * 6);
  if (mapTheme === 'interior') return drawInteriorGround(ctx, getTile, x, y, sx, sy, t, v);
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

// ---------- Interiors ----------
function floorImage(style, v) {
  return cached(`fl${style}${v}`, (ctx) => {
    if (style === 'stone') {
      px(ctx, '#6a645c', 0, 0, 32, 32);
      for (const [x, y, w, h] of [[0, 0, 15, 15], [16, 0, 16, 10], [16, 11, 16, 11], [0, 16, 10, 16], [11, 16, 21, 16], [16, 23, 16, 9]]) {
        px(ctx, '#7c766c', x + 1, y + 1, w - 2, h - 2); px(ctx, '#8a847a', x + 1, y + 1, w - 2, 1);
      }
      for (let i = 0; i < 6; i++) px(ctx, '#5e584f', hash(i, v, 70) * 30, hash(v, i, 71) * 30, 2, 1);
    } else {
      for (let i = 0; i < 4; i++) {
        const c = ['#8a5e36', '#946640', '#7e5430', '#8e6038'][(i + v) % 4];
        px(ctx, c, 0, i * 8, 32, 8); px(ctx, '#5a3a20', 0, i * 8 + 7, 32, 1); px(ctx, shade(c, 1.12), 0, i * 8, 32, 1);
        const j = Math.floor(hash(i, v, 72) * 28); px(ctx, '#5a3a20', j, i * 8, 1, 7);
        px(ctx, '#6a4426', 3 + hash(v, i, 73) * 24, i * 8 + 3, 2, 1);
      }
    }
  });
}
function inWallImage(style, face, v) {
  return cached(`iw${style}${face ? 1 : 0}${v}`, (ctx) => {
    if (!face) { px(ctx, '#1a120c', 0, 0, 32, 32); px(ctx, '#2a1e14', 0, 28, 32, 4); return; }
    if (style === 'stone') {
      px(ctx, '#7a746a', 0, 0, 32, 32);
      for (let y = 0, row = 0; y < 26; y += 7, row++) { px(ctx, '#5a554c', 0, y + 6, 32, 1); for (let x = row % 2 ? 0 : 8; x < 32; x += 16) px(ctx, '#5a554c', x, y, 1, 6); }
    } else {
      for (let y = 0; y < 26; y += 6) { px(ctx, '#7a4e2a', 0, y, 32, 6); px(ctx, '#956238', 0, y + 1, 32, 2); px(ctx, '#4e2e16', 0, y + 5, 32, 1); }
    }
    px(ctx, '#3a2414', 0, 26, 32, 6); px(ctx, '#5a3a20', 0, 26, 32, 1);
    if (v === 2) { px(ctx, OUTLINE, 9, 6, 14, 12); px(ctx, '#f0c050', 10, 7, 12, 10); px(ctx, '#ffe9a0', 11, 8, 4, 3); px(ctx, '#5a3a1e', 15, 7, 2, 10); px(ctx, '#5a3a1e', 10, 11, 12, 2); }
    if (v === 4) { px(ctx, '#3a2414', 6, 8, 20, 14); px(ctx, '#6a8a5a', 7, 9, 18, 12); px(ctx, '#d8c060', 7, 9, 18, 1); px(ctx, '#3a5a2a', 9, 15, 14, 5); px(ctx, '#f0e0a0', 19, 11, 3, 3); }
  });
}
function drawInteriorGround(ctx, getTile, x, y, sx, sy, t, v) {
  if (t === T.INWALL) { const below = getTile(x, y + 1); return ctx.drawImage(inWallImage(mapStyle, below !== T.INWALL && below !== T.DOOR && below !== T.CAVE_WALL, v), sx, sy); }
  if (t === T.DOOR) {
    ctx.drawImage(inWallImage(mapStyle, true, 0), sx, sy);
    px(ctx, OUTLINE, sx + 5, sy + 2, 22, 30); px(ctx, '#2a1a0c', sx + 6, sy + 3, 20, 29);
    const g = ctx.createLinearGradient(0, sy + 3, 0, sy + 32); g.addColorStop(0, 'rgba(255,230,160,0.05)'); g.addColorStop(1, 'rgba(255,230,160,0.45)');
    ctx.fillStyle = g; ctx.fillRect(sx + 6, sy + 3, 20, 29);
    return;
  }
  ctx.drawImage(floorImage(mapStyle, v % 4), sx, sy);
  if (getTile(x, y - 1) === T.INWALL) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(sx, sy, TS, 5); }
  if (t === T.RUG) {
    px(ctx, '#7a1a1a', sx, sy, 32, 32); px(ctx, '#a02a2a', sx + 2, sy + 2, 28, 28);
    const n = getTile(x, y - 1) === T.RUG, s2 = getTile(x, y + 1) === T.RUG, w = getTile(x - 1, y) === T.RUG, e = getTile(x + 1, y) === T.RUG;
    if (!n) px(ctx, '#e0b030', sx, sy + 2, 32, 2); if (!s2) px(ctx, '#e0b030', sx, sy + 28, 32, 2);
    if (!w) px(ctx, '#e0b030', sx + 2, sy, 2, 32); if (!e) px(ctx, '#e0b030', sx + 28, sy, 2, 32);
    if ((x + y) % 2 === 0) { px(ctx, '#e0b030', sx + 14, sy + 10, 4, 12); px(ctx, '#e0b030', sx + 10, sy + 14, 12, 4); }
  }
}
function furnitureImage(t, v) {
  return tallCache(`fu${t}:${v}`, 32, 52, (ctx) => {
    ctx.translate(0, 20);
    switch (t) {
      case T.BED:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 30, 13, 3);
        px(ctx, OUTLINE, 3, 1, 26, 30); px(ctx, '#6a4426', 4, 2, 24, 28); px(ctx, '#e8e4d8', 6, 4, 20, 7); px(ctx, '#fff', 7, 4, 8, 2);
        px(ctx, ['#3a6aa0', '#a03a3a', '#3a8a4a'][v % 3], 5, 12, 22, 16); px(ctx, '#0003', 5, 12, 22, 2); px(ctx, '#fff3', 6, 14, 2, 12);
        break;
      case T.TABLE:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 29, 13, 3);
        px(ctx, OUTLINE, 3, 8, 26, 14); px(ctx, '#8a5e36', 4, 9, 24, 10); px(ctx, '#a87444', 4, 9, 24, 2); px(ctx, '#5a3a20', 4, 19, 24, 2);
        px(ctx, '#5a3a20', 5, 21, 3, 8); px(ctx, '#5a3a20', 24, 21, 3, 8);
        if (v % 3 === 0) { px(ctx, '#d8d0c0', 8, 7, 6, 3); px(ctx, '#a03a1a', 9, 6, 4, 2); }
        if (v % 3 === 1) { px(ctx, '#c8a060', 18, 4, 5, 6); px(ctx, '#fff', 19, 5, 1, 3); }
        if (v % 3 === 2) { px(ctx, '#f0e8d0', 10, 10, 8, 5); px(ctx, '#3a3a3a', 11, 11, 6, 1); }
        break;
      case T.SHELF:
        px(ctx, OUTLINE, 2, -10, 28, 40); px(ctx, '#6a4426', 3, -9, 26, 38);
        for (const sy of [-1, 9, 19]) {
          px(ctx, '#4a2e18', 4, sy + 6, 24, 2);
          for (let i = 0; i < 6; i++) { const c = ['#a03a3a', '#3a6aa0', '#d0a040', '#3a8a4a', '#8a4aa0', '#e8e4d8'][(i + v + sy) % 6]; px(ctx, c, 5 + i * 4, sy + (i % 2), 3, 6 - (i % 2)); }
        }
        break;
      case T.ANVIL:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 29, 11, 3);
        px(ctx, OUTLINE, 5, 9, 24, 8); px(ctx, '#5a5e66', 6, 10, 22, 6); px(ctx, '#8a8e96', 6, 10, 22, 2); px(ctx, '#5a5e66', 2, 10, 5, 3);
        px(ctx, OUTLINE, 11, 16, 10, 12); px(ctx, '#3e4248', 12, 16, 8, 11); px(ctx, '#5a3a20', 8, 26, 16, 4);
        break;
      case T.COUNTER:
        px(ctx, OUTLINE, 0, 4, 32, 26); px(ctx, '#7a4e2a', 0, 5, 32, 24); px(ctx, '#a87444', 0, 5, 32, 4); px(ctx, '#5a361a', 0, 9, 32, 1);
        for (let x = 4; x < 32; x += 9) px(ctx, '#5a361a', x, 12, 1, 15);
        if (v % 2) { px(ctx, '#d0a040', 6, 1, 6, 5); px(ctx, '#ffe080', 7, 2, 2, 1); }
        break;
      case T.STASH:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 29, 13, 3);
        px(ctx, OUTLINE, 2, 6, 28, 23); px(ctx, '#5a3a70', 3, 7, 26, 21); px(ctx, '#7a4e9a', 3, 7, 26, 6); px(ctx, '#3a2450', 3, 13, 26, 1);
        px(ctx, '#e0b030', 3, 7, 3, 21); px(ctx, '#e0b030', 26, 7, 3, 21); px(ctx, '#e0b030', 3, 18, 26, 2);
        px(ctx, '#ffe080', 13, 15, 6, 6); px(ctx, '#3a2414', 15, 17, 2, 3);
        break;
      case T.PLANT:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 30, 8, 2);
        px(ctx, OUTLINE, 9, 18, 14, 12); px(ctx, '#a0582a', 10, 19, 12, 10); px(ctx, '#c07040', 10, 19, 12, 2);
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.45; ctx.strokeStyle = i % 2 ? '#3f8a30' : '#62b048'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(16, 19); ctx.quadraticCurveTo(16 + Math.cos(a) * 6, 19 + Math.sin(a) * 10, 16 + Math.cos(a) * 11, 19 + Math.sin(a) * 14); ctx.stroke(); }
        break;
      case T.FENCE:
        px(ctx, '#0003', 0, 27, 32, 3);
        px(ctx, OUTLINE, 0, 12, 32, 4); px(ctx, '#a07a4a', 0, 13, 32, 2); px(ctx, OUTLINE, 0, 20, 32, 4); px(ctx, '#a07a4a', 0, 21, 32, 2);
        for (const x of [3, 19]) { px(ctx, OUTLINE, x - 1, 7, 7, 22); px(ctx, '#c09a68', x, 8, 5, 20); px(ctx, '#8a6a40', x + 3, 8, 2, 20); px(ctx, '#d8b888', x, 8, 5, 1); }
        break;
      case T.GRAVE:
        ellipse(ctx, 'rgba(0,0,0,.3)', 16, 29, 10, 3);
        if (v % 3 === 2) { px(ctx, OUTLINE, 13, 6, 7, 23); px(ctx, '#8a847b', 14, 7, 5, 21); px(ctx, OUTLINE, 7, 11, 19, 6); px(ctx, '#8a847b', 8, 12, 17, 4); }
        else {
          ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(7, 29); ctx.lineTo(7, 12); ctx.arc(16, 12, 9, Math.PI, 0); ctx.lineTo(25, 29); ctx.fill();
          ctx.fillStyle = '#8a847b'; ctx.beginPath(); ctx.moveTo(8, 28); ctx.lineTo(8, 12); ctx.arc(16, 12, 8, Math.PI, 0); ctx.lineTo(24, 28); ctx.fill();
          px(ctx, '#a8a298', 9, 9, 3, 17); px(ctx, '#5e594f', 12, 13, 8, 1); px(ctx, '#5e594f', 12, 16, 8, 1); px(ctx, '#5e594f', 13, 19, 6, 1);
        }
        px(ctx, '#3a5a2a', 6, 27, 4, 2); px(ctx, '#4a7a34', 22, 27, 3, 2);
        break;
    }
  });
}
function hearthImage(style) {
  return tallCache(`hearth${style}`, 32, 52, (ctx) => {
    ctx.translate(0, 20);
    px(ctx, OUTLINE, 1, -18, 30, 48); px(ctx, '#7a746a', 2, -17, 28, 46);
    for (let y = -17, row = 0; y < 28; y += 6, row++) { px(ctx, '#5a554c', 2, y + 5, 28, 1); for (let x = row % 2 ? 2 : 8; x < 30; x += 12) px(ctx, '#5a554c', x, y, 1, 5); }
    px(ctx, '#3a2a20', 0, -20, 32, 4);
    px(ctx, OUTLINE, 6, 6, 20, 24); px(ctx, '#140a06', 7, 7, 18, 23); px(ctx, '#3a2414', 8, 26, 16, 4);
  });
}
function drawInteriorProp(ctx, t, x, y, sx, sy, time) {
  const v = Math.floor(hash(x, y, 7) * 6);
  if (t === T.FIRE) { ctx.drawImage(hearthImage(mapStyle), sx, sy - 20); drawFlame(ctx, sx, sy + 7, time, x); return true; }
  if (t === T.LANTERN) {
    px(ctx, 'rgba(0,0,0,.3)', sx + 10, sy + 28, 12, 3);
    px(ctx, OUTLINE, sx + 14, sy - 10, 4, 39); px(ctx, '#3a3a42', sx + 15, sy - 9, 2, 37); px(ctx, OUTLINE, sx + 9, sy + 25, 14, 4); px(ctx, '#3a3a42', sx + 10, sy + 26, 12, 2);
    px(ctx, OUTLINE, sx + 11, sy - 12, 10, 3); px(ctx, '#e8e0c8', sx + 12, sy - 16, 3, 5); px(ctx, '#e8e0c8', sx + 17, sy - 16, 3, 5);
    drawSmallFlame(ctx, sx + 13.5, sy - 20, time, x * 3); drawSmallFlame(ctx, sx + 18.5, sy - 20, time, x * 3 + 2);
    return true;
  }
  const img = { [T.BED]: 1, [T.TABLE]: 1, [T.SHELF]: 1, [T.ANVIL]: 1, [T.COUNTER]: 1, [T.STASH]: 1, [T.PLANT]: 1 }[t];
  if (img) { ctx.drawImage(furnitureImage(t, v), sx, sy - 20); if (t === T.STASH) { const g = 0.5 + 0.5 * Math.sin(time / 300 + x); ctx.globalAlpha = g; px(ctx, '#fff6c0', sx + 8 + ((time / 120 + x * 5) % 16), sy + 9, 1, 1); ctx.globalAlpha = 1; } return true; }
  return false;
}

// Felled tree and mined-out rock (they regrow / refill on the server)
function stumpImage(v) {
  return tallCache('stump' + v, 32, 32, (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.3)', 16, 26, 13, 4);
    // roots
    for (const [rx, ry, w] of [[5, 23, 6], [22, 23, 6], [10, 26, 4], [18, 26, 5]]) { px(ctx, OUTLINE, rx - 1, ry - 1, w + 2, 4); px(ctx, '#5a3a20', rx, ry, w, 2); }
    px(ctx, OUTLINE, 8, 13, 16, 14); px(ctx, '#6a4426', 9, 14, 14, 12); px(ctx, '#4a2e18', 18, 14, 5, 12); px(ctx, '#8a5e36', 10, 16, 1, 8);
    ellipse(ctx, OUTLINE, 16, 13, 9, 4.5); ellipse(ctx, '#c89a60', 16, 13, 8, 3.5);
    ctx.strokeStyle = '#9a6e40'; ctx.lineWidth = 1;
    for (const r of [5.5, 3]) { ctx.beginPath(); ctx.ellipse(16, 13, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke(); }
    px(ctx, '#7a4e2a', 15, 12, 2, 1);
    if (v === 1) { px(ctx, '#3f8a30', 6, 20, 2, 3); px(ctx, '#62b048', 5, 19, 2, 1); }
    if (v === 2) { circle(ctx, '#d8c8a8', 24, 22, 2); px(ctx, '#a03028', 23, 20, 3, 2); }
  });
}
function rubbleImage(v) {
  return tallCache('rubble' + v, 32, 32, (ctx) => {
    ellipse(ctx, 'rgba(0,0,0,.25)', 16, 26, 13, 4);
    const stones = [[8, 22, 5], [17, 24, 6], [24, 21, 4], [13, 18, 4], [21, 17, 3]];
    for (let i = 0; i < stones.length - (v === 2 ? 1 : 0); i++) {
      const [x, y, r] = stones[i];
      circle(ctx, OUTLINE, x, y, r + 1); circle(ctx, '#6a655e', x, y, r); circle(ctx, '#8a847b', x - r * 0.3, y - r * 0.3, r * 0.5);
    }
    for (let i = 0; i < 8; i++) px(ctx, '#57524c', 6 + hash(i, v, 90) * 20, 19 + hash(v, i, 91) * 8, 1, 1);
  });
}

export function drawTallProp(ctx, t, x, y, sx, sy, time) {
  if (mapTheme === 'interior' && drawInteriorProp(ctx, t, x, y, sx, sy, time)) return;
  const v = Math.floor(hash(x, y, 7) * 6);
  if (t === T.FENCE || t === T.GRAVE) { ctx.drawImage(furnitureImage(t, v), sx, sy - 20); return; }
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
  } else if (t === T.STUMP) {
    ctx.drawImage(stumpImage(v % 3), sx, sy);
  } else if (t === T.RUBBLE) {
    ctx.drawImage(rubbleImage(v % 3), sx, sy);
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
  pirate: { tunic: '#2a3a6a', hair: '#1a1008', skin: '#c08a60', pants: '#3a2a1a' },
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
    case 'pirate': {
      const step = Math.floor(ph / 2) % 3;
      humanoidRaw(ctx, x, y, MLOOKS.pirate, dir, step, { weapon: 'cutlass', armor: 'leather' });
      px(ctx, '#b02020', x + 9, y + 1, 14, 3); px(ctx, '#e0e0e0', x + 12, y + 2, 2, 1); px(ctx, '#e0e0e0', x + 18, y + 2, 2, 1);
      if (dir === 'down') { px(ctx, '#111', x + 12, y + 7, 4, 3); px(ctx, '#111', x + 10, y + 6, 12, 1); px(ctx, '#3a2010', x + 12, y + 11, 8, 2); }
      if (dir !== 'up') px(ctx, '#e0c040', x + (dir === 'left' ? 9 : 21), y + 8, 2, 2);
      break;
    }
    case 'boar': {
      const leg = Math.sin(ph * 2) > 0 ? 1 : 0;
      ctx.save(); if (dir === 'left') { ctx.translate(x * 2 + 32, 0); ctx.scale(-1, 1); }
      px(ctx, '#3a2a1e', x + 7 + leg, y + 22, 3, 7); px(ctx, '#3a2a1e', x + 20 - leg, y + 22, 3, 7);
      ellipse(ctx, '#6a4a30', x + 15, y + 19, 11, 7); ellipse(ctx, '#7e5a3a', x + 14, y + 17, 8, 4);
      for (let i = 0; i < 5; i++) px(ctx, '#3a2414', x + 8 + i * 3, y + 11 + (i % 2), 2, 3);
      px(ctx, '#4a3020', x + 10 - leg, y + 22, 3, 7); px(ctx, '#4a3020', x + 17 + leg, y + 22, 3, 7);
      px(ctx, '#6a4a30', x + 22, y + 13, 8, 9); px(ctx, '#c08a70', x + 28, y + 17, 4, 4); px(ctx, '#3a1a10', x + 30, y + 18, 1, 1);
      px(ctx, '#f0ead8', x + 27, y + 20, 2, 3); px(ctx, '#f0ead8', x + 27, y + 19, 1, 1);
      px(ctx, '#1a1a1a', x + 25, y + 15, 2, 2); px(ctx, '#4a3020', x + 22, y + 10, 3, 4);
      px(ctx, '#2a1a10', x + 3, y + 16, 3, 2);
      ctx.restore(); break;
    }
    case 'spider': {
      const k = Math.sin(ph * 3) * 1.5;
      ctx.strokeStyle = '#1e1a14'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
        const ly = y + 16 + i * 3, kk = i % 2 ? k : -k;
        ctx.beginPath(); ctx.moveTo(x + 16, ly); ctx.lineTo(x + 16 + sd * 9, ly - 6 + kk); ctx.lineTo(x + 16 + sd * 14, ly + 6 + kk); ctx.stroke();
      }
      ellipse(ctx, '#3a3a2a', x + 16, y + 23, 8, 6); ellipse(ctx, '#5a5a3a', x + 15, y + 21, 5, 3);
      px(ctx, '#9aff40', x + 14, y + 22, 4, 1); px(ctx, '#9aff40', x + 15, y + 25, 2, 1);
      circle(ctx, '#2a2a1e', x + 16, y + 15, 5);
      for (const [ex, ey] of [[13, 13], [18, 13], [14, 15], [17, 15]]) px(ctx, '#ff3030', x + ex, y + ey, 1, 1);
      px(ctx, '#d8d0b0', x + 14, y + 18, 1, 2); px(ctx, '#d8d0b0', x + 17, y + 18, 1, 2);
      break;
    }
    case 'wraith': {
      const f = Math.sin(ph / 2) * 2, yy = y + f;
      ctx.globalAlpha *= 0.85;
      ctx.fillStyle = '#5a6a8a'; ctx.beginPath(); ctx.moveTo(x + 8, yy + 10); ctx.lineTo(x + 24, yy + 10);
      for (let i = 0; i <= 4; i++) ctx.lineTo(x + 24 - i * 4, yy + 27 + (i % 2 ? -3 : 1) + Math.sin(ph + i) * 1.5);
      ctx.fill();
      ctx.fillStyle = '#8aa0c8'; ctx.beginPath(); ctx.moveTo(x + 10, yy + 10); ctx.lineTo(x + 18, yy + 10); ctx.lineTo(x + 14, yy + 25); ctx.fill();
      circle(ctx, '#5a6a8a', x + 16, yy + 8, 7); circle(ctx, '#1a1a2a', x + 16, yy + 9, 5);
      px(ctx, '#a0e0ff', x + 13, yy + 8, 2, 2); px(ctx, '#a0e0ff', x + 18, yy + 8, 2, 2);
      px(ctx, '#5a6a8a', x + 4, yy + 13 + f, 5, 3); px(ctx, '#5a6a8a', x + 23, yy + 13 - f, 5, 3);
      px(ctx, '#c8d0e0', x + 3, yy + 15 + f, 3, 2); px(ctx, '#c8d0e0', x + 26, yy + 15 - f, 3, 2);
      ctx.globalAlpha /= 0.85;
      break;
    }
    case 'wisp': {
      const f = Math.sin(ph / 1.5) * 3, yy = y + 12 + f;
      circle(ctx, 'rgba(120,255,180,0.25)', x + 16, yy, 9);
      circle(ctx, '#40c080', x + 16, yy, 6); circle(ctx, '#7dffb0', x + 15, yy - 1, 4); circle(ctx, '#e0fff0', x + 14, yy - 2, 2);
      for (let i = 0; i < 3; i++) px(ctx, '#7dffb0', x + 13 + i * 3 + Math.sin(ph + i) * 2, yy + 7 + i * 2, 2, 2);
      px(ctx, '#0a3020', x + 13, yy - 1, 2, 2); px(ctx, '#0a3020', x + 17, yy - 1, 2, 2);
      break;
    }
    case 'slimeking': scaled(1.9, () => {
      const s2 = Math.sin(ph) * 2;
      ctx.fillStyle = '#2e8a2e'; ctx.beginPath(); ctx.ellipse(x + 16, y + 28, 12 + s2 / 2, 16 - s2 / 2, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#48c040'; ctx.beginPath(); ctx.ellipse(x + 15, y + 27, 9 + s2 / 2, 13 - s2 / 2, 0, Math.PI, 0); ctx.fill();
      ellipse(ctx, '#b0ff98', x + 11, y + 18 - s2 / 2, 3, 2);
      px(ctx, '#123', x + 11, y + 20, 3, 4); px(ctx, '#123', x + 18, y + 20, 3, 4); px(ctx, '#fff', x + 11, y + 20, 1, 1); px(ctx, '#fff', x + 18, y + 20, 1, 1);
      px(ctx, '#123', x + 13, y + 25, 6, 1);
      const cy = y + 10 + s2 / 2;
      px(ctx, '#e0b030', x + 10, cy, 12, 3); px(ctx, '#e0b030', x + 10, cy - 3, 2, 3); px(ctx, '#e0b030', x + 15, cy - 4, 2, 4); px(ctx, '#e0b030', x + 20, cy - 3, 2, 3);
      px(ctx, '#ff3050', x + 15, cy + 1, 2, 1); px(ctx, '#fff3a0', x + 11, cy, 3, 1);
      circle(ctx, '#2e8a2e', x + 6, y + 27, 1.5); circle(ctx, '#2e8a2e', x + 26, y + 28, 1.2);
    }); break;
    case 'lich': scaled(1.5, () => {
      const f = Math.sin(ph / 2) * 1.5, yy = y + f;
      ctx.fillStyle = '#2a1040'; ctx.beginPath(); ctx.moveTo(x + 9, yy + 10); ctx.lineTo(x + 23, yy + 10); ctx.lineTo(x + 27, yy + 30); ctx.lineTo(x + 5, yy + 30); ctx.fill();
      ctx.fillStyle = '#4a1a6a'; ctx.beginPath(); ctx.moveTo(x + 11, yy + 10); ctx.lineTo(x + 18, yy + 10); ctx.lineTo(x + 16, yy + 30); ctx.lineTo(x + 8, yy + 30); ctx.fill();
      px(ctx, '#e0b030', x + 6, yy + 28, 20, 2); px(ctx, '#e0b030', x + 15, yy + 12, 2, 16);
      px(ctx, '#4a1a6a', x + 3, yy + 12, 6, 10); px(ctx, '#4a1a6a', x + 23, yy + 12, 6, 10);
      px(ctx, '#e8e4d8', x + 4, yy + 21, 3, 3); px(ctx, '#e8e4d8', x + 25, yy + 21, 3, 3);
      px(ctx, '#f4f0e6', x + 11, yy + 1, 10, 9); px(ctx, '#2a1040', x + 9, yy - 1, 14, 4); px(ctx, '#2a1040', x + 9, yy + 1, 2, 9); px(ctx, '#2a1040', x + 21, yy + 1, 2, 9);
      px(ctx, '#c070ff', x + 13, yy + 4, 2, 2); px(ctx, '#c070ff', x + 17, yy + 4, 2, 2); px(ctx, '#1a1010', x + 14, yy + 8, 4, 1);
      px(ctx, '#5a3a20', x + 27, yy - 2, 2, 26); circle(ctx, '#c070ff', x + 28, yy - 4, 3); px(ctx, '#fff', x + 27, yy - 5, 1, 1);
    }); break;
    case 'crabking': scaled(1.8, () => {
      const sc = Math.sin(ph * 2) * 2, open = Math.sin(ph) > 0.3 ? 2 : 0;
      for (let i = 0; i < 3; i++) { px(ctx, '#7a1a10', x + 4 - i, y + 20 + i * 2 + (i % 2 ? sc / 2 : 0), 5, 2); px(ctx, '#7a1a10', x + 24 + i, y + 20 + i * 2 - (i % 2 ? sc / 2 : 0), 5, 2); }
      ellipse(ctx, '#a02a1a', x + 16, y + 21, 11, 7); ellipse(ctx, '#c84a2a', x + 14, y + 19, 7, 4);
      for (const [bx, by] of [[11, 22], [19, 23], [15, 25]]) circle(ctx, '#d8d0b8', x + bx, y + by, 1.2);
      px(ctx, '#a02a1a', x + 1, y + 9 + sc / 2, 9, 8); px(ctx, '#a02a1a', x + 1, y + 7 - open + sc / 2, 4, 3);
      px(ctx, '#a02a1a', x + 22, y + 9 - sc / 2, 9, 8); px(ctx, '#a02a1a', x + 27, y + 7 - open - sc / 2, 4, 3);
      px(ctx, '#fff', x + 11, y + 11, 3, 3); px(ctx, '#fff', x + 18, y + 11, 3, 3); px(ctx, '#000', x + 12, y + 12, 1, 1); px(ctx, '#000', x + 19, y + 12, 1, 1);
      px(ctx, '#e0b030', x + 10, y + 6, 12, 2); px(ctx, '#e0b030', x + 10, y + 4, 2, 2); px(ctx, '#e0b030', x + 15, y + 3, 2, 3); px(ctx, '#e0b030', x + 20, y + 4, 2, 2);
    }); break;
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
    case 'minion': {
      monsterRaw(ctx, 'skeleton', x, y, dir, time, id);
      ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(90,255,120,0.32)'; ctx.fillRect(x - 8, y - 8, 48, 48);
      ctx.globalCompositeOperation = 'source-over';
      px(ctx, '#9aff60', x + 12, y + 5, 3, 3); px(ctx, '#9aff60', x + 17, y + 5, 3, 3);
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

// =====================================================================
// Heroes: class outfits and visible equipment
// =====================================================================
export const RARITY_COLOR = { common: '#e8e0d0', uncommon: '#5ee05e', rare: '#5aa8ff', epic: '#c070ff', legendary: '#ff9a2a' };
const MATC = {
  metal: ['#8a6a54', '#9aa0aa', '#c4cad4', '#e4e8f0', '#8ad8ec', '#7a90ff', '#efe4c8'],
  wood: ['#8a6238', '#a07a4a', '#6a4426', '#5a4a3a', '#c8d0e8', '#f0e8b0', '#3a2050'],
  grave: ['#8a6a54', '#9aa0aa', '#d8d0c0', '#6a7a6a', '#9ad0c0', '#c03050', '#60ff90'],
  gem: ['#c8e8ff', '#f0f0ff', '#b060ff', '#3a70ff', '#d0f0ff', '#ff9a30', '#a020ff'],
  holy: ['#8a6a4a', '#6a3a2a', '#d8a030', '#f0e0a0', '#fff6c0', '#ffffff', '#ffe060'],
  leather: ['#6a4a2a', '#8a5a30', '#5a3a22', '#6a5038', '#2e2840', '#1e1c2c', '#2e6a4a'],
  cloth: ['#c8bca0', '#7a6a8a', '#a03050', '#3a5ab0', '#6a2ab0', '#e8e0ff', '#2a1838'],
  ring: ['#c07a40', '#c89a50', '#d8dce4', '#ffd040', '#e8f0ff', '#8ad8ec', '#ff6040'],
};
const GEMC = ['#7af0ff', '#9ad0ff', '#c070ff', '#3a8aff', '#d0f8ff', '#ffb040', '#c040ff'];
const TYPE_MAT = { sword: 'metal', axe: 'metal', mace: 'metal', dagger: 'metal', staff: 'wood', scythe: 'grave', shield: 'metal', orb: 'gem', tome: 'holy', parry: 'metal',
  helm: 'metal', hood: 'leather', hat: 'cloth', plate: 'metal', leather: 'leather', cloth: 'cloth', ring: 'ring', crown: 'metal' };
export const matColor = (type, tier) => (MATC[TYPE_MAT[type] || 'metal'] || MATC.metal)[Math.max(0, Math.min(6, tier | 0))];
export function parseB(b) { if (!b) return null; const [type, t] = b.split(':'); return { type, tier: Number(t) || 0 }; }

// Default look of each class when nothing is worn in a slot
export const CLASS_STYLE = {
  knight:      { chest: 'plate', ct: 1, cape: '#2f5fb0', tabard: '#2f5fb0', head: null, accent: '#d8b040' },
  mage:        { chest: 'cloth', ct: 3, cape: null, head: 'hat', ht: 3, accent: '#ffd060' },
  crusader:    { chest: 'plate', ct: 3, cape: '#b02828', tabard: '#ece6d6', cross: '#c02020', head: null, accent: '#e8c050' },
  necromancer: { chest: 'cloth', ct: 6, cape: '#1a1424', head: 'hood', ht: 4, accent: '#7aff4a', eyes: '#9aff60' },
  rogue:       { chest: 'leather', ct: 5, cape: '#22202c', head: 'hood', ht: 5, mask: true, accent: '#c03030' },
  cleric:      { chest: 'cloth', ct: 0, cape: null, tabard: '#f4f0e4', head: null, circlet: true, accent: '#e8c050', sash: '#3a70d0' },
};

function heroRaw(ctx, x, y, o) {
  const L = typeof o.look === 'object' ? o.look : LOOKS[(o.look || 0) % LOOKS.length];
  const cs = CLASS_STYLE[o.cls] || CLASS_STYLE.knight;
  const g = o.g || {};
  const dir = o.dir || 'down', step = o.step || 0;
  const side = dir === 'left' || dir === 'right', back = dir === 'up', flip = dir === 'left';
  const bob = step ? 1 : 0;
  const W = parseB(g.w), O = parseB(g.o), H = parseB(g.h), C = parseB(g.c);
  const chestType = C ? C.type : cs.chest, chestTier = C ? C.tier : cs.ct;
  const body = matColor(chestType, chestTier);
  const bodyDk = shade(body, 0.68), bodyLt = shade(body, 1.25);
  const trim = g.cr === 'legendary' ? '#ffb040' : g.cr === 'epic' ? '#d090ff' : g.cr === 'rare' ? '#80c0ff' : (chestTier >= 3 ? cs.accent : shade(body, 0.55));
  const robe = chestType === 'cloth';
  const headType = H ? H.type : cs.head, headTier = H ? H.tier : cs.ht || 0;
  const cape = cs.cape && (chestTier >= 1 || !C) ? cs.cape : cs.cape;
  const Y = y - bob;
  const sx = (v) => (flip ? x + 31 - v : x + v); // mirror for left-facing
  const P = (c, xx, yy, w = 1, h = 1) => px(ctx, c, flip ? x + 32 - xx - w : x + xx, yy, w, h);

  // Cape behind (front/side views)
  if (cape && !back) {
    if (side) { P(shade(cape, 0.7), 8, Y + 13, 4, 12 + bob); P(cape, 9, Y + 13, 2, 11); }
    else { P(shade(cape, 0.6), 8, Y + 14, 16, 12); }
  }
  // Off-hand behind body in side view
  if (side && O) offhandAt(ctx, sx(9), Y + 19, O, g.or, flip, true);
  // Weapon behind when facing up
  if (back && W) weaponAt(ctx, x + 24, Y + 20, W, g.wr, false);

  // ----- legs / boots -----
  const la = step === 1 ? 2 : 0, lb = step === 2 ? 2 : 0;
  const pants = robe ? shade(body, 0.55) : chestType === 'plate' ? shade(body, 0.8) : L.pants;
  const boot = chestType === 'plate' ? shade(body, 0.62) : '#2a1a0e';
  if (side) {
    P(pants, 13 - la, y + 22, 3, 6); P(pants, 16 + lb, y + 22, 3, 6);
    P(boot, 12 - la, y + 26, 5, 4); P(boot, 16 + lb, y + 26, 5, 4);
    P(shade(boot, 1.6), 12 - la, y + 26, 5, 1);
  } else {
    px(ctx, pants, x + 11, y + 22 - la, 4, 6); px(ctx, pants, x + 17, y + 22 - lb, 4, 6);
    px(ctx, boot, x + 10, y + 26 - la, 5, 4); px(ctx, boot, x + 17, y + 26 - lb, 5, 4);
    px(ctx, shade(boot, 1.6), x + 10, y + 26 - la, 5, 1); px(ctx, shade(boot, 1.6), x + 17, y + 26 - lb, 5, 1);
  }

  // ----- torso -----
  const tx = side ? 10 : 8, tw = side ? 12 : 16;
  const torso = (c, xx, yy, w, h) => P(c, xx, yy, w, h);
  torso(body, tx, Y + 12, tw, 11);
  torso(bodyDk, tx + tw - 3, Y + 12, 3, 11);
  torso(bodyLt, tx + 1, Y + 12, 2, 9);
  if (robe) { // robe skirt over legs
    const sk = side ? [11, 10] : [9, 14];
    torso(body, sk[0], Y + 22, sk[1], 5 + bob - (step ? 1 : 0));
    torso(bodyDk, sk[0] + sk[1] - 3, Y + 22, 3, 5 + bob - (step ? 1 : 0));
    torso(trim, sk[0], Y + 26 + bob - (step ? 1 : 0), sk[1], 1);
    if (!side && !back) torso(trim, 15, Y + 13, 2, 14);
  }
  if (chestType === 'plate') {
    if (!side) { torso(shade(body, 1.35), tx + 3, Y + 14, 3, 5); torso(bodyDk, tx + 7, Y + 13, 2, 8); }
    // pauldrons
    if (side) { torso(bodyLt, 13, Y + 11, 7, 4); torso(trim, 13, Y + 14, 7, 1); }
    else { torso(bodyLt, 5, Y + 11, 6, 4); torso(bodyLt, 21, Y + 11, 6, 4); torso(trim, 5, Y + 14, 6, 1); torso(trim, 21, Y + 14, 6, 1); }
  } else if (chestType === 'leather') {
    if (!side && !back) { torso(shade(body, 0.55), tx + 2, Y + 13, 2, 9); torso(shade(body, 0.55), tx + 12, Y + 13, 2, 9); torso('#c8a060', tx + 5, Y + 15, 6, 1); }
    torso(bodyLt, side ? 13 : 6, Y + 12, side ? 6 : 20, 2);
  }
  // tabard (knight / crusader / cleric)
  if (cs.tabard && !side && !back && chestType !== 'leather') {
    torso(cs.tabard, 12, Y + 14, 8, 10); torso(shade(cs.tabard, 0.8), 18, Y + 14, 2, 10);
    if (cs.cross) { torso(cs.cross, 15, Y + 15, 2, 7); torso(cs.cross, 13, Y + 17, 6, 2); }
    else if (o.cls === 'knight') { torso('#e8c050', 14, Y + 17, 4, 3); }
    else torso('#e8c050', 15, Y + 16, 2, 5);
  }
  if (cs.sash && !back) torso(cs.sash, side ? 10 : 8, Y + 20, side ? 12 : 16, 2);
  // belt
  if (!robe || o.cls === 'necromancer') { torso('#3a2414', tx, Y + 20, tw, 2); if (!back) torso(trim === shade(body, 0.55) ? '#d8b040' : trim, tx + Math.floor(tw / 2) - 1, Y + 20, 2, 2); }

  // ----- arms -----
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  const sleeve = chestType === 'plate' ? bodyLt : body;
  const hand = chestType === 'plate' ? shade(body, 0.75) : L.skin;
  if (side) {
    P(shade(sleeve, 0.85), 14, Y + 14 + swing, 4, 7); P(hand, 14, Y + 21 + swing, 4, 2);
  } else {
    px(ctx, sleeve, x + 5, Y + 14 + swing, 3, 7); px(ctx, shade(sleeve, 0.75), x + 24, Y + 14 - swing, 3, 7);
    px(ctx, hand, x + 5, Y + 21 + swing, 3, 2); px(ctx, hand, x + 24, Y + 21 - swing, 3, 2);
  }

  // ----- head -----
  const hx = 9, hy = Y + 1;
  const hair = L.hair, skin = L.skin;
  const fullHelm = headType === 'helm';
  if (!fullHelm) {
    P(skin, hx + 1, hy + 2, 12, 10);
    P(shade(skin, 0.82), side ? hx + 1 : hx + 10, hy + 3, side ? 2 : 3, 9);
    P(hair, hx, hy, 14, 4);
    P(shade(hair, 1.35), hx + 3, hy, 5, 1);
    if (back) P(hair, hx, hy, 14, 12);
    else if (!side) {
      P(hair, hx, hy + 3, 2, 7); P(hair, hx + 12, hy + 3, 2, 7); P(hair, hx + 3, hy + 3, 5, 1);
      const eye = cs.eyes && headType === 'hood' ? cs.eyes : '#1a1a1a';
      P('#fff', hx + 3, hy + 6, 3, 3); P('#fff', hx + 8, hy + 6, 3, 3);
      P(eye, hx + 4, hy + 6, 2, 3); P(eye, hx + 8, hy + 6, 2, 3);
      P('#fff', hx + 4, hy + 6, 1, 1); P('#fff', hx + 8, hy + 6, 1, 1);
      P(shade(skin, 0.68), hx + 6, hy + 10, 2, 1);
      P('rgba(255,120,120,0.35)', hx + 2, hy + 9, 2, 1); P('rgba(255,120,120,0.35)', hx + 10, hy + 9, 2, 1);
    } else {
      P(hair, hx, hy + 2, 6, 9);
      P('#fff', hx + 9, hy + 6, 3, 3); P(cs.eyes && headType === 'hood' ? cs.eyes : '#1a1a1a', hx + 10, hy + 6, 2, 3);
      P(shade(skin, 0.75), hx + 13, hy + 8, 1, 2);
    }
    if (cs.mask && !back) P('#22202c', side ? hx + 7 : hx + 1, hy + 9, side ? 7 : 12, 3);
  }
  // headgear
  if (headType) {
    const hc = matColor(headType, headTier), hd = shade(hc, 0.65), hl = shade(hc, 1.3);
    if (fullHelm) {
      P(hc, hx, hy, 14, 12); P(hd, hx + 10, hy + 1, 4, 11); P(hl, hx + 2, hy + 1, 3, 8);
      if (!back) { if (side) P('#120d08', hx + 8, hy + 5, 6, 2); else { P('#120d08', hx + 2, hy + 5, 10, 2); P(hd, hx + 6, hy + 7, 2, 4); } }
      P(H?.tier >= 2 || !H ? (g.hr === 'legendary' ? '#ffb040' : '#e8c050') : hd, hx, hy + 11, 14, 1);
      if (headTier >= 3) { P(cs.cape || '#c02020', hx + 5, hy - 4, 4, 5); P(shade(cs.cape || '#c02020', 1.3), hx + 5, hy - 4, 2, 4); }
    } else if (headType === 'hood') {
      P(hc, hx - 1, hy - 1, 16, 5);
      if (back) P(hc, hx - 1, hy - 1, 16, 14);
      else if (side) { P(hc, hx - 1, hy - 1, 8, 13); P(hd, hx - 1, hy + 8, 6, 4); }
      else { P(hc, hx - 1, hy + 2, 3, 11); P(hc, hx + 12, hy + 2, 3, 11); P(hd, hx + 2, hy + 3, 10, 1); P(shade(hc, 0.5), hx + 2, hy + 4, 10, 1); }
      P(hl, hx + 2, hy - 1, 6, 1); P(hd, hx + 12, hy, 3, 4);
    } else if (headType === 'hat') {
      P(hc, hx - 3, hy + 1, 20, 3); P(hd, hx - 3, hy + 3, 20, 1);
      P(hc, hx + 2, hy - 5, 10, 6); P(hc, hx + 4, hy - 9, 6, 5); P(hc, side ? hx + (flip ? 2 : 8) : hx + 6, hy - 12, 4, 4);
      P(hl, hx + 3, hy - 5, 2, 6); P(hd, hx + 9, hy - 5, 3, 6);
      P(H?.tier >= 3 || !H ? cs.accent || '#ffd060' : hd, hx + 2, hy, 10, 1);
      if (headTier >= 4) P(GEMC[headTier], hx + 6, hy - 3, 2, 2);
    } else if (headType === 'crown') {
      P('#e0b030', hx, hy - 1, 14, 3); P('#ffe680', hx, hy - 1, 14, 1);
      for (const cx of [0, 6, 12]) { P('#e0b030', hx + cx, hy - 4, 2, 3); P('#fff3a0', hx + cx, hy - 4, 1, 1); }
      if (!back) P('#ff3050', hx + 6, hy, 2, 1);
    }
  } else if (cs.circlet) P('#e8c050', hx, hy + 3, 14, 1);

  // ----- weapon & offhand in hands -----
  if (side) {
    if (W) weaponAt(ctx, sx(16), Y + 22 + swing, W, g.wr, flip);
  } else if (!back) {
    if (W) weaponAt(ctx, x + 25, Y + 22 - swing, W, g.wr, false);
    if (O) offhandAt(ctx, x + 6, Y + 21 + swing, O, g.or, false, false);
  } else if (O) offhandAt(ctx, x + 6, Y + 19, O, g.or, true, false);
  // cape over the back when facing up
  if (cape && back) {
    px(ctx, cape, x + 8, Y + 12, 16, 15); px(ctx, shade(cape, 0.75), x + 20, Y + 12, 4, 15);
    px(ctx, shade(cape, 1.25), x + 9, Y + 12, 2, 13); px(ctx, shade(cape, 0.6), x + 8, Y + 26, 16, 1);
    if (o.cls === 'crusader') { px(ctx, '#f0e8d8', x + 15, Y + 15, 2, 7); px(ctx, '#f0e8d8', x + 13, Y + 17, 6, 2); }
  }
}

// Weapon held with the grip at (hx, hy); blade points up
function weaponAt(ctx, hx, hy, W, r, flip) {
  const c = matColor(W.type, W.tier), dk = shade(c, 0.6), lt = shade(c, 1.4), t = W.tier;
  const glow = r === 'legendary' ? '#ffb040' : r === 'epic' ? '#d090ff' : t >= 5 ? GEMC[t] : null;
  const s = flip ? -1 : 1;
  const P = (col, dx, dy, w = 1, h = 1) => px(ctx, col, s > 0 ? hx + dx : hx - dx - w + 1, hy + dy, w, h);
  if (glow) { ctx.globalAlpha = 0.18; P(glow, -2, -18, 6, 18); ctx.globalAlpha = 0.3; P(glow, -1, -17, 4, 16); ctx.globalAlpha = 1; }
  switch (W.type) {
    case 'sword': {
      const len = 12 + Math.min(4, t);
      P('#4a2e18', 0, 0, 2, 3); P(t >= 3 ? '#e8c050' : '#8a6a40', -2, -1, 6, 2);
      P(c, 0, -1 - len, 2 + (t >= 4 ? 1 : 0), len); P(lt, 0, -1 - len, 1, len - 1); P(c, 0, -2 - len, 1, 1);
      break;
    }
    case 'axe':
      P('#5a3a1e', 0, -13, 2, 16); P(c, 2, -13, 5, 6 + (t >= 3 ? 2 : 0)); P(lt, 6, -13, 1, 6 + (t >= 3 ? 2 : 0)); P(dk, 2, -8 + (t >= 3 ? 2 : 0), 5, 1);
      if (t >= 4) P(c, -3, -12, 3, 4);
      break;
    case 'mace':
      P('#5a3a1e', 0, -9, 2, 12); P(c, -2, -14, 6, 6); P(lt, -2, -14, 2, 5); P(dk, 2, -10, 2, 2);
      P(c, 0, -16, 2, 2); P(c, -3, -12, 1, 2); P(c, 4, -12, 1, 2);
      break;
    case 'dagger':
      P('#4a2e18', 0, 0, 2, 2); P('#8a6a40', -1, -1, 4, 1); P(c, 0, -8, 2, 7); P(lt, 0, -8, 1, 6);
      break;
    case 'staff': {
      const gem = GEMC[t];
      P(c, 0, -17, 2, 22); P(shade(c, 1.3), 0, -17, 1, 22);
      P(dk, -1, -19, 4, 2); P(gem, -1, -22, 4, 4); P('#fff', -1, -22, 1, 1);
      ctx.globalAlpha = 0.4; P(gem, -3, -24, 8, 8); ctx.globalAlpha = 1;
      break;
    }
    case 'scythe':
      P('#3a2a20', 0, -17, 2, 22); P(c, 2, -17, 9, 2); P(c, 8, -15, 3, 2); P(c, 10, -13, 2, 3); P(lt, 2, -17, 9, 1);
      if (t >= 4) { ctx.globalAlpha = 0.5; P(GEMC[t], 2, -18, 10, 1); ctx.globalAlpha = 1; }
      break;
  }
}

function offhandAt(ctx, hx, hy, O, r, back, side) {
  const c = matColor(O.type, O.tier), dk = shade(c, 0.6), lt = shade(c, 1.35), t = O.tier;
  switch (O.type) {
    case 'shield': {
      const x = hx - 4, y = hy - 9;
      if (back) { px(ctx, '#5a3a1e', x, y, 8, 11); px(ctx, dk, x, y, 8, 1); return; }
      px(ctx, dk, x, y, 9, 10); px(ctx, c, x + 1, y + 1, 7, 8); px(ctx, dk, x + 2, y + 10, 5, 1); px(ctx, dk, x + 3, y + 11, 3, 1);
      px(ctx, lt, x + 1, y + 1, 2, 7);
      const em = r === 'legendary' ? '#ffb040' : r === 'epic' ? '#c070ff' : t >= 3 ? '#e8c050' : '#b03030';
      px(ctx, em, x + 4, y + 2, 1, 7); px(ctx, em, x + 2, y + 4, 5, 1);
      break;
    }
    case 'orb': {
      const g = GEMC[t] || c;
      ctx.globalAlpha = 0.35; circle(ctx, g, hx + 1, hy - 7, 5); ctx.globalAlpha = 1;
      circle(ctx, c, hx + 1, hy - 7, 3); px(ctx, '#fff', hx - 1, hy - 9, 1, 1);
      break;
    }
    case 'tome':
      px(ctx, c, hx - 2, hy - 6, 6, 7); px(ctx, dk, hx - 2, hy - 6, 1, 7); px(ctx, '#f0e8d0', hx + 3, hy - 5, 1, 5); px(ctx, '#e8c050', hx, hy - 4, 2, 2);
      break;
    case 'parry':
      if (back) return;
      px(ctx, '#4a2e18', hx, hy, 2, 2); px(ctx, c, hx, hy - 6, 2, 6); px(ctx, lt, hx, hy - 6, 1, 5); px(ctx, '#8a6a40', hx - 1, hy - 1, 4, 1);
      break;
  }
}

export function drawHeroFlat(ctx, x, y, o) { heroRaw(ctx, x, y, o); }
export function drawHero(ctx, x, y, o) {
  outlined(ctx, x, y, (c, ox, oy) => heroRaw(c, ox, oy, o), o.flash || 0);
}

// ---------- item icons (32x32) ----------
const GOOD_COLOR = { potion: '#e04848', bigpotion: '#c02040', elixir: '#c040ff', manapot: '#3a7aff', bigmana: '#2040c0' };
function bottle(ctx, x, y, col, big) {
  px(ctx, '#8a6238', x + 13, y + 3, 6, 3); px(ctx, '#d8d8e0', x + 14, y + 6, 4, 4);
  circle(ctx, '#d8d8e0', x + 16, y + 18, big ? 10 : 8);
  circle(ctx, col, x + 16, y + 19, big ? 8.5 : 6.5);
  px(ctx, '#fff', x + (big ? 10 : 12), y + 14, 2, 3);
}
function gearIconRaw(ctx, type, tier, x, y) {
  const c = matColor(type, tier), dk = shade(c, 0.6), lt = shade(c, 1.4), gem = GEMC[tier];
  const rot = (fn) => { ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(Math.PI / 4); fn(); ctx.restore(); };
  switch (type) {
    case 'sword': rot(() => { px(ctx, c, -2, -15, 4, 20); px(ctx, lt, -2, -15, 1, 19); px(ctx, tier >= 3 ? '#e8c050' : '#8a6a40', -6, 5, 12, 3); px(ctx, '#5a3a1e', -1, 8, 3, 6); px(ctx, c, -1, -17, 2, 2); }); break;
    case 'dagger': rot(() => { px(ctx, c, -2, -9, 4, 13); px(ctx, lt, -2, -9, 1, 12); px(ctx, '#8a6a40', -5, 4, 10, 2); px(ctx, '#5a3a1e', -1, 6, 3, 6); }); break;
    case 'axe': rot(() => { px(ctx, '#5a3a1e', -1, -14, 3, 28); px(ctx, c, 2, -14, 9, 11); px(ctx, lt, 10, -14, 1, 11); px(ctx, dk, 2, -4, 9, 1); if (tier >= 3) px(ctx, c, -9, -13, 8, 7); }); break;
    case 'mace': rot(() => { px(ctx, '#5a3a1e', -1, -4, 3, 18); px(ctx, c, -5, -14, 10, 10); px(ctx, lt, -5, -14, 3, 9); px(ctx, c, -1, -17, 2, 3); px(ctx, c, -8, -10, 3, 2); px(ctx, c, 5, -10, 3, 2); }); break;
    case 'staff': rot(() => { px(ctx, c, -1, -10, 3, 26); px(ctx, dk, -3, -12, 7, 2); circle(ctx, gem, 0.5, -15, 4); px(ctx, '#fff', -2, -17, 1, 1); }); break;
    case 'scythe': rot(() => { px(ctx, '#3a2a20', -1, -14, 3, 30); px(ctx, c, 2, -14, 12, 3); px(ctx, c, 11, -11, 3, 4); px(ctx, lt, 2, -14, 12, 1); }); break;
    case 'shield':
      px(ctx, dk, x + 6, y + 4, 20, 20); px(ctx, c, x + 8, y + 6, 16, 16); px(ctx, dk, x + 9, y + 24, 14, 2); px(ctx, dk, x + 12, y + 26, 8, 2);
      px(ctx, lt, x + 8, y + 6, 3, 14); px(ctx, tier >= 3 ? '#e8c050' : '#b03030', x + 15, y + 8, 2, 14); px(ctx, tier >= 3 ? '#e8c050' : '#b03030', x + 10, y + 12, 12, 2); break;
    case 'orb':
      circle(ctx, shade(gem, 0.6), x + 16, y + 15, 10); circle(ctx, gem, x + 16, y + 14, 8); px(ctx, '#fff', x + 12, y + 9, 3, 3); px(ctx, '#8a6a40', x + 10, y + 24, 12, 4); break;
    case 'tome':
      px(ctx, c, x + 7, y + 5, 18, 22); px(ctx, dk, x + 7, y + 5, 3, 22); px(ctx, '#f0e8d0', x + 24, y + 7, 2, 18); px(ctx, '#e8c050', x + 13, y + 11, 6, 6); px(ctx, lt, x + 11, y + 6, 12, 1); break;
    case 'parry': rot(() => { px(ctx, c, -2, -10, 4, 14); px(ctx, lt, -2, -10, 1, 13); px(ctx, '#8a6a40', -6, 4, 12, 2); px(ctx, '#8a6a40', -6, 2, 2, 3); px(ctx, '#5a3a1e', -1, 6, 3, 6); }); break;
    case 'helm':
      px(ctx, c, x + 7, y + 6, 18, 18); px(ctx, dk, x + 20, y + 7, 5, 17); px(ctx, lt, x + 9, y + 7, 3, 12); px(ctx, '#120d08', x + 10, y + 13, 12, 3); px(ctx, dk, x + 15, y + 16, 2, 6);
      if (tier >= 3) { px(ctx, '#c02020', x + 13, y + 1, 6, 6); } break;
    case 'hood':
      px(ctx, c, x + 6, y + 5, 20, 21); px(ctx, '#120d08', x + 10, y + 11, 12, 12); px(ctx, dk, x + 21, y + 6, 5, 20); px(ctx, lt, x + 8, y + 5, 8, 2); break;
    case 'hat':
      px(ctx, c, x + 3, y + 21, 26, 4); px(ctx, c, x + 9, y + 13, 14, 8); px(ctx, c, x + 12, y + 7, 8, 6); px(ctx, c, x + 16, y + 3, 5, 5); px(ctx, dk, x + 3, y + 24, 26, 1);
      px(ctx, '#ffd060', x + 9, y + 19, 14, 2); px(ctx, lt, x + 10, y + 13, 2, 8); break;
    case 'crown':
      px(ctx, '#e0b030', x + 6, y + 14, 20, 8); px(ctx, '#ffe680', x + 6, y + 14, 20, 2);
      for (const cx of [6, 14, 22]) px(ctx, '#e0b030', x + cx, y + 8, 4, 6);
      px(ctx, '#ff3050', x + 14, y + 16, 4, 4); px(ctx, '#40c0ff', x + 8, y + 17, 2, 2); px(ctx, '#40c0ff', x + 22, y + 17, 2, 2); break;
    case 'plate': case 'leather': case 'cloth': {
      const long = type === 'cloth';
      px(ctx, c, x + 8, y + 7, 16, long ? 21 : 18); px(ctx, c, x + 3, y + 7, 5, 10); px(ctx, c, x + 24, y + 7, 5, 10);
      px(ctx, dk, x + 20, y + 7, 4, long ? 21 : 18); px(ctx, '#0006', x + 13, y + 7, 6, 4); px(ctx, lt, x + 9, y + 8, 2, 12);
      if (type === 'plate') { px(ctx, lt, x + 2, y + 6, 7, 4); px(ctx, lt, x + 23, y + 6, 7, 4); px(ctx, dk, x + 15, y + 11, 2, 12); }
      if (type === 'leather') { px(ctx, shade(c, 0.5), x + 11, y + 10, 2, 14); px(ctx, '#c8a060', x + 8, y + 19, 16, 2); }
      if (type === 'cloth') { px(ctx, '#ffd060', x + 15, y + 11, 2, 17); px(ctx, '#ffd060', x + 8, y + 27, 16, 1); }
      break;
    }
    case 'ring':
      ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x + 16, y + 19, 8, 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = lt; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x + 16, y + 19, 8, 7, 0, Math.PI, Math.PI * 1.6); ctx.stroke();
      px(ctx, gem, x + 13, y + 7, 6, 6); px(ctx, '#fff', x + 14, y + 8, 2, 2); break;
  }
}
// Gathered resources
function logIcon(bark, core) {
  return (ctx, x, y) => {
    ctx.save(); ctx.translate(x + 16, y + 17); ctx.rotate(-0.45);
    px(ctx, bark, -12, -5, 22, 10); px(ctx, shade(bark, 0.7), -12, 2, 22, 3); px(ctx, shade(bark, 1.3), -10, -4, 16, 1);
    ellipse(ctx, shade(bark, 0.8), 10, 0, 4, 5.5); ellipse(ctx, core, 10, 0, 3, 4.5); ellipse(ctx, shade(core, 0.75), 10, 0, 1.5, 2.2);
    px(ctx, shade(bark, 0.6), -6, -2, 4, 1); px(ctx, shade(bark, 0.6), 0, 1, 5, 1);
    ctx.restore();
  };
}
function oreIcon(speck) {
  return (ctx, x, y) => {
    ctx.fillStyle = '#5e5a55'; ctx.beginPath(); ctx.moveTo(x + 5, y + 25); ctx.lineTo(x + 7, y + 11); ctx.lineTo(x + 15, y + 6); ctx.lineTo(x + 25, y + 9); ctx.lineTo(x + 28, y + 21); ctx.lineTo(x + 22, y + 27); ctx.fill();
    ctx.fillStyle = '#7d776f'; ctx.beginPath(); ctx.moveTo(x + 8, y + 12); ctx.lineTo(x + 15, y + 7); ctx.lineTo(x + 24, y + 10); ctx.lineTo(x + 17, y + 16); ctx.fill();
    for (const [sx, sy, w] of [[11, 14, 3], [18, 18, 4], [13, 21, 2], [22, 13, 2], [9, 19, 2]]) { px(ctx, shade(speck, 0.6), x + sx, y + sy + 1, w, 2); px(ctx, speck, x + sx, y + sy, w, 2); }
    px(ctx, '#fff', x + 18, y + 18, 1, 1);
  };
}
function fishIcon(body, belly, cooked) {
  return (ctx, x, y) => {
    if (cooked) { ellipse(ctx, '#d8d0c0', x + 16, y + 22, 14, 5); ellipse(ctx, '#f0ead8', x + 16, y + 21, 13, 4); }
    const yy = cooked ? y - 2 : y;
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(x + 3, yy + 11); ctx.lineTo(x + 8, yy + 17); ctx.lineTo(x + 3, yy + 23); ctx.fill();
    ellipse(ctx, body, x + 17, yy + 17, 11, 6); ellipse(ctx, belly, x + 18, yy + 19, 9, 3);
    px(ctx, shade(body, 0.7), x + 14, yy + 11, 6, 2);
    if (cooked) for (const gx of [12, 17, 22]) px(ctx, '#3a2010', x + gx, yy + 13, 1, 8);
    circle(ctx, '#fff', x + 24, yy + 15, 1.6); px(ctx, '#000', x + 24, yy + 15, 1, 1);
  };
}
function trophyIcon(shape, main, hi) {
  return (ctx, x, y) => {
    ellipse(ctx, 'rgba(0,0,0,0.25)', x + 16, y + 27, 10, 3);
    if (shape === 'orb') { circle(ctx, shade(main, 0.6), x + 16, y + 16, 10); circle(ctx, main, x + 16, y + 15, 9); circle(ctx, hi, x + 12, y + 11, 3); px(ctx, '#fff', x + 11, y + 10, 2, 2); }
    else if (shape === 'claw') {
      ctx.fillStyle = shade(main, 0.6); ctx.beginPath(); ctx.moveTo(x + 6, y + 27); ctx.quadraticCurveTo(x + 4, y + 8, x + 22, y + 4); ctx.lineTo(x + 26, y + 9); ctx.quadraticCurveTo(x + 14, y + 12, x + 14, y + 27); ctx.fill();
      ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(x + 8, y + 25); ctx.quadraticCurveTo(x + 7, y + 10, x + 22, y + 6); ctx.lineTo(x + 23, y + 9); ctx.quadraticCurveTo(x + 13, y + 12, x + 12, y + 25); ctx.fill();
      px(ctx, hi, x + 10, y + 13, 2, 6);
    } else if (shape === 'jaw') {
      px(ctx, shade(main, 0.6), x + 5, y + 14, 22, 10); px(ctx, main, x + 6, y + 13, 20, 9); px(ctx, '#2a2420', x + 9, y + 13, 14, 4);
      for (let i = 0; i < 6; i++) px(ctx, hi, x + 9 + i * 2.4, y + 12, 1.6, 3);
    } else if (shape === 'jar') {
      px(ctx, shade(main, 0.5), x + 12, y + 4, 8, 4); ellipse(ctx, shade(main, 0.7), x + 16, y + 18, 9, 10); ellipse(ctx, main, x + 16, y + 17, 8, 9);
      ellipse(ctx, hi, x + 16, y + 18, 4, 5); px(ctx, '#1a1020', x + 18, y + 10, 1, 7); px(ctx, '#1a1020', x + 19, y + 16, 1, 5);
    } else if (shape === 'fang') {
      ctx.fillStyle = shade(main, 0.65); ctx.beginPath(); ctx.moveTo(x + 10, y + 5); ctx.lineTo(x + 22, y + 5); ctx.lineTo(x + 17, y + 28); ctx.fill();
      ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(x + 11, y + 5); ctx.lineTo(x + 19, y + 5); ctx.lineTo(x + 16, y + 26); ctx.fill();
      px(ctx, hi, x + 13, y + 7, 2, 10);
    }
  };
}
const GOOD_ART = {
  gloopcore: trophyIcon('orb', '#5ad85a', '#d8ffc8'), drownedpearl: trophyIcon('orb', '#2a2838', '#9a90c0'),
  pincertip: trophyIcon('claw', '#d84a2a', '#ffb090'), bonejaw: trophyIcon('jaw', '#e8dcc0', '#fffaf0'),
  phylactery: trophyIcon('jar', '#6a4a9a', '#c8a0ff'), frostfangt: trophyIcon('fang', '#bfe8ff', '#ffffff'),
  log: logIcon('#7a5030', '#e0b878'), oldlog: logIcon('#5a4a3a', '#b8a080'), palmlog: logIcon('#9a7448', '#f0d8a0'),
  boglog: logIcon('#3a4228', '#a8a070'), frostlog: logIcon('#4a5a6a', '#d8ecff'),
  copper: oreIcon('#e07838'), iron: oreIcon('#c8b0a0'), silver: oreIcon('#e8eef8'), goldore: oreIcon('#ffd040'), mithril: oreIcon('#60e0ff'),
  gem: (ctx, x, y) => {
    ctx.fillStyle = '#c02060'; ctx.beginPath(); ctx.moveTo(x + 16, y + 4); ctx.lineTo(x + 27, y + 13); ctx.lineTo(x + 16, y + 28); ctx.lineTo(x + 5, y + 13); ctx.fill();
    ctx.fillStyle = '#ff5090'; ctx.beginPath(); ctx.moveTo(x + 16, y + 4); ctx.lineTo(x + 22, y + 13); ctx.lineTo(x + 16, y + 26); ctx.lineTo(x + 10, y + 13); ctx.fill();
    px(ctx, '#ffd0e0', x + 8, y + 12, 16, 2); px(ctx, '#fff', x + 13, y + 8, 2, 3);
  },
  trout: fishIcon('#7a8a5a', '#e0d0a8'), mackerel: fishIcon('#3a6a9a', '#d8e4f0'), eel: fishIcon('#3a4a2a', '#8a9a60'), icefish: fishIcon('#8ac8f0', '#f0faff'),
  ctrout: fishIcon('#a8702a', '#e8b060', true), cmackerel: fishIcon('#8a5a2a', '#d8a050', true), ceel: fishIcon('#6a4a20', '#b88a40', true), cicefish: fishIcon('#c08a40', '#f0c880', true),
  burnt: fishIcon('#2a2420', '#3a3430', true),
};
// kind: goods key, 'gold', or { b, r } equipment
export function drawIcon(ctx, item, x = 0, y = 0) {
  outlined(ctx, x, y, (c, ox, oy) => {
    if (!item) return;
    if (typeof item === 'string') {
      if (item === 'gold') return itemRaw(c, 'gold', ox, oy);
      if (item === 'elixir') return itemRaw(c, 'elixir', ox, oy);
      if (GOOD_ART[item]) return GOOD_ART[item](c, ox, oy);
      return bottle(c, ox, oy, GOOD_COLOR[item] || '#e04848', item === 'bigpotion' || item === 'bigmana');
    }
    const b = parseB(item.b);
    if (b) gearIconRaw(c, b.type, b.tier, ox, oy);
  });
}

// ---------- spell icons ----------
const SPELL_GLYPH = {
  cleave: 'sword', shieldbash: 'shield', warcry: 'horn', secondwind: 'heart', unbreakable: 'shield',
  fireball: 'flame', frostnova: 'flake', blink: 'star', meteor: 'meteor', inferno: 'flame', arcanesurge: 'star',
  holystrike: 'sword', judgement: 'hammer', consecrate: 'sun', divineshield: 'shield', wrath: 'wings',
  shadowbolt: 'orb', curse: 'skull', drainlife: 'heart', raise: 'skull', plague: 'skull', army: 'skull',
  backstab: 'dagger', poisonblade: 'drop', shadowstep: 'step', evasion: 'cloak', deathmark: 'mark',
  smite: 'sun', heal: 'cross', renew: 'leaf', holynova: 'sun', hymn: 'wings',
};
export function drawSpellIcon(ctx, id, color, S = 32) {
  ctx.save(); ctx.scale(S / 32, S / 32);
  const g = ctx.createRadialGradient(16, 12, 2, 16, 16, 22);
  g.addColorStop(0, shade(color.length === 7 ? color : '#888888', 0.75)); g.addColorStop(1, '#0c0810');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  const c = color, lt = '#ffffff', P = (col, a, b, w = 1, h = 1) => px(ctx, col, a, b, w, h);
  ctx.shadowColor = c; ctx.shadowBlur = 6;
  const GLYPHS = ['sword', 'dagger', 'shield', 'horn', 'heart', 'flame', 'meteor', 'flake', 'star', 'hammer', 'sun', 'wings', 'orb', 'skull', 'drop', 'step', 'cloak', 'mark', 'cross', 'leaf'];
  switch (SPELL_GLYPH[id] || (GLYPHS.includes(id) ? id : 'orb')) {
    case 'sword': ctx.save(); ctx.translate(16, 16); ctx.rotate(Math.PI / 4); P(lt, -2, -13, 4, 18); P(c, -6, 5, 12, 3); P('#8a6a40', -1, 8, 3, 5); ctx.restore(); break;
    case 'dagger': ctx.save(); ctx.translate(16, 16); ctx.rotate(-Math.PI / 4); P(lt, -2, -10, 4, 13); P(c, -5, 3, 10, 2); P('#5a3a1e', -1, 5, 3, 5); ctx.restore(); P(c, 6, 22, 3, 3); P(c, 22, 6, 3, 3); break;
    case 'shield': P('#c8ccd4', 8, 6, 16, 14); P('#c8ccd4', 10, 20, 12, 3); P('#c8ccd4', 13, 23, 6, 3); P(c, 15, 8, 2, 14); P(c, 10, 12, 12, 2); break;
    case 'horn': P(c, 6, 14, 4, 6); P(c, 10, 12, 6, 10); P(c, 16, 10, 6, 14); P(lt, 22, 8, 4, 18); P('#fff8', 26, 12, 3, 2); P('#fff8', 26, 18, 3, 2); break;
    case 'heart': circle(ctx, c, 12, 13, 5); circle(ctx, c, 20, 13, 5); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(7, 15); ctx.lineTo(16, 26); ctx.lineTo(25, 15); ctx.fill(); P(lt, 10, 10, 2, 2); break;
    case 'flame': ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(16, 3); ctx.quadraticCurveTo(28, 16, 22, 26); ctx.lineTo(10, 26); ctx.quadraticCurveTo(4, 16, 16, 3); ctx.fill();
      ctx.fillStyle = '#ffe080'; ctx.beginPath(); ctx.moveTo(16, 12); ctx.quadraticCurveTo(22, 20, 19, 26); ctx.lineTo(13, 26); ctx.quadraticCurveTo(10, 20, 16, 12); ctx.fill(); break;
    case 'meteor': circle(ctx, c, 20, 20, 6); P('#ffe080', 18, 17, 3, 3); ctx.strokeStyle = c; ctx.lineWidth = 2; for (const o of [0, 4, -4]) { ctx.beginPath(); ctx.moveTo(15 + o, 15 - o); ctx.lineTo(5 + o, 5 - o); ctx.stroke(); } break;
    case 'flake': ctx.strokeStyle = lt; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); const a = (i * Math.PI) / 3; ctx.moveTo(16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11); ctx.lineTo(16 - Math.cos(a) * 11, 16 - Math.sin(a) * 11); ctx.stroke(); } circle(ctx, c, 16, 16, 3); break;
    case 'star': ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = (i * Math.PI) / 5 - Math.PI / 2; ctx.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } ctx.fill(); circle(ctx, lt, 16, 16, 2); break;
    case 'hammer': P('#8a6a40', 15, 12, 3, 16); P(c, 8, 5, 16, 8); P(lt, 8, 5, 16, 2); break;
    case 'sun': circle(ctx, c, 16, 16, 6); ctx.strokeStyle = c; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(16 + Math.cos(a) * 9, 16 + Math.sin(a) * 9); ctx.lineTo(16 + Math.cos(a) * 14, 16 + Math.sin(a) * 14); ctx.stroke(); } circle(ctx, lt, 16, 16, 3); break;
    case 'wings': ctx.fillStyle = c; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(16, 18); ctx.quadraticCurveTo(16 + s * 16, 2, 16 + s * 14, 22); ctx.quadraticCurveTo(16 + s * 8, 16, 16, 22); ctx.fill(); } circle(ctx, lt, 16, 14, 3); break;
    case 'orb': circle(ctx, c, 16, 16, 9); circle(ctx, '#1a0a2a', 16, 16, 5); circle(ctx, c, 16, 16, 2); P(lt, 11, 10, 2, 2); break;
    case 'skull': circle(ctx, '#e8e4d8', 16, 14, 9); P('#e8e4d8', 11, 19, 10, 6); P('#1a1010', 11, 12, 4, 4); P('#1a1010', 17, 12, 4, 4); P(c, 12, 13, 2, 2); P(c, 18, 13, 2, 2); P('#1a1010', 13, 21, 1, 3); P('#1a1010', 16, 21, 1, 3); P('#1a1010', 19, 21, 1, 3); break;
    case 'drop': ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(16, 4); ctx.quadraticCurveTo(27, 20, 16, 27); ctx.quadraticCurveTo(5, 20, 16, 4); ctx.fill(); P(lt, 12, 16, 2, 4); break;
    case 'step': for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.4 + i * 0.3; P(c, 6 + i * 7, 10 + i * 2, 5, 12); P(c, 7 + i * 7, 6 + i * 2, 3, 4); } ctx.globalAlpha = 1; break;
    case 'cloak': ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(16, 4); ctx.lineTo(26, 27); ctx.lineTo(6, 27); ctx.fill(); P('#120d08', 13, 9, 6, 6); P(lt, 14, 11, 1, 1); P(lt, 17, 11, 1, 1); break;
    case 'mark': ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(16, 16, 10, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(26, 26); ctx.moveTo(26, 6); ctx.lineTo(6, 26); ctx.stroke(); break;
    case 'cross': P(c, 13, 5, 6, 22); P(c, 6, 12, 20, 6); P(lt, 14, 6, 2, 20); break;
    case 'leaf': ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(6, 26); ctx.quadraticCurveTo(6, 6, 26, 6); ctx.quadraticCurveTo(26, 26, 6, 26); ctx.fill(); ctx.strokeStyle = '#1a4a20'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(6, 26); ctx.lineTo(22, 10); ctx.stroke(); break;
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, 31, 31);
  ctx.restore();
}
