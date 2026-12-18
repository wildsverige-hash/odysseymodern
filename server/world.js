// World generation: deterministic maps for "Wildmark".
// Tile ids are shared with the client (see client/art.js).
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
  LANTERN: 20, BARREL: 21, CRATE: 22, TORCH: 23,
};

export const BLOCKING = new Set([
  T.WATER, T.TREE, T.WALL, T.ROCK, T.CAVE_WALL, T.WELL, T.FIRE, T.ROOF, T.DEAD_TREE,
  T.LANTERN, T.BARREL, T.CRATE, T.TORCH,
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

function makeMap(id, name, w, h, fill) {
  return { id, name, w, h, tiles: new Array(w * h).fill(fill), portals: [], spawns: [], npcs: [], buildings: [] };
}

const set = (m, x, y, t) => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = t; };
const get = (m, x, y) => m.tiles[y * m.w + x];

function rect(m, x0, y0, w, h, t) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(m, x, y, t);
}

function house(m, x, y, w, h, style) {
  m.buildings.push({ x, y, w, h, style });
  rect(m, x, y, w, h - 1, T.ROOF);
  rect(m, x, y + h - 1, w, 1, T.WALL);
  set(m, x + Math.floor(w / 2), y + h - 1, T.DOOR);
}

function buildOverworld() {
  const W = 64, H = 64;
  const m = makeMap('overworld', 'Wildmark', W, H, T.GRASS);
  const r = rng(1337);

  // Forest and details
  for (let i = 0; i < W * H; i++) {
    const v = r();
    if (v < 0.11) m.tiles[i] = T.TREE;
    else if (v < 0.13) m.tiles[i] = T.FLOWERS;
    else if (v < 0.145) m.tiles[i] = T.BUSH;
    else if (v < 0.15) m.tiles[i] = T.DEAD_TREE;
  }
  // Dense border forest
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) set(m, x, y, T.TREE);
  }
  // River in the west
  for (let y = 2; y < H - 2; y++) {
    const cx = 6 + Math.round(Math.sin(y / 6) * 2);
    for (let x = cx - 3; x <= cx + 2; x++) set(m, x, y, T.WATER);
    set(m, cx + 3, y, T.SAND);
  }
  // Town square (Meadowby)
  rect(m, 20, 20, 22, 18, T.GRASS);
  rect(m, 20, 28, 22, 2, T.DIRT);       // east-west street
  rect(m, 30, 14, 2, 30, T.DIRT);       // north-south street
  rect(m, 10, 28, 10, 2, T.DIRT);       // road to the river
  rect(m, 42, 28, 18, 2, T.DIRT);       // road east
  rect(m, 30, 44, 2, 16, T.DIRT);       // road south
  for (let y = 26; y <= 31; y++) set(m, 6 + Math.round(Math.sin(y / 6) * 2) - 3, y, T.WATER);
  // Bridge over the river
  for (let y = 28; y <= 29; y++) {
    const cx = 6 + Math.round(Math.sin(y / 6) * 2);
    for (let x = cx - 3; x <= cx + 3; x++) set(m, x, y, T.BRIDGE);
  }
  set(m, 32, 24, T.WELL);
  set(m, 27, 32, T.FIRE);
  house(m, 22, 21, 5, 4, 'cabin');   // General store
  house(m, 34, 21, 6, 4, 'stone');   // Smithy
  house(m, 22, 32, 5, 4, 'stone');   // Inn
  house(m, 35, 32, 5, 4, 'cabin');   // House
  // Street lanterns and clutter
  for (const [x, y] of [[29, 27], [32, 27], [29, 30], [32, 30], [21, 27], [40, 27], [29, 19], [32, 38], [43, 27], [52, 15]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[27, 22], [27, 23], [33, 22], [40, 22], [21, 34], [27, 33], [34, 34]]) set(m, x, y, T.BARREL);
  for (const [x, y] of [[33, 23], [40, 23], [21, 33], [40, 34]]) set(m, x, y, T.CRATE);
  set(m, 54, 15, T.FIRE);
  // Cave entrance in the north-east
  rect(m, 50, 8, 7, 6, T.ROCK);
  set(m, 53, 13, T.STAIRS_DOWN);
  rect(m, 53, 14, 1, 14, T.DIRT);

  m.portals.push({ x: 53, y: 13, to: 'cave', tx: 10, ty: 4 });
  m.respawn = { x: 31, y: 27 };
  m.npcs.push(
    { id: 'npc_handlare', name: 'Merchant Siri', x: 24, y: 26, look: 2, shop: 'general',
      greet: 'Welcome, traveller! Take a look at my wares.' },
    { id: 'npc_smed', name: 'Smith Borg', x: 37, y: 26, look: 5, shop: 'smith',
      greet: 'Sharp blades, honest prices.' },
    { id: 'npc_vakt', name: 'Guard Ylva', x: 31, y: 18, look: 4,
      greet: 'The cave to the north-east is crawling with skeletons. Be careful out there!' },
    { id: 'npc_tove', name: 'Villager Tove', x: 26, y: 30, look: 1, wander: 4,
      lines: ['Lovely weather today, isn\'t it?', 'Have you seen my chickens?', 'The nights get dark out here. Stay near the lanterns.'] },
    { id: 'npc_harald', name: 'Old Harald', x: 36, y: 31, look: 3, wander: 3,
      lines: ['In my day we fought the Bone King with sticks!', 'Rest by the fire, young one.', 'They say the Runeblade glows in the dark.'] },
    { id: 'npc_alva', name: 'Little Alva', x: 31, y: 34, look: 6, wander: 6,
      lines: ['Tag, you\'re it!', 'I\'m not scared of slimes!', 'Can you teach me to swing a sword?'] },
  );
  // Monster spawn zones
  m.spawns.push(
    { type: 'slime', x0: 10, y0: 40, x1: 28, y1: 60, count: 8 },
    { type: 'slime', x0: 44, y0: 34, x1: 60, y1: 60, count: 6 },
    { type: 'wolf', x0: 40, y0: 4, x1: 60, y1: 26, count: 6 },
    { type: 'wolf', x0: 12, y0: 4, x1: 28, y1: 18, count: 4 },
  );
  // Clear NPC tiles
  for (const n of m.npcs) set(m, n.x, n.y, T.DIRT);
  return m;
}

function buildCave() {
  const W = 40, H = 40;
  const m = makeMap('cave', 'Bone Hollow', W, H, T.CAVE_WALL);
  const r = rng(4242);
  // Cellular automaton for cave passages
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
  // Guarantee a main passage through the cave
  let x = 10, y = 4;
  while (y < H - 4) {
    rect(m, x - 1, y - 1, 3, 3, T.CAVE_FLOOR);
    if (r() < 0.5) y++; else x = Math.max(3, Math.min(W - 4, x + (r() < 0.5 ? -1 : 1)));
  }
  rect(m, x - 3, y - 3, 7, 6, T.CAVE_FLOOR);
  // Torches on walls that face open floor
  const tr = rng(99);
  for (let ty = 2; ty < H - 2; ty++) for (let tx = 2; tx < W - 2; tx++) {
    if (get(m, tx, ty) === T.CAVE_WALL && get(m, tx, ty + 1) === T.CAVE_FLOOR && tr() < 0.06) set(m, tx, ty, T.TORCH);
  }
  rect(m, 8, 2, 5, 4, T.CAVE_FLOOR);
  set(m, 10, 3, T.STAIRS_UP);
  m.portals.push({ x: 10, y: 3, to: 'overworld', tx: 53, ty: 14 });
  m.respawn = { x: 10, y: 5 };
  m.spawns.push(
    { type: 'bat', x0: 2, y0: 6, x1: 38, y1: 38, count: 8 },
    { type: 'skeleton', x0: 2, y0: 12, x1: 38, y1: 38, count: 8 },
    { type: 'boneking', x0: x - 3, y0: y - 3, x1: x + 3, y1: y + 2, count: 1 },
  );
  return m;
}

export function buildWorld() {
  const maps = { overworld: buildOverworld(), cave: buildCave() };
  return maps;
}

export function walkable(map, x, y) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
  return !BLOCKING.has(get(map, x, y));
}
