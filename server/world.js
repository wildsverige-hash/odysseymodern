// World generation: deterministic maps for "Wildmark".
// Tile ids are shared with the client (see client/art.js).
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
  LANTERN: 20, BARREL: 21, CRATE: 22, TORCH: 23,
  SNOW: 24, SNOW_TREE: 25, ICE: 26, SWAMP: 27, MURK: 28, REEDS: 29, SWAMP_TREE: 30,
  RUIN_FLOOR: 31, RUIN_WALL: 32, PALM: 33, CHEST: 34, SIGN: 35, STUMP: 36, RUBBLE: 37,
};

export const BLOCKING = new Set([
  T.WATER, T.TREE, T.WALL, T.ROCK, T.CAVE_WALL, T.WELL, T.FIRE, T.ROOF, T.DEAD_TREE,
  T.LANTERN, T.BARREL, T.CRATE, T.TORCH,
  T.SNOW_TREE, T.MURK, T.SWAMP_TREE, T.RUIN_WALL, T.PALM, T.CHEST, T.SIGN, T.STUMP, T.RUBBLE,
]);

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise in [0, 1]
function lattice(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, scale, seed) {
  const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy);
  const sx = fx - x0, sy = fy - y0, u = sx * sx * (3 - 2 * sx), v = sy * sy * (3 - 2 * sy);
  const a = lattice(x0, y0, seed), b = lattice(x0 + 1, y0, seed), c = lattice(x0, y0 + 1, seed), d = lattice(x0 + 1, y0 + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, seed) => 0.6 * noise(x, y, 14, seed) + 0.3 * noise(x, y, 6, seed + 1) + 0.1 * noise(x, y, 3, seed + 2);

function makeMap(id, name, w, h, fill) {
  return {
    id, name, w, h, tiles: new Array(w * h).fill(fill), portals: [], spawns: [], npcs: [], buildings: [],
    safe: [], respawns: [], regions: [], signs: [], chests: [], theme: id,
  };
}
const set = (m, x, y, t) => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = t; };
const get = (m, x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.tiles[y * m.w + x] : -1);
function rect(m, x0, y0, w, h, t) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(m, x, y, t); }

function house(m, x, y, w, h, style) {
  m.buildings.push({ x, y, w, h, style });
  rect(m, x, y, w, h - 1, T.ROOF);
  rect(m, x, y + h - 1, w, 1, T.WALL);
  set(m, x + Math.floor(w / 2), y + h - 1, T.DOOR);
}

const GROUND = { meadow: T.GRASS, woods: T.GRASS, ruins: T.GRASS, swamp: T.SWAMP, snow: T.SNOW, coast: T.SAND };

// Roads: polyline of straight segments, two tiles wide
function road(m, pts, biomeAt) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(ax + ((bx - ax) * s) / steps), y = Math.round(ay + ((by - ay) * s) / steps);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const t = get(m, x + dx, y + dy);
        if (t === T.WATER || t === T.ICE || t === T.MURK) set(m, x + dx, y + dy, T.BRIDGE);
        else if (t !== T.BRIDGE) set(m, x + dx, y + dy, biomeAt(x + dx, y + dy) === 'coast' ? T.SAND : T.DIRT);
      }
    }
  }
}

function clearing(m, cx, cy, r, ground) {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 1) set(m, x, y, ground);
  }
}

function buildOverworld() {
  const W = 160, H = 128;
  const m = makeMap('overworld', 'Wildmark', W, H, T.GRASS);
  const r = rng(1337);

  const biomeAt = (x, y) => {
    const j = (fbm(x, y, 7) - 0.5) * 14;
    if (x + j > 141) return 'coast';
    if (y + j < 42 && x + j > 106) return 'snow';
    if (y - j > 90 && x + j < 58) return 'swamp';
    if (y + j < 40) return 'woods';
    if (x + j < 44 && y > 44 && y < 90) return 'ruins';
    return 'meadow';
  };

  // ---- Biomes ----
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const b = biomeAt(x, y), v = r(), n = fbm(x, y, 11), n2 = noise(x, y, 6, 21);
    let t = GROUND[b];
    if (b === 'meadow') {
      const forest = n > 0.62;
      if (v < (forest ? 0.45 : 0.05)) t = T.TREE;
      else if (v < 0.08) t = T.FLOWERS;
      else if (v < 0.095) t = T.BUSH;
      else if (v < 0.099) t = T.ROCK;
      else if (v < 0.102) t = T.DEAD_TREE;
    } else if (b === 'woods') {
      const dense = n > 0.42;
      if (v < (dense ? 0.42 : 0.08)) t = T.TREE;
      else if (v < 0.5 && dense) t = T.BUSH;
      else if (v < 0.12) t = T.FLOWERS;
      else if (v < 0.13) t = T.ROCK;
    } else if (b === 'ruins') {
      if (n2 > 0.55) t = v < 0.1 ? T.RUIN_WALL : T.RUIN_FLOOR;
      else if (v < 0.04) t = T.DEAD_TREE;
      else if (v < 0.08) t = T.TREE;
      else if (v < 0.1) t = T.ROCK;
    } else if (b === 'swamp') {
      if (n2 > 0.63) t = T.MURK;
      else if (v < 0.12) t = T.SWAMP_TREE;
      else if (v < 0.22) t = T.REEDS;
      else if (v < 0.25) t = T.DEAD_TREE;
    } else if (b === 'snow') {
      if (n2 > 0.7) t = T.ICE;
      else if (v < (n > 0.5 ? 0.3 : 0.1)) t = T.SNOW_TREE;
    } else if (b === 'coast') {
      const j = (noise(x, y, 9, 33) - 0.5) * 6;
      if (x + j > 148) t = T.WATER;
      else if (v < 0.05) t = T.PALM;
      else if (v < 0.06) t = T.ROCK;
    }
    set(m, x, y, t);
  }

  // ---- River from the northern woods down into the bog ----
  for (let y = 0; y < H; y++) {
    const cx = 62 + Math.round(Math.sin(y / 9) * 2 + Math.sin(y / 23) * 3);
    for (let x = cx - 1; x <= cx + 1; x++) set(m, x, y, biomeAt(x, y) === 'swamp' ? T.MURK : T.WATER);
  }

  // ---- Border: dense trees, and open sea in the east ----
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x > 1 && y > 1 && x < W - 2 && y < H - 2) continue;
    const b = biomeAt(x, y);
    if (b === 'coast') { set(m, x, y, x >= W - 2 || get(m, x, y) === T.WATER ? T.WATER : T.PALM); continue; }
    set(m, x, y, b === 'snow' ? T.SNOW_TREE : b === 'swamp' ? T.SWAMP_TREE : T.TREE);
  }

  // ---- Roads ----
  road(m, [[79, 50], [79, 34], [95, 34], [95, 17]], biomeAt);            // north to Bone Hollow
  road(m, [[95, 34], [116, 34], [116, 24], [124, 24]], biomeAt);         // to Frostpeak camp
  road(m, [[90, 64], [112, 64], [112, 91], [122, 91]], biomeAt);         // east to Saltmere
  road(m, [[69, 64], [40, 64], [40, 90], [46, 90]], biomeAt);            // west: ruins, Hilda
  road(m, [[40, 90], [40, 104], [22, 104], [22, 112]], biomeAt);         // into the bog
  road(m, [[79, 74], [79, 114], [100, 114]], biomeAt);                   // southern meadows

  // ---- Meadowby (the starting town) ----
  const ox = 49, oy = 36;
  rect(m, 20 + ox, 20 + oy, 22, 18, T.GRASS);
  rect(m, 20 + ox, 28 + oy, 22, 2, T.DIRT);
  rect(m, 30 + ox, 14 + oy, 2, 30, T.DIRT);
  set(m, 32 + ox, 24 + oy, T.WELL);
  set(m, 27 + ox, 32 + oy, T.FIRE);
  house(m, 22 + ox, 21 + oy, 5, 4, 'cabin');
  house(m, 34 + ox, 21 + oy, 6, 4, 'stone');
  house(m, 22 + ox, 32 + oy, 5, 4, 'stone');
  house(m, 35 + ox, 32 + oy, 5, 4, 'cabin');
  for (const [x, y] of [[29, 27], [32, 27], [29, 30], [32, 30], [21, 27], [40, 27], [29, 19], [32, 38]]) set(m, x + ox, y + oy, T.LANTERN);
  for (const [x, y] of [[27, 22], [27, 23], [33, 22], [40, 22], [21, 34], [27, 33], [34, 34]]) set(m, x + ox, y + oy, T.BARREL);
  for (const [x, y] of [[33, 23], [40, 23], [21, 33], [40, 34]]) set(m, x + ox, y + oy, T.CRATE);
  m.safe.push({ x0: 67, y0: 52, x1: 92, y1: 75 });
  m.respawns.push({ x: 80, y: 63 });
  m.npcs.push(
    { id: 'npc_handlare', name: 'Merchant Siri', x: 73, y: 62, look: 2, shop: 'general', greet: 'Welcome, traveller! Take a look at my wares.' },
    { id: 'npc_smed', name: 'Smith Borg', x: 86, y: 62, look: 5, shop: 'smith', greet: 'Sharp blades, honest prices.' },
    { id: 'npc_vakt', name: 'Guard Ylva', x: 80, y: 54, look: 4, greet: 'Stay on the roads after dark, friend.' },
    { id: 'npc_tove', name: 'Villager Tove', x: 75, y: 66, look: 1, wander: 4,
      lines: ['Lovely weather today, isn\'t it?', 'Have you seen my chickens?', 'The nights get dark out here. Stay near the lanterns.'] },
    { id: 'npc_harald', name: 'Old Harald', x: 85, y: 67, look: 3, wander: 3,
      lines: ['In my day we fought the Bone King with sticks!', 'Rest by the fire, young one.', 'They say the Runeblade glows in the dark.'] },
    { id: 'npc_alva', name: 'Little Alva', x: 80, y: 70, look: 6, wander: 6,
      lines: ['Tag, you\'re it!', 'I\'m not scared of slimes!', 'Can you teach me to swing a sword?'] },
  );

  // ---- Saltmere harbour ----
  rect(m, 121, 83, 21, 19, T.SAND);
  rect(m, 121, 91, 30, 2, T.DIRT);
  for (let x = 121; x < 157; x++) for (let y = 91; y <= 92; y++) if (get(m, x, y) === T.WATER || x >= 147) set(m, x, y, T.BRIDGE);
  for (let x = 150; x <= 156; x++) for (let y = 87; y <= 96; y++) set(m, x, y, T.BRIDGE);   // pier head
  house(m, 123, 84, 5, 4, 'cabin');
  house(m, 130, 84, 6, 4, 'stone');
  house(m, 123, 95, 5, 4, 'stone');
  house(m, 131, 95, 5, 4, 'cabin');
  for (const [x, y] of [[121, 90], [128, 90], [128, 93], [137, 90], [137, 93], [150, 90]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[138, 85], [139, 85], [138, 86], [154, 88], [154, 95]]) set(m, x, y, T.BARREL);
  for (const [x, y] of [[140, 85], [155, 88], [152, 95]]) set(m, x, y, T.CRATE);
  m.safe.push({ x0: 119, y0: 81, x1: 157, y1: 102 });
  m.respawns.push({ x: 129, y: 92 });
  m.npcs.push(
    { id: 'npc_nils', name: 'Fisher Nils', x: 152, y: 89, look: 4, greet: 'The sea gives, and the sea takes.' },
    { id: 'npc_maren', name: 'Trader Maren', x: 133, y: 90, look: 7, shop: 'harbor', greet: 'Finest goods from across the sea!' },
    { id: 'npc_sailor', name: 'Sailor Rolf', x: 126, y: 93, look: 0, wander: 3,
      lines: ['Arr, the crabs are thick this season.', 'I once sailed past the edge of the world.', 'Saltmere has the best fish stew in the Wildmark.'] },
  );

  // ---- Frostpeak camp ----
  clearing(m, 129, 22, 6, T.SNOW);
  house(m, 124, 16, 5, 4, 'cabin');
  set(m, 129, 22, T.FIRE);
  for (const [x, y] of [[133, 18], [125, 26]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[123, 21], [123, 22]]) set(m, x, y, T.CRATE);
  m.safe.push({ x0: 121, y0: 14, x1: 137, y1: 29 });
  m.respawns.push({ x: 129, y: 25 });
  m.npcs.push(
    { id: 'npc_eir', name: 'Ranger Eir', x: 131, y: 23, look: 2, greet: 'Keep your fire close up here. The cold bites.' },
    { id: 'npc_bjorn', name: 'Trader Bjorn', x: 127, y: 24, look: 5, shop: 'camp', greet: 'Furs and elixirs. You will need both.' },
  );

  // ---- Hilda's hut at the edge of the bog ----
  clearing(m, 50, 90, 4, T.SWAMP);
  house(m, 47, 85, 5, 4, 'cabin');
  set(m, 53, 91, T.FIRE);
  m.safe.push({ x0: 45, y0: 84, x1: 55, y1: 95 });
  m.npcs.push({ id: 'npc_hilda', name: 'Witch Hilda', x: 49, y: 90, look: 3, greet: 'Mind the fog, dearie. It has teeth.' });

  // ---- Dungeon entrances ----
  rect(m, 92, 10, 7, 6, T.ROCK);
  set(m, 95, 15, T.STAIRS_DOWN); set(m, 95, 16, T.DIRT); set(m, 96, 16, T.DIRT);
  set(m, 93, 16, T.LANTERN);
  m.portals.push({ x: 95, y: 15, to: 'cave', tx: 10, ty: 4 });
  for (let y = 108; y <= 116; y++) for (let x = 17; x <= 27; x++) set(m, x, y, (x === 17 || x === 27 || y === 108) && r() < 0.7 ? T.RUIN_WALL : T.RUIN_FLOOR);
  set(m, 22, 110, T.STAIRS_DOWN);
  m.portals.push({ x: 22, y: 110, to: 'crypt', tx: 10, ty: 4 });

  // ---- Signposts ----
  const sign = (x, y, text) => { set(m, x, y, T.SIGN); m.signs.push({ x, y, text }); };
  sign(81, 49, 'North: Whispering Woods and Bone Hollow.   South: Meadowby.');
  sign(97, 36, 'East: Frostpeak Camp.   North: Bone Hollow.   South: Meadowby.');
  sign(92, 66, 'East: the harbour town of Saltmere.');
  sign(67, 62, 'West: the Old Ruins and the Mirelands.');
  sign(42, 88, 'South: the Mirelands and the Sunken Crypt.   East: Hilda\'s hut.');
  sign(81, 76, 'South: the Southern Meadows.');

  // ---- Treasure chests (tier decides the loot) ----
  const chests = [
    [100, 82, 1], [58, 104, 1], [96, 112, 1], [108, 50, 1],
    [48, 12, 2], [70, 22, 2], [104, 28, 2], [28, 30, 2], [16, 8, 2],
    [26, 56, 2], [34, 76, 2], [16, 68, 2],
    [144, 112, 3], [144, 62, 3], [144, 44, 3],
    [10, 98, 3], [32, 122, 3], [52, 118, 3],
    [114, 8, 4], [142, 10, 4], [152, 34, 4], [120, 40, 4],
  ];
  for (const [x, y, tier] of chests) {
    const ground = GROUND[biomeAt(x, y)];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(m, x + dx, y + dy, ground);
    set(m, x, y, T.CHEST);
    m.chests.push({ x, y, tier });
  }

  // ---- Monsters ----
  m.spawns.push(
    { type: 'slime', x0: 66, y0: 77, x1: 104, y1: 120, count: 14 },
    { type: 'slime', x0: 94, y0: 44, x1: 118, y1: 80, count: 8 },
    { type: 'wolf', x0: 14, y0: 4, x1: 104, y1: 38, count: 16 },
    { type: 'bandit', x0: 36, y0: 6, x1: 92, y1: 32, count: 10 },
    { type: 'skeleton', x0: 8, y0: 46, x1: 42, y1: 86, count: 12 },
    { type: 'crab', x0: 136, y0: 104, x1: 147, y1: 124, count: 8 },
    { type: 'crab', x0: 138, y0: 44, x1: 147, y1: 78, count: 6 },
    { type: 'toad', x0: 4, y0: 94, x1: 56, y1: 124, count: 14 },
    { type: 'icewolf', x0: 108, y0: 4, x1: 156, y1: 40, count: 12 },
    { type: 'yeti', x0: 128, y0: 2, x1: 156, y1: 18, count: 6 },
    { type: 'frostjaw', x0: 146, y0: 3, x1: 155, y1: 10, count: 1 },
  );

  // ---- Regions shown as title cards (named places first, then the biome) ----
  m.regions.push(
    { name: 'Meadowby', sub: 'A quiet town at the heart of the Wildmark', x0: 67, y0: 50, x1: 92, y1: 75 },
    { name: 'Saltmere', sub: 'Harbour town on the eastern sea', x0: 119, y0: 81, x1: 157, y1: 102 },
    { name: 'Frostpeak Camp', sub: 'The last fire before the glacier', x0: 121, y0: 14, x1: 137, y1: 29, climate: 'snow' },
    { name: 'Hilda\'s Hut', sub: 'Smoke and strange smells', x0: 45, y0: 84, x1: 55, y1: 95, climate: 'fog' },
    { name: 'The Sunken Crypt', sub: 'Abandon hope', x0: 16, y0: 106, x1: 28, y1: 117, climate: 'fog' },
  );
  m.biomeRegions = {
    s: { name: 'Frostpeak', sub: 'Where the wind never sleeps', climate: 'snow' },
    w: { name: 'Whispering Woods', sub: 'Wolves and worse' },
    m: { name: 'The Meadows', sub: 'Green fields as far as the eye can see' },
    r: { name: 'The Old Ruins', sub: 'A village the dead refuse to leave' },
    c: { name: 'The Eastern Shore', sub: 'Salt, sand and crabs' },
    x: { name: 'The Mirelands', sub: 'Mind the fog', climate: 'fog' },
  };
  const code = { snow: 's', woods: 'w', meadow: 'm', ruins: 'r', coast: 'c', swamp: 'x' };
  let grid = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) grid += code[biomeAt(x, y)];
  m.biomeGrid = grid;

  for (const n of m.npcs) if (BLOCKING.has(get(m, n.x, n.y))) set(m, n.x, n.y, T.DIRT);
  return m;
}

function buildDungeon(id, name, seed, size, spawns, theme) {
  const W = size, H = size;
  const m = makeMap(id, name, W, H, T.CAVE_WALL);
  m.theme = theme;
  const r = rng(seed);
  let g = new Array(W * H).fill(0).map(() => (r() < 0.45 ? 1 : 0));
  for (let it = 0; it < 5; it++) {
    const n = g.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += g[(y + dy) * W + x + dx];
      n[y * W + x] = c >= 5 ? 1 : 0;
    }
    g = n;
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!g[y * W + x]) set(m, x, y, T.CAVE_FLOOR);
  let x = 10, y = 4;
  while (y < H - 5) {
    rect(m, x - 1, y - 1, 3, 3, T.CAVE_FLOOR);
    if (r() < 0.5) y++; else x = Math.max(4, Math.min(W - 5, x + (r() < 0.5 ? -1 : 1)));
  }
  rect(m, x - 3, y - 3, 7, 6, T.CAVE_FLOOR);
  rect(m, 8, 2, 5, 4, T.CAVE_FLOOR);
  const tr = rng(seed + 1);
  for (let ty = 2; ty < H - 2; ty++) for (let tx = 2; tx < W - 2; tx++) {
    if (get(m, tx, ty) === T.CAVE_WALL && get(m, tx, ty + 1) === T.CAVE_FLOOR && tr() < 0.06) set(m, tx, ty, T.TORCH);
  }
  set(m, 10, 3, T.STAIRS_UP);
  for (const [cx, cy] of [[x - 3, y - 3], [x + 3, y - 3]]) { set(m, cx, cy, T.CHEST); m.chests.push({ x: cx, y: cy, tier: theme === 'crypt' ? 4 : 3 }); }
  m.respawns.push({ x: 10, y: 5 });
  for (const s of spawns) {
    if (s.boss) m.spawns.push({ type: s.type, x0: x - 2, y0: y - 2, x1: x + 2, y1: y + 2, count: 1 });
    else m.spawns.push({ type: s.type, x0: 2, y0: s.minY || 8, x1: W - 3, y1: H - 3, count: s.count });
  }
  return m;
}

export function buildWorld() {
  const overworld = buildOverworld();
  const cave = buildDungeon('cave', 'Bone Hollow', 4242, 40, [
    { type: 'bat', count: 8 }, { type: 'skeleton', count: 9, minY: 12 }, { type: 'boneking', boss: true },
  ], 'cave');
  cave.portals.push({ x: 10, y: 3, to: 'overworld', tx: 95, ty: 16 });
  const crypt = buildDungeon('crypt', 'The Sunken Crypt', 777, 46, [
    { type: 'bat', count: 5 }, { type: 'zombie', count: 14, minY: 10 }, { type: 'drowned', boss: true },
  ], 'crypt');
  crypt.portals.push({ x: 10, y: 3, to: 'overworld', tx: 22, ty: 111 });
  return { overworld, cave, crypt };
}

export function walkable(map, x, y) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
  return !BLOCKING.has(get(map, x, y));
}

export function inSafeZone(map, x, y) {
  return map.safe.some((s) => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1);
}
