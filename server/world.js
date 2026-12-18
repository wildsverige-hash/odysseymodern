// World generation: deterministic maps for "Wildmark".
// Tile ids are shared with the client (see client/art.js).
export const T = {
  GRASS: 0, DIRT: 1, WATER: 2, TREE: 3, WALL: 4, FLOOR: 5, SAND: 6, FLOWERS: 7,
  BRIDGE: 8, ROCK: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, STAIRS_DOWN: 12, STAIRS_UP: 13,
  WELL: 14, FIRE: 15, ROOF: 16, DOOR: 17, DEAD_TREE: 18, BUSH: 19,
  LANTERN: 20, BARREL: 21, CRATE: 22, TORCH: 23,
  SNOW: 24, SNOW_TREE: 25, ICE: 26, SWAMP: 27, MURK: 28, REEDS: 29, SWAMP_TREE: 30,
  RUIN_FLOOR: 31, RUIN_WALL: 32, PALM: 33, CHEST: 34, SIGN: 35, STUMP: 36, RUBBLE: 37,
  GRAVE: 38, INWALL: 39, BED: 40, TABLE: 41, SHELF: 42, ANVIL: 43, RUG: 44, COUNTER: 45, STASH: 46, FENCE: 47, PLANT: 48,
};

export const BLOCKING = new Set([
  T.WATER, T.TREE, T.WALL, T.ROCK, T.CAVE_WALL, T.WELL, T.FIRE, T.ROOF, T.DEAD_TREE,
  T.LANTERN, T.BARREL, T.CRATE, T.TORCH,
  T.SNOW_TREE, T.MURK, T.SWAMP_TREE, T.RUIN_WALL, T.PALM, T.CHEST, T.SIGN, T.STUMP, T.RUBBLE,
  T.GRAVE, T.INWALL, T.BED, T.TABLE, T.SHELF, T.ANVIL, T.COUNTER, T.STASH, T.FENCE, T.PLANT,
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

// kind decides the interior: home, inn, shop, smithy, chapel, lodge, gate (portal to another map)
function house(m, x, y, w, h, style, kind = 'home', name = null, extra = {}) {
  m.buildings.push({ x, y, w, h, style, kind, name, ...extra });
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
  road(m, [[79, 34], [48, 34], [48, 30]], biomeAt);                      // west to Thornwood Lodge
  road(m, [[40, 64], [26, 64]], biomeAt);                                // into Ashford
  road(m, [[46, 90], [51, 90]], biomeAt);                                // Mirewatch square

  // ---- Meadowby (the starting town) ----
  const ox = 49, oy = 36;
  rect(m, 20 + ox, 20 + oy, 22, 18, T.GRASS);
  rect(m, 20 + ox, 28 + oy, 22, 2, T.DIRT);
  rect(m, 30 + ox, 14 + oy, 2, 30, T.DIRT);
  set(m, 32 + ox, 24 + oy, T.WELL);
  set(m, 27 + ox, 32 + oy, T.FIRE);
  house(m, 22 + ox, 21 + oy, 5, 4, 'cabin', 'home', "Tove's Cottage");
  house(m, 34 + ox, 21 + oy, 6, 4, 'stone', 'inn', 'The Sleepy Slime Inn');
  house(m, 22 + ox, 32 + oy, 5, 4, 'stone', 'shop', "Siri's General Store", { shop: 'general' });
  house(m, 35 + ox, 32 + oy, 5, 4, 'cabin', 'smithy', "Borg's Smithy", { shop: 'smith' });
  // Gatehouse to the housing district
  rect(m, 84, 51, 8, 5, T.GRASS); rect(m, 81, 55, 9, 1, T.DIRT);
  house(m, 86, 51, 5, 4, 'stone', 'gate', 'Hearthside Gatehouse', { to: 'hearth', tx: 21, ty: 31 });
  for (const [x, y] of [[29, 27], [32, 27], [29, 30], [32, 30], [21, 27], [40, 27], [29, 19], [32, 38]]) set(m, x + ox, y + oy, T.LANTERN);
  for (const [x, y] of [[27, 22], [27, 23], [33, 22], [40, 22], [21, 34], [27, 33], [34, 34]]) set(m, x + ox, y + oy, T.BARREL);
  for (const [x, y] of [[33, 23], [40, 23], [21, 33], [40, 34]]) set(m, x + ox, y + oy, T.CRATE);
  m.safe.push({ x0: 67, y0: 52, x1: 92, y1: 75 });
  m.respawns.push({ x: 80, y: 63 });
  const sign0 = (x, y, text) => { set(m, x, y, T.SIGN); m.signs.push({ x, y, text }); };
  sign0(85, 54, 'Hearthside, the housing district. Buy a home and keep your treasures safe. Enter through the gatehouse.');
  m.npcs.push(
    { id: 'npc_handlare', name: 'Merchant Siri', x: 73, y: 62, look: 2, shop: 'general', greet: 'Welcome, traveller! Take a look at my wares.' },
    { id: 'npc_smed', name: 'Smith Borg', x: 86, y: 62, look: 5, shop: 'smith', greet: 'Sharp blades, honest prices.' },
    { id: 'npc_vakt', name: 'Guard Ylva', x: 80, y: 54, look: 4, greet: 'Stay on the roads after dark, friend.' },
    { id: 'npc_tove', name: 'Villager Tove', x: 75, y: 66, look: 1, wander: 4,
      lines: ['Lovely weather today, isn\'t it?', 'Have you seen my chickens?', 'The nights get dark out here. Stay near the lanterns.'] },
    { id: 'npc_harald', name: 'Old Harald', x: 85, y: 66, look: 3, wander: 3,
      lines: ['In my day we fought the Bone King with sticks!', 'Rest by the fire, young one.', 'They say the Runeblade glows in the dark.'] },
    { id: 'npc_alva', name: 'Little Alva', x: 80, y: 70, look: 6, wander: 6,
      lines: ['Tag, you\'re it!', 'I\'m not scared of slimes!', 'Can you teach me to swing a sword?'] },
  );

  // ---- Saltmere harbour ----
  rect(m, 121, 83, 21, 19, T.SAND);
  rect(m, 121, 91, 30, 2, T.DIRT);
  for (let x = 121; x < 157; x++) for (let y = 91; y <= 92; y++) if (get(m, x, y) === T.WATER || x >= 147) set(m, x, y, T.BRIDGE);
  for (let x = 150; x <= 156; x++) for (let y = 87; y <= 96; y++) set(m, x, y, T.BRIDGE);   // pier head
  house(m, 123, 84, 5, 4, 'cabin', 'home', "Fisher's Hut");
  house(m, 130, 84, 6, 4, 'stone', 'inn', 'The Salty Gull');
  house(m, 123, 95, 5, 4, 'stone', 'shop', 'Harbour Trading Post', { shop: 'harbor' });
  house(m, 131, 95, 5, 4, 'cabin', 'home', "Net Mender's House");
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
  house(m, 124, 16, 5, 4, 'cabin', 'lodge', "Ranger's Hut");
  house(m, 131, 16, 5, 4, 'cabin', 'inn', 'The Frozen Flagon');
  set(m, 129, 22, T.FIRE);
  for (const [x, y] of [[133, 18], [125, 26]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[123, 21], [123, 22]]) set(m, x, y, T.CRATE);
  m.safe.push({ x0: 121, y0: 14, x1: 137, y1: 29 });
  m.respawns.push({ x: 129, y: 25 });
  m.npcs.push(
    { id: 'npc_eir', name: 'Ranger Eir', x: 131, y: 23, look: 2, greet: 'Keep your fire close up here. The cold bites.' },
    { id: 'npc_bjorn', name: 'Trader Bjorn', x: 127, y: 24, look: 5, shop: 'camp', greet: 'Furs and elixirs. You will need both.' },
  );

  // ---- Mirewatch, the bog village around Hilda's hut ----
  clearing(m, 51, 91, 7, T.SWAMP);
  house(m, 47, 84, 5, 4, 'cabin', 'home', "Hilda's Hut");
  house(m, 54, 84, 5, 4, 'stone', 'inn', 'The Foggy Frog');
  house(m, 45, 94, 5, 4, 'cabin', 'shop', "Herbalist's Hut", { shop: 'mire' });
  set(m, 53, 91, T.FIRE);
  for (const [x, y] of [[45, 89], [57, 92], [52, 97]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[57, 95], [57, 96]]) set(m, x, y, T.BARREL);
  m.safe.push({ x0: 43, y0: 83, x1: 59, y1: 99 });
  m.respawns.push({ x: 51, y: 90 });
  m.npcs.push(
    { id: 'npc_hilda', name: 'Witch Hilda', x: 49, y: 90, look: 3, greet: 'Mind the fog, dearie. It has teeth.' },
    { id: 'npc_bogwarden', name: 'Bog Warden Eskil', x: 53, y: 94, look: 4, greet: 'Keep to the boardwalks and you might live.' },
    { id: 'npc_mira', name: 'Herbalist Mira', x: 48, y: 92, look: 7, shop: 'mire', greet: 'Elixirs, salves and sharp things. The bog needs all three.' },
  );

  // ---- Thornwood Lodge, deep in the woods ----
  clearing(m, 46, 22, 8, T.GRASS);
  house(m, 41, 15, 5, 4, 'cabin', 'home', "Woodcutter's Cabin");
  house(m, 48, 15, 7, 4, 'cabin', 'lodge', 'Thornwood Lodge');
  house(m, 40, 25, 5, 4, 'cabin', 'shop', "Trapper's Store", { shop: 'lodge' });
  set(m, 47, 22, T.FIRE);
  for (const [x, y] of [[44, 20], [51, 20], [50, 27]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[53, 24], [53, 25]]) set(m, x, y, T.CRATE);
  m.safe.push({ x0: 37, y0: 13, x1: 55, y1: 31 });
  m.respawns.push({ x: 46, y: 24 });
  m.npcs.push(
    { id: 'npc_ranger', name: 'Ranger Brann', x: 46, y: 20, look: 2, greet: 'Quiet steps in these woods. Something is always listening.' },
    { id: 'npc_lisa', name: 'Trapper Lisa', x: 49, y: 24, look: 6, shop: 'lodge', greet: 'Furs, potions and good leather. Fair prices for honest hunters.' },
    { id: 'npc_logger', name: 'Logger Ivar', x: 43, y: 23, look: 5, wander: 3,
      lines: ['Swing from the hips, not the shoulders.', 'The old trees in the north give the best wood.', 'A spider the size of a dog bit my boot yesterday!'] },
  );

  // ---- Ashford Outpost, the last stand in the ruins ----
  rect(m, 17, 56, 19, 17, T.GRASS);
  for (let x = 17; x <= 35; x++) { set(m, x, 56, T.FENCE); set(m, x, 72, T.FENCE); }
  for (let y = 56; y <= 72; y++) { set(m, 17, y, T.FENCE); if (y < 63 || y > 66) set(m, 35, y, T.FENCE); }
  house(m, 19, 58, 5, 4, 'stone', 'chapel', 'Ashford Chapel');
  house(m, 27, 58, 6, 4, 'stone', 'inn', 'The Last Lantern');
  house(m, 20, 67, 5, 4, 'cabin', 'shop', "Quartermaster's Store", { shop: 'outpost' });
  house(m, 28, 67, 5, 4, 'cabin', 'home', 'Barracks');
  set(m, 26, 68, T.FIRE);
  for (const [x, y] of [[24, 62], [33, 66], [18, 64]]) set(m, x, y, T.LANTERN);
  for (const [x, y] of [[33, 69], [33, 70]]) set(m, x, y, T.BARREL);
  m.safe.push({ x0: 16, y0: 55, x1: 36, y1: 73 });
  m.respawns.push({ x: 27, y: 66 });
  m.npcs.push(
    { id: 'npc_priest', name: 'Brother Aldric', x: 21, y: 63, look: 3, greet: 'May the light keep the dead in their graves.' },
    { id: 'npc_sven', name: 'Quartermaster Sven', x: 31, y: 63, look: 4, shop: 'outpost', greet: 'Steel and potions. The dead do not haggle, and neither do I.' },
    { id: 'npc_guard2', name: 'Sentry Hedda', x: 34, y: 65, look: 0, greet: 'Ashford stands. As long as I do.' },
  );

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
  sign(56, 33, 'West: Thornwood Lodge.   East: Meadowby and Frostpeak.');
  sign(38, 62, 'West: Ashford Outpost.   North: Meadowby road.');
  sign(97, 97, 'Beware! A wobbling monarch rules this hollow.');

  // ---- Boss lairs ----
  // Gloop's Hollow in the southern meadows
  clearing(m, 100, 100, 4, T.GRASS);
  for (let a = 0; a < 16; a++) { const x = 100 + Math.round(Math.cos(a / 16 * Math.PI * 2) * 5), y = 100 + Math.round(Math.sin(a / 16 * Math.PI * 2) * 5); if (a % 4 !== 1) set(m, x, y, a % 2 ? T.BUSH : T.FLOWERS); }
  // The Old Chapel in the far west of the ruins, with a graveyard
  rect(m, 5, 49, 13, 10, T.RUIN_FLOOR);
  for (let x = 5; x <= 17; x++) { if (r() < 0.8) set(m, x, 49, T.RUIN_WALL); if ((x < 10 || x > 12) && r() < 0.8) set(m, x, 58, T.RUIN_WALL); }
  for (let y = 49; y <= 58; y++) { if (r() < 0.8) set(m, 5, y, T.RUIN_WALL); if (r() < 0.8) set(m, 17, y, T.RUIN_WALL); }
  for (let y = 60; y <= 66; y += 2) for (let x = 6; x <= 16; x += 2) if (r() < 0.7) { set(m, x, y, T.GRAVE); set(m, x, y + 1, T.GRASS); }
  for (let y = 75; y <= 81; y += 2) for (let x = 9; x <= 17; x += 2) if (r() < 0.6) { set(m, x, y, T.GRAVE); set(m, x, y + 1, T.GRASS); }
  // Pincer's Sandbar and Wreckers' Cove on the coast
  clearing(m, 143, 117, 3, T.SAND);
  clearing(m, 143, 56, 4, T.SAND);
  set(m, 143, 56, T.FIRE);
  for (const [x, y] of [[140, 53], [141, 53], [146, 59]]) set(m, x, y, T.CRATE);
  for (const [x, y] of [[146, 53], [140, 59]]) set(m, x, y, T.BARREL);
  // Bandit camp in the northern woods
  clearing(m, 70, 12, 4, T.GRASS);
  set(m, 70, 12, T.FIRE);
  for (const [x, y] of [[67, 10], [68, 10], [73, 14]]) set(m, x, y, T.CRATE);
  for (const [x, y] of [[73, 10], [67, 14]]) set(m, x, y, T.BARREL);

  // ---- Mining outcrops (the ore depends on the region) ----
  const outcrop = (cx, cy, n) => {
    for (let i = 0, made = 0; i < 40 && made < n; i++) {
      const x = cx + Math.floor(r() * 5) - 2, y = cy + Math.floor(r() * 5) - 2, t = get(m, x, y);
      if (t === T.WATER || t === T.MURK || t === T.BRIDGE || t === T.DIRT || t === T.ROCK) continue;
      set(m, x, y, T.ROCK); made++;
    }
  };
  for (const [x, y] of [[30, 30], [108, 72], [12, 84], [144, 70], [138, 32], [118, 12], [30, 120], [100, 50], [88, 104], [22, 40]]) outcrop(x, y, 6);

  // ---- Treasure chests (tier decides the loot) ----
  const chests = [
    [100, 82, 1], [58, 104, 1], [96, 112, 1], [108, 50, 1],
    [48, 12, 2], [70, 22, 2], [104, 28, 2], [28, 30, 2], [16, 8, 2],
    [26, 56, 2], [34, 76, 2], [16, 68, 2],
    [144, 112, 3], [144, 62, 3], [144, 44, 3],
    [10, 98, 3], [32, 122, 3], [52, 118, 3],
    [114, 8, 4], [142, 10, 4], [152, 34, 4], [120, 40, 4],
    [60, 46, 1], [120, 70, 2], [6, 40, 2], [36, 98, 3], [144, 64, 3], [132, 8, 4], [12, 53, 3], [104, 100, 1],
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
    { type: 'boar', x0: 84, y0: 72, x1: 118, y1: 124, count: 10 },
    { type: 'boar', x0: 44, y0: 40, x1: 66, y1: 60, count: 6 },
    { type: 'spider', x0: 8, y0: 4, x1: 60, y1: 38, count: 12 },
    { type: 'wraith', x0: 6, y0: 46, x1: 42, y1: 88, count: 9 },
    { type: 'pirate', x0: 136, y0: 48, x1: 147, y1: 66, count: 8 },
    { type: 'wisp', x0: 4, y0: 94, x1: 58, y1: 126, count: 10 },
    { type: 'slimeking', x0: 99, y0: 99, x1: 101, y1: 101, count: 1 },
    { type: 'lich', x0: 9, y0: 51, x1: 13, y1: 54, count: 1 },
    { type: 'crabking', x0: 142, y0: 116, x1: 144, y1: 118, count: 1 },
  );

  // ---- Regions shown as title cards (named places first, then the biome) ----
  m.regions.push(
    { name: 'Meadowby', sub: 'A quiet town at the heart of the Wildmark', x0: 67, y0: 50, x1: 92, y1: 75 },
    { name: 'Saltmere', sub: 'Harbour town on the eastern sea', x0: 119, y0: 81, x1: 157, y1: 102 },
    { name: 'Frostpeak Camp', sub: 'The last fire before the glacier', x0: 121, y0: 14, x1: 137, y1: 29, climate: 'snow' },
    { name: 'Mirewatch', sub: 'Lanterns against the fog', x0: 43, y0: 83, x1: 59, y1: 99, climate: 'fog' },
    { name: 'Thornwood Lodge', sub: 'A warm fire in the deep woods', x0: 37, y0: 13, x1: 55, y1: 31 },
    { name: 'Ashford Outpost', sub: 'The last lantern in the ruins', x0: 16, y0: 55, x1: 36, y1: 73 },
    { name: 'The Sunken Crypt', sub: 'Abandon hope', x0: 16, y0: 106, x1: 28, y1: 117, climate: 'fog', lv: [16, 25] },
    { name: "Gloop's Hollow", sub: 'Something big and wobbly lives here', x0: 95, y0: 95, x1: 105, y1: 105, lv: [8, 8] },
    { name: 'The Old Chapel', sub: 'Morvath waits among the graves', x0: 4, y0: 48, x1: 18, y1: 67, climate: 'fog', lv: [18, 18] },
    { name: "Pincer's Sandbar", sub: 'The sand moves on its own', x0: 139, y0: 113, x1: 147, y1: 121, lv: [14, 14] },
    { name: "Wreckers' Cove", sub: 'Pirates lure ships onto the rocks', x0: 137, y0: 50, x1: 148, y1: 62, lv: [8, 12] },
    { name: 'Bandit Camp', sub: 'Smoke and stolen goods', x0: 65, y0: 8, x1: 75, y1: 16, lv: [6, 8] },
  );
  for (const g of m.regions) if (m.safe.some((z) => g.x0 >= z.x0 - 1 && g.x1 <= z.x1 + 1 && g.y0 >= z.y0 - 1 && g.y1 <= z.y1 + 1)) g.safe = true;
  m.landmarks = [
    { kind: 'town', name: 'Meadowby', x: 80, y: 63 }, { kind: 'town', name: 'Saltmere', x: 130, y: 91 },
    { kind: 'town', name: 'Frostpeak Camp', x: 129, y: 22 }, { kind: 'town', name: 'Thornwood Lodge', x: 46, y: 22 },
    { kind: 'town', name: 'Ashford Outpost', x: 26, y: 64 }, { kind: 'town', name: 'Mirewatch', x: 51, y: 91 },
    { kind: 'house', name: 'Hearthside (housing)', x: 88, y: 53 },
    { kind: 'boss', name: 'King Gloop', lv: 8, x: 100, y: 100 }, { kind: 'boss', name: 'Old Pincer', lv: 14, x: 143, y: 117 },
    { kind: 'boss', name: 'Morvath the Lich', lv: 18, x: 11, y: 53 }, { kind: 'boss', name: 'Frostjaw', lv: 32, x: 150, y: 6 },
    { kind: 'dungeon', name: 'Bone Hollow · The Bone King', lv: 15, x: 95, y: 15 },
    { kind: 'dungeon', name: 'Sunken Crypt · The Drowned Lord', lv: 25, x: 22, y: 110 },
  ];
  m.biomeRegions = {
    s: { name: 'Frostpeak', sub: 'Where the wind never sleeps', climate: 'snow', lv: [20, 32] },
    w: { name: 'Whispering Woods', sub: 'Wolves and worse', lv: [4, 15] },
    m: { name: 'The Meadows', sub: 'Green fields as far as the eye can see', lv: [1, 8] },
    r: { name: 'The Old Ruins', sub: 'A village the dead refuse to leave', lv: [9, 18] },
    c: { name: 'The Eastern Shore', sub: 'Salt, sand and crabs', lv: [7, 14] },
    x: { name: 'The Mirelands', sub: 'Mind the fog', climate: 'fog', lv: [12, 25] },
  };
  const code = { snow: 's', woods: 'w', meadow: 'm', ruins: 'r', coast: 'c', swamp: 'x' };
  let grid = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) grid += code[biomeAt(x, y)];
  m.biomeGrid = grid;

  for (const n of m.npcs) if (BLOCKING.has(get(m, n.x, n.y))) set(m, n.x, n.y, T.DIRT);
  // Keep the step in front of every door clear
  for (const b of m.buildings) { const dx = b.x + Math.floor(b.w / 2), dy = b.y + b.h; if (BLOCKING.has(get(m, dx, dy))) set(m, dx, dy, T.DIRT); }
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

// ---------- Interiors ----------
const KEEPERS = {
  inn: ['Innkeeper Greta', 'Innkeeper Olle', 'Innkeeper Runa', 'Innkeeper Pell', 'Innkeeper Mats'],
  shop: ['Shopkeeper Ebba', 'Clerk Tor', 'Shopkeeper Liv', 'Clerk Arne', 'Shopkeeper Kaja'],
  smithy: ['Apprentice Kalle'],
};
const INN_LINES = ['Rest your feet, traveller. The stew is almost ready.', 'Heard a monster roar out east last night.', 'No fighting in here, mind you!', 'The ale is cold and the fire is warm.'];
function buildInterior(id, b, out, n) {
  const big = b.kind === 'inn' || b.kind === 'lodge' || b.kind === 'chapel';
  const W = Math.max(11, b.w * 2 + 1), H = big ? 10 : 8;
  const m = makeMap(id, b.name || 'House', W, H, T.INWALL);
  m.theme = 'interior'; m.style = b.style;
  rect(m, 1, 2, W - 2, H - 3, T.FLOOR);
  const dx = Math.floor(W / 2), ox = b.x + Math.floor(b.w / 2), oy = b.y + b.h - 1;
  set(m, dx, H - 1, T.DOOR);
  m.portals.push({ x: dx, y: H - 1, to: out.id, tx: ox, ty: oy + 1 });
  out.portals.push({ x: ox, y: oy, to: id, tx: dx, ty: H - 2 });
  m.safe.push({ x0: 0, y0: 0, x1: W, y1: H });
  m.respawns.push({ x: dx, y: H - 2 });
  const free = (x, y) => x !== dx && get(m, x, y) === T.FLOOR;
  const put = (x, y, t) => { if (free(x, y)) set(m, x, y, t); };
  put(1, H - 2, T.LANTERN); put(W - 2, H - 2, T.LANTERN);
  const keeper = (list, extra) => m.npcs.push({ id: 'npc_' + id, name: list[(b.kindIdx ?? n) % list.length], x: 3, y: 3, look: (n * 3) % 8, ...extra });
  switch (b.kind) {
    case 'inn':
      for (let x = 1; x <= 5; x++) put(x, 2, T.COUNTER);
      put(W - 2, 2, T.FIRE); put(W - 3, 2, T.BARREL); put(W - 4, 2, T.BARREL);
      for (const [x, y] of [[dx + 2, 5], [dx + 4, 5], [dx + 2, 7], [dx + 4, 7], [2, 6], [3, 6]]) put(x, y, T.TABLE);
      for (let y = 4; y <= 7; y++) for (let x = dx - 1; x <= dx + 1; x++) if (get(m, x, y) === T.FLOOR) set(m, x, y, T.RUG);
      keeper(KEEPERS.inn, { wander: 1, lines: INN_LINES });
      break;
    case 'shop':
      for (let x = 1; x <= 4; x++) put(x, 2, T.COUNTER);
      for (let x = dx + 1; x <= W - 2; x++) put(x, 2, T.SHELF);
      put(W - 2, 4, T.CRATE); put(W - 2, 5, T.CRATE); put(1, 5, T.BARREL);
      keeper(KEEPERS.shop, { shop: b.shop, greet: 'Have a look around. Everything is for sale.' });
      break;
    case 'smithy':
      put(1, 2, T.FIRE); put(2, 2, T.FIRE); put(4, 4, T.ANVIL); put(W - 2, 2, T.SHELF); put(W - 3, 2, T.SHELF);
      put(W - 2, 4, T.BARREL); put(W - 2, 5, T.CRATE);
      keeper(KEEPERS.smithy, { shop: b.shop, x: 5, y: 3, greet: 'Master Borg is outside. I can sell you his work all the same.' });
      break;
    case 'chapel':
      for (let x = dx - 1; x <= dx + 1; x++) set(m, x, 2, T.COUNTER);
      put(dx - 2, 2, T.LANTERN); put(dx + 2, 2, T.LANTERN);
      for (const y of [4, 6]) for (let x = 1; x < W - 1; x++) if (Math.abs(x - dx) > 1 && x !== 1 && x !== W - 2) put(x, y, T.TABLE);
      for (let y = 3; y <= H - 2; y++) if (get(m, dx, y) === T.FLOOR) set(m, dx, y, T.RUG);
      break;
    case 'lodge':
      put(1, 2, T.BED); put(1, 4, T.BED); put(W - 2, 2, T.FIRE); put(W - 3, 2, T.SHELF); put(3, 2, T.SHELF);
      for (const [x, y] of [[dx + 2, 5], [dx + 3, 5], [2, 7]]) put(x, y, T.TABLE);
      put(W - 2, 6, T.CRATE); put(W - 2, 7, T.BARREL); put(dx - 2, 6, T.PLANT);
      for (let y = 4; y <= 6; y++) for (let x = dx - 1; x <= dx + 1; x++) if (get(m, x, y) === T.FLOOR) set(m, x, y, T.RUG);
      break;
    default: // home
      put(1, 2, T.BED); put(3, 2, T.SHELF); put(W - 2, 2, T.FIRE); put(W - 3, 4, T.TABLE); put(W - 2, H - 3, T.PLANT);
      put(1, 4, T.BARREL);
      for (let y = 4; y <= 5; y++) for (let x = dx - 1; x <= dx + 1; x++) if (get(m, x, y) === T.FLOOR) set(m, x, y, T.RUG);
  }
  return m;
}

// ---------- Hearthside, the housing district ----------
function buildHearth() {
  const W = 44, H = 34;
  const m = makeMap('hearth', 'Hearthside', W, H, T.GRASS);
  m.theme = 'overworld';
  const r = rng(99);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) set(m, x, y, T.TREE);
    else if (r() < 0.05) set(m, x, y, T.FLOWERS);
  }
  rect(m, 21, 4, 2, H - 4, T.DIRT);
  rect(m, 4, 16, W - 8, 2, T.DIRT);
  m.homeDoors = [];
  for (const [x, y] of [[5, 6], [12, 6], [26, 6], [33, 6], [5, 20], [12, 20], [26, 20], [33, 20]]) {
    for (let fx = x - 1; fx <= x + 6; fx++) { set(m, fx, y - 1, T.FENCE); }
    for (let fy = y - 1; fy <= y + 6; fy++) { set(m, x - 1, fy, T.FENCE); set(m, x + 6, fy, T.FENCE); }
    for (let fx = x - 1; fx <= x + 6; fx++) if (fx !== x + 2 && fx !== x + 3) set(m, fx, y + 6, T.FENCE);
    rect(m, x, y + 4, 6, 2, T.GRASS);
    for (let i = 0; i < 4; i++) set(m, x + [0, 1, 4, 5][i], y + 5, T.FLOWERS);
    set(m, x + 2, y + 4, T.DIRT); set(m, x + 3, y + 4, T.DIRT); set(m, x + 2, y + 5, T.DIRT); set(m, x + 3, y + 5, T.DIRT);
    if (y === 6) rect(m, x + 2, y + 6, 2, 16 - (y + 6), T.DIRT); else rect(m, x + 2, y + 6, 2, 1, T.DIRT);
    house(m, x, y, 6, 4, (x + y) % 3 ? 'cabin' : 'stone', 'player', 'A home in Hearthside');
    m.homeDoors.push({ x: x + 3, y: y + 3 });
    m.portals.push({ x: x + 3, y: y + 3, to: '@home' });
  }
  rect(m, 4, 27, W - 8, 2, T.DIRT);   // lane past the lower row of houses
  for (const [x, y] of [[20, 10], [23, 10], [20, 24], [23, 24], [19, 15], [24, 18]]) set(m, x, y, T.LANTERN);
  set(m, 24, 14, T.WELL);
  for (const [x, y] of [[3, 29], [40, 29], [3, 3], [40, 3]]) set(m, x, y, T.BUSH);
  rect(m, 18, H - 2, 8, 2, T.GRASS);   // open gap so the exit path is visible
  rect(m, 21, H - 2, 2, 2, T.DIRT);
  set(m, 18, H - 2, T.BUSH); set(m, 25, H - 2, T.BUSH);
  m.portals.push({ x: 21, y: H - 1, to: 'overworld', tx: 88, ty: 55 }, { x: 22, y: H - 1, to: 'overworld', tx: 88, ty: 55 });
  set(m, 24, 30, T.SIGN); m.signs.push({ x: 24, y: 30, text: 'Hearthside. Once you own a home, every door here leads to it. Speak to Steward Edda.' });
  m.safe.push({ x0: 0, y0: 0, x1: W, y1: H });
  m.respawns.push({ x: 21, y: 30 });
  m.npcs.push({ id: 'npc_steward', name: 'Steward Edda', x: 19, y: 29, look: 7, housing: true, greet: 'Welcome to Hearthside! A home of your own is only 500 gold.' });
  m.regions.push({ name: 'Hearthside', sub: 'The housing district', x0: 0, y0: 0, x1: W, y1: H, safe: true });
  return m;
}

// A player's own home: built on demand, one per player
export const HOUSE_PRICE = 500;
export function buildHome(id, owner) {
  const W = 15, H = 11;
  const m = makeMap(id, `${owner}'s Home`, W, H, T.INWALL);
  m.theme = 'interior'; m.style = 'cabin'; m.home = true;
  rect(m, 1, 2, W - 2, H - 3, T.FLOOR);
  set(m, 7, H - 1, T.DOOR);
  m.portals.push({ x: 7, y: H - 1, to: '@back' });
  for (const [x, y, t] of [[1, 2, T.BED], [2, 2, T.BED], [4, 2, T.SHELF], [5, 2, T.SHELF], [10, 2, T.FIRE], [12, 2, T.STASH], [13, 2, T.STASH],
    [11, 5, T.TABLE], [12, 5, T.TABLE], [1, 8, T.PLANT], [13, 8, T.PLANT], [1, 9, T.LANTERN], [13, 9, T.LANTERN], [1, 5, T.BARREL], [2, 5, T.CRATE]]) set(m, x, y, t);
  for (let y = 4; y <= 7; y++) for (let x = 6; x <= 8; x++) set(m, x, y, T.RUG);
  m.safe.push({ x0: 0, y0: 0, x1: W, y1: H });
  m.respawns.push({ x: 7, y: H - 2 });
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
  const hearth = buildHearth();
  const world = { overworld, cave, crypt, hearth };
  let n = 0;
  const kinds = {};
  for (const b of overworld.buildings) {
    const ox = b.x + Math.floor(b.w / 2), oy = b.y + b.h - 1;
    if (b.kind === 'gate') { overworld.portals.push({ x: ox, y: oy, to: b.to, tx: b.tx, ty: b.ty }); continue; }
    const id = 'in' + n;
    b.kindIdx = kinds[b.kind] = (kinds[b.kind] ?? -1) + 1;
    world[id] = buildInterior(id, b, overworld, n++);
  }
  return world;
}

export function walkable(map, x, y) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
  return !BLOCKING.has(get(map, x, y));
}

export function inSafeZone(map, x, y) {
  return map.safe.some((s) => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1);
}
