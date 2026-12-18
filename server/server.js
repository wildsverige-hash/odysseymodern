import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { buildWorld, buildHome, HOUSE_PRICE, walkable, inSafeZone, T } from './world.js';
import { MONSTERS, SHOPS, QUESTS, xpForLevel } from './data.js';
import { SKILLS, skillLevel, skillXpAt, TREES, ORES, oreAt, FISH, fishAt, RECIPES, STUMP_OF, REGROW_MS, actionMs, successChance, burnChance } from './skills.js';
import { CLASSES, SPELLS, TALENTS, TALENT_BY_ID, TIER_REQ, talentPoints, MAX_LEVEL } from './classes.js';
import {
  GOODS, SLOTS, LEGENDARIES, RARITY_COLOR, isEquip, itemInfo, itemStats, itemValue, canEquip, makeItem, makeLegendary,
  typeFor, randomDrop, describe, parseBase, maxDur,
} from './items.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const TICK_MS = 100;
const INV_SIZE = 20;
const STASH_SIZE = 40;

// Starts a game server. Used both by the dedicated server (server/main.js)
// and by the desktop app, which hosts a local server for offline/LAN play.
export function startServer({ port = 3000, host, dataDir = path.join(ROOT, 'data'), log = console.log } = {}) {
const DATA_DIR = dataDir;
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const timers = [];
const every = (fn, ms) => timers.push(setInterval(fn, ms));

// ---------- Accounts ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let accounts = {};
try { accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')); } catch { accounts = {}; }
let accountsDirty = false;
function saveAccounts() {
  if (!accountsDirty) return;
  fs.writeFileSync(ACCOUNTS_FILE + '.tmp', JSON.stringify(accounts));
  fs.renameSync(ACCOUNTS_FILE + '.tmp', ACCOUNTS_FILE);
  accountsDirty = false;
}
every(saveAccounts, 15000);
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');

// ---------- World ----------
const maps = buildWorld();
const players = new Map();   // id -> player
const monsters = new Map();  // id -> monster
const drops = new Map();     // id -> drop
let nextId = 1;
const newId = (p) => `${p}${nextId++}`;
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const frand = (a, b) => a + Math.random() * (b - a);
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DAY_MS = 12 * 60 * 1000;          // one in-game day = 12 real minutes
const weather = { rain: false, until: Date.now() + 4 * 60 * 1000 };
for (const map of Object.values(maps)) for (const n of map.npcs) { n.home = { x: n.x, y: n.y }; n.dir = 'down'; n.moveTick = rand(0, 30); }
const WORLD_VERSION = 3;   // bump when the map layout changes so old saves start in town
const NPC_NAMES = {};
for (const map of Object.values(maps)) for (const n of map.npcs) NPC_NAMES[n.id] = n.name;
const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
const CHEST_COOLDOWN = 10 * 60 * 1000;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function occupied(mapId, x, y, ignore) {
  for (const p of players.values()) if (p !== ignore && p.map === mapId && p.x === x && p.y === y && !p.dead) return true;
  for (const m of monsters.values()) if (m !== ignore && m.map === mapId && m.x === x && m.y === y && !m.dead) return true;
  for (const n of maps[mapId].npcs) if (n.x === x && n.y === y) return true;
  return false;
}
const free = (mapId, x, y, ignore) => walkable(maps[mapId], x, y) && !occupied(mapId, x, y, ignore);

function spawnMonster(mon) {
  const map = maps[mon.map];
  for (let i = 0; i < 200; i++) {
    const x = rand(mon.zone.x0, mon.zone.x1), y = rand(mon.zone.y0, mon.zone.y1);
    if (walkable(map, x, y) && !occupied(mon.map, x, y) && !inSafeZone(map, x, y) && map.tiles[y * map.w + x] !== T.DOOR) {
      Object.assign(mon, { x, y, hp: mon.maxHp, dead: false, target: null, dir: 'down', fx: [] });
      return;
    }
  }
}

for (const map of Object.values(maps)) {
  for (const zone of map.spawns) {
    const def = MONSTERS[zone.type];
    for (let i = 0; i < zone.count; i++) {
      const mon = {
        id: newId('m'), kind: zone.type, name: def.name, map: map.id, zone,
        maxHp: def.hp, hp: def.hp, x: 0, y: 0, dir: 'down', dead: false, fx: [],
        moveTick: rand(0, def.moveEvery), atkCd: 0, respawnAt: 0,
      };
      spawnMonster(mon);
      monsters.set(mon.id, mon);
    }
  }
}

// ---------- Messaging ----------
function send(p, msg) { if (p.ws.readyState === 1) p.ws.send(JSON.stringify(msg)); }
function broadcast(msg, mapId) {
  const s = JSON.stringify(msg);
  for (const p of players.values()) if (!mapId || p.map === mapId) if (p.ws.readyState === 1) p.ws.send(s);
}
function sys(p, text, color = '#ffd86b') { send(p, { t: 'chat', from: null, text, color }); }
const fx = (map, m) => broadcast({ t: 'fx', ...m }, map);

// ---------- Characters ----------
function starterKit(cls) {
  const s = CLASSES[cls].starter;
  const eq = { weapon: makeItem(s.weapon, 0), offhand: makeItem(s.offhand, 0), head: null, chest: makeItem(s.chest, 0), ring: null };
  const inv = Array(INV_SIZE).fill(null);
  inv[0] = { k: 'potion', n: 5 };
  inv[1] = { k: 'manapot', n: CLASSES[cls].res === 'mp' ? 4 : 1 };
  return { eq, inv };
}
function defaultChar(look, cls) {
  const s = maps.overworld.respawns[0];
  return {
    look, cls, map: 'overworld', x: s.x, y: s.y, dir: 'down', level: 1, xp: 0, gold: 20,
    hp: 9999, mp: 9999, en: 100, ...starterKit(cls), talents: {}, quests: {}, chests: {},
    kills: 0, deaths: 0, bossKills: 0, skills: {}, house: false, stash: [], wv: WORLD_VERSION,
  };
}
// Characters from before classes existed get the class picked at login and a fresh kit.
function migrate(c, cls) {
  if (c.cls) return;
  c.cls = cls;
  const old = c.inv || {};
  const kit = starterKit(cls);
  c.eq = kit.eq; c.inv = kit.inv;
  const keep = (k) => { const n = old[k] || 0; if (n) c.inv[c.inv.findIndex((s) => !s)] = { k, n }; };
  keep('bigpotion'); keep('elixir');
  const refund = Object.keys(old).filter((k) => !GOODS[k]).length * 40;
  c.gold = (c.gold || 0) + refund;
  c.talents = {}; c.kills = c.kills || 0; c.deaths = c.deaths || 0; c.bossKills = c.bossKills || 0;
  delete c.weapon; delete c.armor;
}
function nearestRespawn(map, x, y) {
  let best = map.respawns[0], bd = Infinity;
  for (const r of map.respawns) { const d = Math.abs(r.x - x) + Math.abs(r.y - y); if (d < bd) { bd = d; best = r; } }
  return best;
}

// ---------- Derived stats ----------
function talentFx(p) {
  const t = {};
  for (const [id, rank] of Object.entries(p.talents)) {
    const def = TALENT_BY_ID[id];
    if (!def || def.cls !== p.cls) continue;
    for (const [k, v] of Object.entries(def.fx)) {
      if (k === 'spell') (t.spells ||= []).push(v);
      else t[k] = (t[k] || 0) + v * rank;
    }
  }
  return t;
}
const WEAPON_SPEED = { dagger: 380, sword: 450, axe: 560, mace: 500, staff: 520, scythe: 520 };

function refresh(p) {
  const C = CLASSES[p.cls], L = p.level, t = talentFx(p);
  const g = {};
  let wdmg = [1, 3];
  for (const slot of SLOTS) {
    const it = p.eq[slot];
    if (!it) continue;
    for (const [k, v] of Object.entries(itemStats(it))) {
      if (k === 'dmg') wdmg = v; else g[k] = (g[k] || 0) + v;
    }
  }
  const b = {};
  const now = Date.now();
  for (const e of p.fx) if (e.type === 'buff' && e.until > now) for (const [k, v] of Object.entries(e.buff)) b[k] = (b[k] || 0) + v;
  const sum = (k) => (t[k] || 0) + (g[k] || 0) + (b[k] || 0);
  const attr = (k) => Math.round(C.base[k] + C.grow[k] * (L - 1) + (g[k] || 0) + (t[k] || 0));
  const str = attr('str'), dex = attr('dex'), int = attr('int'), vit = attr('vit');
  const primary = C.primary === 'dex' ? dex : C.primary === 'int' ? str * 0.6 + dex * 0.2 : str;
  const bonus = primary * 0.5 + L * 0.5;
  const allDmg = sum('dmgPct');
  const s = {
    str, dex, int, vit,
    maxHp: Math.round((C.hp + C.hpLv * (L - 1) + vit * 4 + (g.hp || 0)) * (1 + (t.hpPct || 0) / 100)),
    maxMp: Math.round((C.mp + C.mpLv * (L - 1) + int * 2 + (g.mp || 0)) * (1 + (t.mpPct || 0) / 100)),
    maxEn: Math.round(100 * (1 + (t.enPct || 0) / 100)),
    dmg: [Math.round(wdmg[0] + bonus), Math.round(wdmg[1] + bonus)],
    spell: Math.round(int * 0.8 + (g.spell || 0) + L * 0.8),
    armor: Math.round(((g.armor || 0) + vit * 0.3 + L) * (1 + sum('defPct') / 100)),
    crit: Math.min(75, 5 + dex * 0.12 + sum('crit') + sum('critPct')),
    critDmg: 150 + sum('critDmg'),
    dodge: Math.min(75, dex * 0.06 + sum('dodge')),
    melee: 1 + (sum('meleePct') + allDmg) / 100,
    spellMul: 1 + (sum('spellPct') + allDmg) / 100,
    heal: 1 + sum('healPct') / 100,
    speed: WEAPON_SPEED[p.eq.weapon ? itemInfo(p.eq.weapon).type : 'sword'] || 450,
    dr: Math.min(100, b.dr || 0), free: !!b.free,
    tfx: t,
  };
  for (const k of ['lifesteal', 'thorns', 'execute', 'shatter', 'cdr', 'mpRegen', 'enRegen', 'dotPct', 'petPct', 'petHp', 'burnChance',
    'poisonChance', 'freezeChance', 'healOnKill', 'enOnKill', 'manaOnKill', 'manaOnHit', 'cheatDeath', 'cleaveHit', 'bleed']) s[k] = sum(k);
  p.s = s;
  p.hp = Math.min(p.hp, s.maxHp); p.mp = Math.min(p.mp, s.maxMp); p.en = Math.min(p.en, s.maxEn);
  p.vdirty = true;
}

function knownSpells(p) {
  const ult = p.s?.tfx.spells || [];
  return Object.entries(SPELLS).filter(([id, sp]) => sp.cls === p.cls && (sp.ult ? ult.includes(id) : sp.lvl <= p.level)).map(([id]) => id);
}
const tmod = (p, id, k) => p.s.tfx[`${id}_${k}`] || 0;
function spellCost(p, id) { const sp = SPELLS[id]; return p.s.free ? 0 : Math.round(sp.cost * (1 - tmod(p, id, 'cost') / 100)); }
function spellCd(p, id) { const sp = SPELLS[id]; return Math.max(0.5, (sp.cd - tmod(p, id, 'cd')) * (1 - (p.s.cdr || 0) / 100)); }

function gearView(p) {
  const v = {};
  for (const [slot, key] of [['weapon', 'w'], ['offhand', 'o'], ['head', 'h'], ['chest', 'c']]) {
    const it = p.eq[slot];
    if (it) { v[key] = it.b; v[key + 'r'] = it.r; }
  }
  if (Object.values(p.eq).some((it) => it?.r === 'legendary')) v.lg = 1;
  return v;
}

function spentInTree(p, tree) { return TALENTS[p.cls][tree].talents.reduce((n, t) => n + (p.talents[t.id] || 0), 0); }
const respecCost = (p) => p.level * 25;
function charPayload(p) {
  const spent = Object.values(p.talents).reduce((a, b) => a + b, 0);
  return {
    t: 'char', cls: p.cls, gold: p.gold, level: p.level, house: !!p.house,
    inv: p.inv.map(describe), eq: Object.fromEntries(SLOTS.map((s) => [s, describe(p.eq[s])])),
    talents: p.talents, points: talentPoints(p.level) - spent, respecCost: respecCost(p),
    spells: knownSpells(p).map((id) => ({ id, ...SPELLS[id], cost: spellCost(p, id), cd: spellCd(p, id) })),
    stats: {
      str: p.s.str, dex: p.s.dex, int: p.s.int, vit: p.s.vit, dmg: p.s.dmg, spell: p.s.spell, armor: p.s.armor,
      crit: +p.s.crit.toFixed(1), critDmg: p.s.critDmg, dodge: +p.s.dodge.toFixed(1), lifesteal: p.s.lifesteal,
      melee: Math.round((p.s.melee - 1) * 100), spellPct: Math.round((p.s.spellMul - 1) * 100), heal: Math.round((p.s.heal - 1) * 100),
    },
    record: { kills: p.kills, deaths: p.deaths, bossKills: p.bossKills },
    skills: Object.fromEntries(Object.keys(SKILLS).map((k) => { const xp = p.skills[k] || 0, lv = skillLevel(xp); return [k, { lv, xp, cur: skillXpAt(lv), next: skillXpAt(lv + 1) }]; })),
    repairCost: repairCost(p),
    ...questInfo(p),
  };
}
const vitals = (p) => ({ t: 'vit', hp: p.hp, maxHp: p.s.maxHp, mp: Math.floor(p.mp), maxMp: p.s.maxMp, en: Math.floor(p.en), maxEn: p.s.maxEn,
  xp: p.xp, xpNext: xpForLevel(p.level), level: p.level });
const charDirty = (p) => { p.cdirty = true; };

// ---------- Quests ----------
const questNeed = (q) => (q.type === 'kill' ? q.count : 1);
const turninOf = (q) => q.turnin || q.giver;
function questOffers(p, npcId) {
  return QUESTS.filter((q) => q.giver === npcId && !p.quests[q.id] && p.level >= q.level && (!q.requires || p.quests[q.requires]?.state === 'done'));
}
function questReady(q, s) { return s.state === 'active' && (q.type === 'talk' || s.progress >= questNeed(q)); }
function questInfo(p) {
  const active = [], turnins = new Set(), offers = new Set();
  for (const [id, s] of Object.entries(p.quests)) {
    const q = QUEST_BY_ID[id];
    if (!q || s.state !== 'active') continue;
    const ready = questReady(q, s);
    if (ready) turnins.add(turninOf(q));
    active.push({ id, title: q.title, progress: s.progress, need: questNeed(q), ready, type: q.type,
      target: q.type === 'kill' ? MONSTERS[q.target].name : null, turnin: NPC_NAMES[turninOf(q)] });
  }
  for (const q of QUESTS) if (questOffers(p, q.giver).includes(q)) offers.add(q.giver);
  return { quests: active, offers: [...offers], turnins: [...turnins] };
}
function questView(q) {
  const items = Object.entries(q.rewards.items || {}).map(([k, n]) => (n > 1 ? `${n}× ${GOODS[k].name}` : GOODS[k].name));
  if (q.rewards.gear) items.push(`a ${q.rewards.gear.rarity} ${q.rewards.gear.slot === 'chest' ? 'armour' : q.rewards.gear.slot} for your class`);
  return {
    id: q.id, title: q.title,
    objective: q.type === 'kill' ? `Defeat ${q.count > 1 ? `${q.count} ` : ''}${MONSTERS[q.target].name}${q.count > 1 ? 's' : ''}` : `Speak to ${NPC_NAMES[q.turnin]}`,
    rewards: { xp: q.rewards.xp, gold: q.rewards.gold, items },
  };
}
function questKill(p, kind) {
  for (const [id, s] of Object.entries(p.quests)) {
    const q = QUEST_BY_ID[id];
    if (!q || s.state !== 'active' || q.type !== 'kill' || q.target !== kind || s.progress >= q.count) continue;
    s.progress++;
    charDirty(p);
    if (s.progress >= q.count) sys(p, `${q.title}: objective complete! Return to ${NPC_NAMES[turninOf(q)]}.`, '#ffe680');
  }
}

// ---------- Inventory ----------
function addItem(p, it) {
  if (!isEquip(it)) {
    const stack = p.inv.find((s) => s && !isEquip(s) && s.k === it.k && s.n < 99);
    if (stack) { stack.n += it.n; charDirty(p); return true; }
  }
  const i = p.inv.findIndex((s) => !s);
  if (i < 0) return false;
  p.inv[i] = it; charDirty(p);
  return true;
}
function giveOrDrop(p, it) {
  if (addItem(p, it)) return true;
  dropItem(p.map, p.x, p.y, it, null);
  sys(p, 'Your bag is full. The item fell to the ground.', '#ff9a6a');
  return false;
}
function dropItem(map, x, y, it, owner) {
  const id = newId('d');
  drops.set(id, { id, map, x, y, item: it, owner: owner?.id || null, ownerUntil: Date.now() + 20000, expires: Date.now() + 180000 });
}
const itemLabel = (it) => (isEquip(it) ? itemInfo(it).name : `${it.n > 1 ? `${it.n}× ` : ''}${GOODS[it.k].name}`);

// ---------- Chests ----------
const CHEST_LOOT = {
  1: { gold: [10, 25], goods: [['potion', 2, 1], ['manapot', 1, 0.5]], gear: [1, 0.25, [50, 40, 10, 0, 0]] },
  2: { gold: [25, 60], goods: [['potion', 3, 1], ['bigpotion', 1, 0.5]], gear: [6, 0.4, [30, 45, 22, 3, 0]] },
  3: { gold: [60, 140], goods: [['bigpotion', 2, 1], ['bigmana', 1, 0.5]], gear: [11, 0.55, [10, 45, 35, 10, 0]] },
  4: { gold: [150, 320], goods: [['elixir', 2, 1], ['bigmana', 2, 1]], gear: [17, 0.75, [0, 30, 50, 20, 0]] },
};
function openChest(p, map, x, y) {
  const chest = map.chests.find((c) => c.x === x && c.y === y);
  if (!chest) return;
  const key = `${map.id}:${x},${y}`, now = Date.now();
  if (now - (p.chests[key] || 0) < CHEST_COOLDOWN) {
    const mins = Math.ceil((CHEST_COOLDOWN - (now - p.chests[key])) / 60000);
    return sys(p, `The chest is empty. It refills in about ${mins} minute${mins > 1 ? 's' : ''}.`, '#c8b890');
  }
  p.chests[key] = now;
  const loot = CHEST_LOOT[chest.tier], got = [];
  const gold = rand(loot.gold[0], loot.gold[1]);
  p.gold += gold; got.push(`${gold} gold`);
  for (const [k, n, chance] of loot.goods) if (Math.random() < chance) { giveOrDrop(p, { k, n }); got.push(n > 1 ? `${n}× ${GOODS[k].name}` : GOODS[k].name); }
  const [ilvl, chance, weights] = loot.gear;
  if (Math.random() < chance) {
    const it = randomDrop(ilvl, weights, p.cls);
    giveOrDrop(p, it); got.push(itemLabel(it));
  }
  fx(map.id, { kind: 'chest', x, y, id: p.id, tier: chest.tier });
  sys(p, `Treasure! You found ${got.join(', ')}.`, '#ffd700');
  charDirty(p);
}

// Where a map sits in the overworld, for the world map (M)
function worldPos(m) {
  if (m.id === 'overworld') return null;
  if (m.id === 'hearth' || m.home) return { x: 88, y: 54 };
  const out = m.portals.find((q) => q.to === 'overworld');
  return out ? { x: out.tx, y: out.ty - 1 } : null;
}
function mapPayload(mapId) {
  const m = maps[mapId];
  return { t: 'map', id: m.id, name: m.name, w: m.w, h: m.h, tiles: m.tiles, buildings: m.buildings, theme: m.theme,
    regions: m.regions, biomeGrid: m.biomeGrid, biomeRegions: m.biomeRegions, landmarks: m.landmarks, style: m.style, home: !!m.home, worldPos: worldPos(m),
    npcs: m.npcs.map(({ id, name, x, y, look, dir }) => ({ id, name, x, y, look, dir })) };
}

function persist(p) {
  const acc = accounts[p.name.toLowerCase()];
  if (!acc) return;
  acc.char = {
    look: p.look, cls: p.cls, map: p.map, x: p.x, y: p.y, dir: p.dir, level: p.level, xp: p.xp, gold: p.gold,
    hp: p.hp, mp: Math.floor(p.mp), en: Math.floor(p.en), inv: p.inv, eq: p.eq, talents: p.talents,
    quests: p.quests, chests: p.chests, kills: p.kills, deaths: p.deaths, bossKills: p.bossKills, skills: p.skills, house: !!p.house, stash: p.stash, pity: p.pity || {}, wv: WORLD_VERSION,
  };
  accountsDirty = true;
}

function changeMap(p, mapId, x, y) {
  stopGather(p); cancelTrade(p, 'The trade was cancelled.');
  p.map = mapId; p.x = x; p.y = y;
  for (const m of monsters.values()) if (m.owner === p.id) { m.map = mapId; m.x = x; m.y = y; m.target = null; }
  send(p, mapPayload(mapId));
  sys(p, `You enter ${maps[mapId].name}.`, '#9fd3ff');
}

function gainXp(p, amount) {
  if (p.level >= MAX_LEVEL) return;
  p.xp += amount;
  while (p.xp >= xpForLevel(p.level) && p.level < MAX_LEVEL) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    refresh(p);
    p.hp = p.s.maxHp; p.mp = p.s.maxMp; p.en = p.s.maxEn;
    fx(p.map, { kind: 'levelup', x: p.x, y: p.y, id: p.id });
    broadcast({ t: 'chat', from: null, text: `${p.name} reached level ${p.level}!`, color: '#7dff9b' });
    const sp = Object.values(SPELLS).find((s) => s.cls === p.cls && !s.ult && s.lvl === p.level);
    if (sp) sys(p, `You learned a new spell: ${sp.name}!`, '#c8a0ff');
    sys(p, 'You gained a talent point! Press T to open your talents.', '#ffe680');
    charDirty(p);
  }
  p.vdirty = true;
}

// ---------- Effects ----------
const has = (e, type) => e.fx.some((f) => f.type === type && f.until > Date.now());
function addFx(e, f) {
  if (f.type === 'stun' || f.type === 'slow' || f.type === 'vuln') e.fx = e.fx.filter((o) => o.type !== f.type || o.until > f.until);
  if (f.type === 'dot' || f.type === 'hot') e.fx = e.fx.filter((o) => !(o.type === f.type && o.kind === f.kind && o.src === f.src));
  if (f.type === 'buff') e.fx = e.fx.filter((o) => !(o.type === 'buff' && o.spell === f.spell));
  e.fx.push(f);
}
function statusList(e) {
  const now = Date.now(), out = new Set();
  for (const f of e.fx) {
    if (f.until <= now) continue;
    if (f.type === 'dot' || f.type === 'hot') out.add(f.kind); else if (f.type === 'buff') out.add(f.spell); else out.add(f.type);
  }
  return [...out];
}

// ---------- Combat ----------
function dealToMonster(p, mon, amount, o = {}) {
  if (mon.dead || mon.owner) return 0;
  const def = MONSTERS[mon.kind];
  let dmg = amount;
  const vuln = mon.fx.find((f) => f.type === 'vuln' && f.until > Date.now());
  if (vuln) dmg *= 1 + vuln.pct / 100;
  if (p.s.shatter && (has(mon, 'stun') || has(mon, 'slow'))) dmg *= 1 + p.s.shatter / 100;
  if (p.s.execute && mon.hp < mon.maxHp * 0.3) dmg *= 1 + p.s.execute / 100;
  if (o.school === 'phys') dmg *= 1 - def.def / (def.def + 30);
  else if (o.school === 'spell') dmg *= 1 - def.def / (def.def + 70);
  dmg = Math.max(1, Math.round(dmg));
  mon.hp -= dmg;
  if (!mon.target) mon.target = p.id;
  const ls = p.s.lifesteal || 0;
  if (ls > 0 && o.school !== 'dot') healPlayer(p, dmg * ls / 100, true);
  fx(mon.map, { kind: 'dmg', x: mon.x, y: mon.y, value: dmg, crit: !!o.crit, color: o.color || (o.crit ? '#ffea00' : '#ffffff'),
    target: mon.id, src: o.srcId || p.id, mkind: mon.kind, school: o.school });
  if (mon.hp <= 0) killMonster(mon, p);
  return dmg;
}

function rollCrit(p, bonus = 0) { return Math.random() * 100 < p.s.crit + bonus; }
function weaponRoll(p) { return rand(p.s.dmg[0], p.s.dmg[1]); }

// Proc effects for a weapon hit
function onHitProcs(p, mon, dmg, crit) {
  const now = Date.now();
  if (p.s.manaOnHit) p.mp = Math.min(p.s.maxMp, p.mp + p.s.maxMp * p.s.manaOnHit / 100);
  if (mon.dead) return;
  if (p.s.burnChance && Math.random() * 100 < p.s.burnChance) addFx(mon, { type: 'dot', kind: 'burn', src: p.id, until: now + 4050, next: now + 1000, dmg: Math.max(1, Math.round(p.s.spell * 0.25 * (1 + p.s.dotPct / 100))) });
  if (p.s.poisonChance && Math.random() * 100 < p.s.poisonChance) addFx(mon, { type: 'dot', kind: 'poison', src: p.id, until: now + 5050, next: now + 1000, dmg: Math.max(1, Math.round(dmg * 0.25 * (1 + p.s.dotPct / 100))) });
  if (p.s.freezeChance && Math.random() * 100 < p.s.freezeChance) { addFx(mon, { type: 'stun', until: now + 1500 }); fx(mon.map, { kind: 'status', x: mon.x, y: mon.y, text: 'Frozen!', color: '#9ae0ff' }); }
  if (crit && p.s.bleed) addFx(mon, { type: 'dot', kind: 'bleed', src: p.id, until: now + 4050, next: now + 1000, dmg: Math.max(1, Math.round(dmg * p.s.bleed / 100 / 4)) });
}

function meleeHit(p, mon, power, o = {}) {
  let dmg = weaponRoll(p) * power * p.s.melee * (1 + (o.mod || 0) / 100);
  if (o.holy) dmg += p.s.spell * o.holy * p.s.spellMul;
  const crit = rollCrit(p, o.critBonus || 0);
  if (crit) dmg *= p.s.critDmg / 100;
  const dealt = dealToMonster(p, mon, dmg, { school: 'phys', crit, color: o.color && !crit ? o.color : undefined });
  onHitProcs(p, mon, dealt, crit);
  if (p.eq.weapon && Math.random() < 0.03) wear(p, 'weapon');
  return dealt;
}

function healPlayer(p, amount, quiet) {
  if (p.dead) return 0;
  const before = p.hp;
  p.hp = Math.min(p.s.maxHp, Math.round(p.hp + amount));
  const gained = p.hp - before;
  p.vdirty = true;
  if (!quiet && gained > 0) fx(p.map, { kind: 'heal', x: p.x, y: p.y, value: `+${gained}`, color: '#7dff9b', target: p.id });
  return gained;
}

function hurtPlayer(p, raw, src, o = {}) {
  if (p.dead) return;
  const now = Date.now();
  p.lastHurt = now;
  if (!o.pure && Math.random() * 100 < p.s.dodge) { fx(p.map, { kind: 'status', x: p.x, y: p.y, text: 'Dodge', color: '#c8d8ff' }); return; }
  if (p.s.dr >= 100) { fx(p.map, { kind: 'status', x: p.x, y: p.y, text: 'Immune', color: '#fff6c0' }); return; }
  const lvl = src ? MONSTERS[src.kind]?.level || 1 : 1;
  let dmg = (o.pure ? raw : raw * (1 - p.s.armor / (p.s.armor + 40 + lvl * 5))) * (1 - p.s.dr / 100);
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg;
  p.vdirty = true;
  fx(p.map, { kind: 'dmg', x: p.x, y: p.y, value: dmg, color: o.color || '#ff5b5b', target: p.id, src: src?.id });
  if (src && p.s.thorns && !src.dead) dealToMonster(p, src, Math.max(1, Math.round(dmg * p.s.thorns / 100)), { color: '#ffb0b0' });
  if (Math.random() < 0.05) wear(p, ['head', 'chest', 'offhand'][rand(0, 2)]);
  if (p.hp <= 0) {
    if (p.s.cheatDeath && now - (p.cheatAt || 0) > 120000) {
      p.cheatAt = now; p.hp = Math.round(p.s.maxHp * p.s.cheatDeath / 100);
      fx(p.map, { kind: 'status', x: p.x, y: p.y, text: 'Saved by the light!', color: '#fff6c0' });
      return;
    }
    p.hp = 0;
    killPlayer(p, src ? src.name : 'the darkness');
  }
}

function wear(p, slot) {
  const it = p.eq[slot];
  if (!it || it.d <= 0) return;
  it.d--;
  if (it.d === 0) { sys(p, `Your ${itemInfo(it).name} broke! Repair it in your character window.`, '#ff7b7b'); refresh(p); }
  charDirty(p);
}

function killPlayer(p, killerName) {
  p.dead = true;
  stopGather(p); cancelTrade(p, `${p.name} has fallen. The trade was cancelled.`);
  p.deaths++;
  const lost = Math.floor(p.gold * 0.1);
  p.gold -= lost;
  for (const slot of SLOTS) { const it = p.eq[slot]; if (it) it.d = Math.max(0, it.d - Math.ceil(maxDur(parseBase(it.b).tier) * 0.1)); }
  p.fx = [];
  for (const m of [...monsters.values()]) if (m.owner === p.id) despawnMinion(m);
  sys(p, `You were slain by ${killerName} and dropped ${lost} gold. Your equipment was damaged.`, '#ff7b7b');
  refresh(p); charDirty(p);
  setTimeout(() => {
    if (!players.has(p.id)) return;
    p.dead = false;
    p.hp = p.s.maxHp; p.mp = p.s.maxMp; p.en = p.s.maxEn;
    const r = nearestRespawn(maps[p.map], p.x, p.y);
    p.x = r.x; p.y = r.y;
    p.vdirty = true;
  }, 3000);
}

// Boss loot is a real roll: 1-3 pieces in different slots, mostly uncommon/rare,
// epics are a treat, a lucky piece can be one tier higher, and the boss favours
// its own slots. Legendaries start at 2% and grow 0.6% for every kill without one
// (per player and boss), so bad luck never lasts forever.
const BOSS_RARITY = [14, 40, 32, 13, 0];
function bossLoot(mon, def, killer, drop) {
  const roll = Math.random();
  const count = roll < 0.4 ? 1 : roll < 0.82 ? 2 : 3;
  const slots = ['weapon', 'offhand', 'head', 'chest', 'ring'];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    let slot = def.favor && Math.random() < 0.55 ? def.favor[rand(0, def.favor.length - 1)] : slots[rand(0, slots.length - 1)];
    if (used.has(slot)) slot = slots.find((s) => !used.has(s)) || slot;
    used.add(slot);
    drop(randomDrop(def.level, BOSS_RARITY, killer.cls, { slot, tierUp: Math.random() < 0.06 }));
  }
  if (def.trophy && Math.random() < 0.35) dropItem(mon.map, mon.x, mon.y, { k: def.trophy, n: 1 }, killer);
  if (Math.random() < 0.25) dropItem(mon.map, mon.x, mon.y, { k: def.level >= 18 ? 'elixir' : 'bigpotion', n: rand(1, 3) }, killer);
  killer.pity = killer.pity || {};
  const misses = killer.pity[mon.kind] || 0;
  if (def.legendaries && Math.random() < Math.min(0.2, 0.02 + misses * 0.006)) {
    const owned = new Set([...killer.inv, ...Object.values(killer.eq), ...(killer.stash || [])].filter((it) => it?.lg).map((it) => it.lg));
    const fresh = def.legendaries.filter((k) => !owned.has(k));
    const pool = fresh.length && Math.random() < 0.75 ? fresh : def.legendaries;
    const lg = makeLegendary(pool[rand(0, pool.length - 1)]);
    drop(lg);
    killer.pity[mon.kind] = 0;
    broadcast({ t: 'chat', from: null, text: `★ ${killer.name} found the legendary ${LEGENDARIES[lg.lg].name}! ★`, color: RARITY_COLOR.legendary });
  } else if (def.legendaries) killer.pity[mon.kind] = misses + 1;
  broadcast({ t: 'chat', from: null, text: `${killer.name} has defeated ${def.name}!`, color: '#ff9cf0' });
}

function killMonster(mon, killer) {
  const def = MONSTERS[mon.kind];
  mon.dead = true;
  fx(mon.map, { kind: 'death', x: mon.x, y: mon.y, mkind: mon.kind, id: mon.id, dir: mon.dir });
  mon.respawnAt = Date.now() + def.respawn * 1000;
  mon.fx = [];
  killer.kills++;
  if (mon.temp) { gainXp(killer, Math.round(def.xp / 3)); charDirty(killer); return; }
  if (def.boss) killer.bossKills++;
  gainXp(killer, def.xp);
  questKill(killer, mon.kind);
  if (killer.s.healOnKill) healPlayer(killer, killer.s.maxHp * killer.s.healOnKill / 100);
  if (killer.s.enOnKill) killer.en = Math.min(killer.s.maxEn, killer.en + killer.s.enOnKill);
  if (killer.s.manaOnKill) killer.mp = Math.min(killer.s.maxMp, killer.mp + killer.s.maxMp * killer.s.manaOnKill / 100);
  // Loot
  dropItem(mon.map, mon.x, mon.y, { k: 'gold', n: rand(def.gold[0], def.gold[1]) }, killer);
  const drop = (it) => {
    dropItem(mon.map, mon.x, mon.y, it, killer);
    if (it.r === 'epic' || it.r === 'legendary') fx(mon.map, { kind: 'bigdrop', x: mon.x, y: mon.y, r: it.r });
  };
  if (def.boss) {
    bossLoot(mon, def, killer, drop);
  } else if (Math.random() < (def.loot || 0)) {
    drop(randomDrop(def.level, def.elite ? [40, 35, 18, 7, 0] : [62, 27, 9, 2, 0], killer.cls));
  } else if (def.elite && Math.random() < 0.0015) {
    const keys = Object.keys(LEGENDARIES);
    drop(makeLegendary(keys[rand(0, keys.length - 1)]));
  }
  if (Math.random() < 0.12) {
    const k = def.level >= 18 ? (Math.random() < 0.5 ? 'elixir' : 'bigmana') : def.level >= 8 ? (Math.random() < 0.5 ? 'bigpotion' : 'bigmana') : (Math.random() < 0.6 ? 'potion' : 'manapot');
    dropItem(mon.map, mon.x, mon.y, { k, n: 1 }, killer);
  }
  charDirty(killer);
}

// ---------- Targeting ----------
function hostileAt(mapId, x, y) {
  for (const m of monsters.values()) if (!m.dead && !m.owner && m.map === mapId && m.x === x && m.y === y) return m;
  return null;
}
function findTarget(p, range) {
  const cur = p.target && monsters.get(p.target);
  if (cur && !cur.dead && !cur.owner && cur.map === p.map && dist(cur, p) <= range) return cur;
  const [dx, dy] = DIRS[p.dir];
  let best = null, bs = Infinity;
  for (const m of monsters.values()) {
    if (m.dead || m.owner || m.map !== p.map) continue;
    const d = dist(m, p);
    if (d > range) continue;
    const ahead = (m.x - p.x) * dx + (m.y - p.y) * dy > 0 ? 0 : 3;
    if (d + ahead < bs) { bs = d + ahead; best = m; }
  }
  return best;
}
const monstersNear = (mapId, c, r) => [...monsters.values()].filter((m) => !m.dead && !m.owner && m.map === mapId && cheb(m, c) <= r);
const alliesNear = (p, r) => [...players.values()].filter((q) => !q.dead && q.map === p.map && dist(q, p) <= r);

// ---------- Spells ----------
function castSpell(p, id) {
  const sp = SPELLS[id];
  const now = Date.now();
  if (!sp || p.dead || !knownSpells(p).includes(id)) return;
  if ((p.cds[id] || 0) > now || has(p, 'stun')) return;
  if (now - (p.lastCast || 0) < 300) return;
  const cost = spellCost(p, id);
  if (p[sp.res] < cost) return sys(p, sp.res === 'mp' ? 'Not enough mana.' : 'You are too tired!', '#9fc8ff');
  const ok = SPELL_KINDS[sp.kind](p, sp, id, now);
  if (ok === false) return;
  p[sp.res] -= cost;
  p.lastCast = now;
  p.cds[id] = now + spellCd(p, id) * 1000;
  send(p, { t: 'cd', spell: id, ms: spellCd(p, id) * 1000 });
  p.vdirty = true;
}

const spellDmg = (p, sp, id) => (p.s.spell * (sp.power || 0) + (sp.flat || 0)) * p.s.spellMul * (1 + tmod(p, id, 'dmg') / 100);
function spellHit(p, mon, sp, id) {
  let dmg = spellDmg(p, sp, id);
  if (sp.weapon) dmg += weaponRoll(p) * sp.weapon * p.s.melee;
  const crit = rollCrit(p);
  if (crit) dmg *= p.s.critDmg / 100;
  const dealt = dmg > 0 ? dealToMonster(p, mon, dmg, { school: 'spell', crit, color: crit ? undefined : sp.color }) : 0;
  const now = Date.now();
  const stun = (sp.stun || 0) + tmod(p, id, 'stun');
  if (stun && !mon.dead) addFx(mon, { type: 'stun', until: now + stun * 1000 });
  if (sp.slow && !mon.dead) addFx(mon, { type: 'slow', until: now + (sp.slow + tmod(p, id, 'dur')) * 1000 });
  if (sp.drain && dealt) healPlayer(p, dealt * sp.drain / 100 * p.s.heal);
  const burnChance = id === 'fireball' ? p.s.tfx.burnChance || 0 : sp.burn ? 100 : 0;
  if (burnChance && !mon.dead && Math.random() * 100 < burnChance) {
    addFx(mon, { type: 'dot', kind: 'burn', src: p.id, until: now + 4050, next: now + 1000, dmg: Math.max(1, Math.round(p.s.spell * 0.15 * p.s.spellMul * (1 + p.s.dotPct / 100))) });
  }
  if (sp.dot && !mon.dead) applyDot(p, mon, sp, id);
  return dealt;
}
function applyDot(p, mon, sp, id) {
  const now = Date.now();
  const ticks = sp.dot.ticks + Math.floor(tmod(p, id, 'dur'));
  const base = sp.dot.weaponBased ? (p.s.dmg[0] + p.s.dmg[1]) / 2 * p.s.melee : p.s.spell * p.s.spellMul;
  const dmg = Math.max(1, Math.round(base * sp.dot.power * (1 + p.s.dotPct / 100) * (1 + tmod(p, id, 'dmg') / 100)));
  addFx(mon, { type: 'dot', kind: id === 'poisonblade' ? 'poison' : 'curse', src: p.id, until: now + ticks * 1000 + 50, next: now + 1000, dmg });
}

const SPELL_KINDS = {
  melee(p, sp, id) {
    const [tx, ty] = DIRS[p.dir];
    let mon = hostileAt(p.map, p.x + tx, p.y + ty);
    if (!mon) { const t = p.target && monsters.get(p.target); if (t && !t.dead && !t.owner && t.map === p.map && dist(t, p) === 1) mon = t; }
    if (!mon) { sys(p, 'You need an enemy right next to you.', '#c8b890'); return false; }
    faceTo(p, mon);
    fx(p.map, { kind: 'swing', id: p.id, x: mon.x, y: mon.y, color: sp.color });
    p.target = mon.id;
    const dealt = meleeHit(p, mon, sp.power, { mod: tmod(p, id, 'dmg'), critBonus: sp.critBonus, holy: sp.holy, color: sp.color });
    const now = Date.now();
    if (sp.healPct && dealt) healPlayer(p, dealt * sp.healPct / 100 * p.s.heal);
    if (sp.stun && !mon.dead) { addFx(mon, { type: 'stun', until: now + (sp.stun + tmod(p, id, 'dur')) * 1000 }); fx(p.map, { kind: 'status', x: mon.x, y: mon.y, text: 'Stunned!', color: '#ffe680' }); }
    if (sp.dot && !mon.dead) applyDot(p, mon, sp, id);
    fx(p.map, { kind: 'spell', spell: id, x: mon.x, y: mon.y, color: sp.color, shape: 'impact' });
  },
  cleave(p, sp, id) {
    fx(p.map, { kind: 'spell', spell: id, x: p.x, y: p.y, color: sp.color, shape: 'whirl', r: 1 });
    for (const m of monstersNear(p.map, p, 1)) meleeHit(p, m, sp.power, { mod: tmod(p, id, 'dmg') });
  },
  bolt(p, sp, id) {
    const mon = findTarget(p, (sp.range || 6) + tmod(p, id, 'range'));
    if (!mon) { send(p, { t: 'fx', kind: 'status', x: p.x, y: p.y, text: 'No target in range', color: '#c8b890' }); return false; }
    p.target = mon.id; faceTo(p, mon);
    fx(p.map, { kind: 'spell', spell: id, from: p.id, x0: p.x, y0: p.y, x: mon.x, y: mon.y, color: sp.color, shape: 'bolt' });
    setTimeout(() => { if (players.has(p.id) && !mon.dead) spellHit(p, mon, sp, id); }, Math.min(400, dist(p, mon) * 45));
  },
  aoeSelf(p, sp, id) {
    const r = sp.radius;
    fx(p.map, { kind: 'spell', spell: id, x: p.x, y: p.y, color: sp.color, shape: 'nova', r });
    const now = Date.now();
    for (const m of monstersNear(p.map, p, r)) {
      if (sp.ticks) {
        addFx(m, { type: 'dot', kind: 'holy', src: p.id, until: now + sp.ticks * 1000 + 50, next: now + 1000, dmg: Math.max(1, Math.round(spellDmg(p, sp, id))) });
        if (!m.target) m.target = p.id;
      } else if (sp.power) spellHit(p, m, sp, id);
      else if (sp.dot) { applyDot(p, m, sp, id); if (!m.target) m.target = p.id; }
      if (id === 'frostnova' && tmod(p, id, 'stun') && !m.dead) addFx(m, { type: 'stun', until: now + tmod(p, id, 'stun') * 1000 });
    }
    if (sp.healAllies) for (const q of alliesNear(p, r)) healPlayer(q, spellDmg(p, { power: sp.healAllies }, id) * p.s.heal);
    if (sp.hotAllies) for (const q of alliesNear(p, r)) addFx(q, { type: 'hot', kind: 'hymn', src: p.id, until: now + sp.hotAllies.ticks * 1000 + 50, next: now + 1000, pct: sp.hotAllies.pct * p.s.heal });
  },
  aoeTarget(p, sp, id) {
    const mon = findTarget(p, sp.range);
    if (!mon) { send(p, { t: 'fx', kind: 'status', x: p.x, y: p.y, text: 'No target in range', color: '#c8b890' }); return false; }
    p.target = mon.id; faceTo(p, mon);
    const c = { x: mon.x, y: mon.y };
    fx(p.map, { kind: 'spell', spell: id, from: p.id, x0: p.x, y0: p.y, x: c.x, y: c.y, color: sp.color, shape: 'meteor', r: sp.radius });
    setTimeout(() => {
      if (!players.has(p.id)) return;
      for (const m of monstersNear(p.map, c, sp.radius)) spellHit(p, m, sp, id);
    }, 550);
  },
  buff(p, sp, id) {
    addFx(p, { type: 'buff', spell: id, buff: sp.buff, until: Date.now() + (sp.dur + tmod(p, id, 'dur')) * 1000 });
    refresh(p);
    fx(p.map, { kind: 'spell', spell: id, x: p.x, y: p.y, color: sp.color, shape: 'buff', target: p.id });
    if (sp.taunt) for (const m of monstersNear(p.map, p, sp.taunt)) m.target = p.id;
  },
  heal(p, sp, id) {
    const now = Date.now();
    let tgt = p;
    if (!sp.self) {
      let worst = p.hp / p.s.maxHp;
      for (const q of alliesNear(p, sp.range || 6)) if (q.hp / q.s.maxHp < worst) { worst = q.hp / q.s.maxHp; tgt = q; }
    }
    if (tgt !== p) fx(p.map, { kind: 'spell', spell: id, from: p.id, x0: p.x, y0: p.y, x: tgt.x, y: tgt.y, color: sp.color, shape: 'beam' });
    fx(p.map, { kind: 'spell', spell: id, x: tgt.x, y: tgt.y, color: sp.color, shape: 'heal', target: tgt.id });
    const mul = p.s.heal * (1 + tmod(p, id, 'dmg') / 100);
    if (sp.pctHeal) healPlayer(tgt, tgt.s.maxHp * sp.pctHeal / 100 * mul);
    if (sp.power) healPlayer(tgt, (p.s.spell * sp.power + (sp.flat || 0)) * mul);
    if (sp.hot) {
      const ticks = sp.hot.ticks + Math.floor(tmod(p, id, 'dur'));
      addFx(tgt, { type: 'hot', kind: 'renew', src: p.id, until: now + ticks * 1000 + 50, next: now + 1000, amount: p.s.spell * sp.hot.power * mul });
    }
  },
  blink(p, sp, id) {
    const [dx, dy] = DIRS[p.dir];
    const range = sp.range + tmod(p, id, 'range');
    let tx = p.x, ty = p.y;
    for (let i = 1; i <= range; i++) {
      const nx = p.x + dx * i, ny = p.y + dy * i;
      if (!walkable(maps[p.map], nx, ny)) break;
      if (!occupied(p.map, nx, ny, p)) { tx = nx; ty = ny; }
    }
    if (tx === p.x && ty === p.y) { sys(p, 'There is no room to blink.', '#c8b890'); return false; }
    fx(p.map, { kind: 'spell', spell: id, x0: p.x, y0: p.y, x: tx, y: ty, color: sp.color, shape: 'blink', target: p.id });
    p.x = tx; p.y = ty;
    send(p, { t: 'teleport', x: tx, y: ty });
  },
  step(p, sp, id) {
    const mon = findTarget(p, sp.range);
    if (!mon) { send(p, { t: 'fx', kind: 'status', x: p.x, y: p.y, text: 'No target in range', color: '#c8b890' }); return false; }
    const spots = Object.values(DIRS).map(([dx, dy]) => [mon.x + dx, mon.y + dy]).filter(([x, y]) => free(p.map, x, y, p))
      .sort((a, b) => Math.abs(b[0] - p.x) + Math.abs(b[1] - p.y) - Math.abs(a[0] - p.x) - Math.abs(a[1] - p.y));
    if (!spots.length) { sys(p, 'There is no room next to your target.', '#c8b890'); return false; }
    fx(p.map, { kind: 'spell', spell: id, x0: p.x, y0: p.y, x: spots[0][0], y: spots[0][1], color: sp.color, shape: 'blink', target: p.id });
    p.x = spots[0][0]; p.y = spots[0][1];
    send(p, { t: 'teleport', x: p.x, y: p.y });
    faceTo(p, mon); p.target = mon.id;
    meleeHit(p, mon, sp.power, { mod: tmod(p, id, 'dmg') });
  },
  summon(p, sp, id) {
    const now = Date.now();
    let made = 0;
    const mine = [...monsters.values()].filter((m) => m.owner === p.id).sort((a, b) => a.expires - b.expires);
    while (mine.length && mine.length + sp.count > 5) despawnMinion(mine.shift());
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      if (made >= sp.count) break;
      const x = p.x + dx, y = p.y + dy;
      if (!free(p.map, x, y)) continue;
      const hp = Math.round((40 + p.level * 9) * (1 + (p.s.petHp || 0) / 100));
      const m = {
        id: newId('m'), kind: 'minion', name: `${p.name}'s Skeleton`, map: p.map, owner: p.id, x, y, dir: p.dir,
        maxHp: hp, hp, dead: false, fx: [], moveTick: 0, atkCd: 0, expires: now + (sp.dur + tmod(p, id, 'dur')) * 1000,
        power: p.s.spell * 0.45 * p.s.spellMul * (1 + (p.s.petPct || 0) / 100) + p.level,
      };
      monsters.set(m.id, m);
      fx(p.map, { kind: 'spell', spell: id, x, y, color: sp.color, shape: 'summon' });
      made++;
    }
    if (!made) { sys(p, 'There is no room to raise the dead.', '#c8b890'); return false; }
  },
  debuff(p, sp, id) {
    const mon = findTarget(p, sp.range);
    if (!mon) { send(p, { t: 'fx', kind: 'status', x: p.x, y: p.y, text: 'No target in range', color: '#c8b890' }); return false; }
    p.target = mon.id; faceTo(p, mon);
    fx(p.map, { kind: 'spell', spell: id, from: p.id, x0: p.x, y0: p.y, x: mon.x, y: mon.y, color: sp.color, shape: 'curse' });
    if (sp.dot) applyDot(p, mon, sp, id);
    if (sp.vuln) addFx(mon, { type: 'vuln', pct: sp.vuln, until: Date.now() + sp.dur * 1000 });
    if (!mon.target) mon.target = p.id;
  },
};
function faceTo(p, m) {
  const dx = m.x - p.x, dy = m.y - p.y;
  p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}
function despawnMinion(m) {
  monsters.delete(m.id);
  fx(m.map, { kind: 'death', x: m.x, y: m.y, mkind: 'minion', id: m.id, dir: m.dir });
}

function facing(e) { const [dx, dy] = DIRS[e.dir]; return [e.x + dx, e.y + dy]; }
function nearShop(p) {
  const npc = maps[p.map].npcs.find((n) => n.id === p.shopNpc);
  return npc && npc.shop && dist(npc, p) <= 3 ? npc : null;
}
const shopPrice = (it) => Math.round(itemValue(it) * (parseBase(it.b).type === 'ring' ? 3 : 1.5));
function shopItems(shop) {
  return SHOPS[shop].map((key) => {
    if (GOODS[key]) return { key, k: key, name: GOODS[key].name, desc: GOODS[key].desc, price: GOODS[key].price };
    const [type, tier] = key.split(':');
    const it = makeItem(type, Number(tier));
    return { key, ...describe(it), uid: null, price: shopPrice(it) };
  });
}
function repairCost(p) {
  let c = 0;
  for (const it of [...Object.values(p.eq), ...p.inv]) {
    if (!isEquip(it)) continue;
    const m = maxDur(parseBase(it.b).tier);
    c += (m - it.d) / m * itemValue(it) * 0.25;
  }
  return Math.ceil(c);
}

// ---------- Message handling ----------
function handle(p, msg) {
  const now = Date.now();
  switch (msg.t) {
    case 'move': {
      if (p.dead || !DIRS[msg.dir] || now - p.lastMove < (has(p, 'slow') ? 270 : 140) || has(p, 'stun')) return;
      if (p.gather) stopGather(p);
      p.lastMove = now;
      p.dir = msg.dir;
      const [nx, ny] = facing(p);
      const map = maps[p.map];
      if (!walkable(map, nx, ny) || occupied(p.map, nx, ny, p)) return;
      p.x = nx; p.y = ny;
      const portal = map.portals.find((q) => q.x === nx && q.y === ny);
      if (portal) usePortal(p, portal);
      for (const d of drops.values()) {
        if (d.map !== p.map || d.x !== p.x || d.y !== p.y) continue;
        if (d.owner && d.owner !== p.id && now < d.ownerUntil && players.has(d.owner)) { sys(p, 'That loot belongs to someone else for a few more seconds.', '#c8b890'); continue; }
        if (d.item.k === 'gold') p.gold += d.item.n;
        else if (!addItem(p, d.item)) { sys(p, 'Your bag is full!', '#ff7b7b'); continue; }
        fx(p.map, { kind: 'pickup', id: p.id, x: d.x, y: d.y, item: d.item.k || 'item', amount: d.item.n, name: d.item.k === 'gold' ? null : itemLabel(d.item), r: d.item.r });
        if (isEquip(d.item)) sys(p, `You found ${itemLabel(d.item)}.`, RARITY_COLOR[d.item.r]);
        drops.delete(d.id);
        charDirty(p);
      }
      return;
    }
    case 'face':
      if (DIRS[msg.dir]) p.dir = msg.dir;
      return;
    case 'target': {
      const m = monsters.get(msg.id);
      if (m && !m.owner && m.map === p.map) p.target = m.id;
      return;
    }
    case 'attack': {
      if (p.gather) stopGather(p);
      if (p.dead || now - p.lastAttack < p.s.speed || has(p, 'stun')) return;
      p.lastAttack = now;
      const [tx, ty] = facing(p);
      fx(p.map, { kind: 'swing', id: p.id, x: tx, y: ty });
      const mon = hostileAt(p.map, tx, ty);
      if (!mon) return;
      p.target = mon.id;
      meleeHit(p, mon, 1);
      if (p.s.cleaveHit) {
        const other = monstersNear(p.map, p, 1).find((m) => m !== mon);
        if (other) meleeHit(p, other, p.s.cleaveHit / 100);
      }
      return;
    }
    case 'cast': if (p.gather) stopGather(p); return castSpell(p, msg.spell);
    case 'use': {
      const i = Number(msg.slot);
      const it = p.inv[i];
      if (p.dead || !it) return;
      if (isEquip(it)) return equip(p, i);
      const g = GOODS[it.k];
      if (!g) return;
      if (!g.heal && !g.mana) return sys(p, g.mat ? `${g.name} is a crafting material. Sell it to a merchant or trade it.` : `You can't use ${g.name}.`, '#c8b890');
      if (now - p.lastPotion < 800) return;
      p.lastPotion = now;
      if (g.heal) healPlayer(p, g.heal);
      if (g.mana) { p.mp = Math.min(p.s.maxMp, p.mp + g.mana); fx(p.map, { kind: 'heal', x: p.x, y: p.y, value: `+${g.mana}`, color: '#6ab8ff', target: p.id, mana: true }); }
      if (--it.n <= 0) p.inv[i] = null;
      p.vdirty = true; charDirty(p);
      return;
    }
    case 'quaff': {
      const kinds = msg.kind === 'mana' ? ['manapot', 'bigmana'] : ['potion', 'bigpotion', 'elixir', 'ctrout', 'cmackerel', 'ceel', 'cicefish'];
      const i = p.inv.findIndex((s) => s && !isEquip(s) && kinds.includes(s.k));
      if (i >= 0) handle(p, { t: 'use', slot: i });
      else sys(p, msg.kind === 'mana' ? 'You have no mana potions.' : 'You have no healing potions.', '#c8b890');
      return;
    }
    case 'unequip': {
      const it = p.eq[msg.slot];
      if (!it) return;
      const i = p.inv.findIndex((s) => !s);
      if (i < 0) return sys(p, 'Your bag is full.', '#ff7b7b');
      p.inv[i] = it; p.eq[msg.slot] = null;
      refresh(p); charDirty(p);
      return;
    }
    case 'swap': {
      const a = Number(msg.a), b = Number(msg.b);
      if (!(a >= 0 && a < INV_SIZE && b >= 0 && b < INV_SIZE) || a === b) return;
      const A = p.inv[a], B = p.inv[b];
      if (A && B && !isEquip(A) && !isEquip(B) && A.k === B.k) { B.n += A.n; p.inv[a] = null; }
      else { p.inv[a] = B; p.inv[b] = A; }
      charDirty(p);
      return;
    }
    case 'drop': {
      const i = Number(msg.slot), it = p.inv[i];
      if (!it || p.dead) return;
      p.inv[i] = null;
      dropItem(p.map, p.x, p.y, it, null);
      charDirty(p);
      return;
    }
    case 'sell': {
      const i = Number(msg.slot), it = p.inv[i];
      if (!it) return;
      if (!nearShop(p)) return sys(p, 'You need to be at a merchant to sell.', '#c8b890');
      const one = isEquip(it) ? it : { k: it.k, n: 1 };
      const price = describe(one).value;
      if (isEquip(it) || --it.n <= 0) p.inv[i] = null;
      p.gold += price;
      sys(p, `You sold ${itemLabel(one)} for ${price} gold.`);
      fx(p.map, { kind: 'coins', x: p.x, y: p.y, id: p.id });
      charDirty(p);
      return;
    }
    case 'buy': {
      const npc = nearShop(p);
      if (!npc || !SHOPS[npc.shop].includes(msg.key)) return sys(p, 'You are too far away.');
      let it, price;
      if (GOODS[msg.key]) { it = { k: msg.key, n: 1 }; price = GOODS[msg.key].price; }
      else { const [type, tier] = msg.key.split(':'); it = makeItem(type, Number(tier)); price = shopPrice(it); }
      if (p.gold < price) return sys(p, 'You cannot afford that.', '#ff7b7b');
      if (!addItem(p, it)) return sys(p, 'Your bag is full.', '#ff7b7b');
      p.gold -= price;
      sys(p, `You bought ${itemLabel(it)}.`);
      charDirty(p);
      return;
    }
    case 'repair': {
      const cost = repairCost(p);
      if (!cost) return sys(p, 'Your equipment is in perfect condition.');
      if (p.gold < cost) return sys(p, `Repairing everything costs ${cost} gold. You cannot afford it.`, '#ff7b7b');
      p.gold -= cost;
      for (const it of [...Object.values(p.eq), ...p.inv]) if (isEquip(it)) it.d = maxDur(parseBase(it.b).tier);
      sys(p, `Your equipment was repaired for ${cost} gold.`, '#7dff9b');
      fx(p.map, { kind: 'coins', x: p.x, y: p.y, id: p.id });
      refresh(p); charDirty(p);
      return;
    }
    case 'talent': {
      const t = TALENT_BY_ID[msg.id];
      if (!t || t.cls !== p.cls) return;
      const spent = Object.values(p.talents).reduce((a, b) => a + b, 0);
      if (spent >= talentPoints(p.level)) return sys(p, 'You have no talent points left.', '#c8b890');
      if ((p.talents[t.id] || 0) >= t.max) return;
      if (spentInTree(p, t.tree) < TIER_REQ[t.tier]) return sys(p, `Spend ${TIER_REQ[t.tier]} points in ${TALENTS[p.cls][t.tree].name} to unlock this.`, '#c8b890');
      p.talents[t.id] = (p.talents[t.id] || 0) + 1;
      refresh(p); charDirty(p);
      fx(p.map, { kind: 'talent', x: p.x, y: p.y, id: p.id });
      return;
    }
    case 'respec': {
      const cost = respecCost(p);
      if (!Object.keys(p.talents).length) return;
      if (p.gold < cost) return sys(p, `Resetting your talents costs ${cost} gold.`, '#ff7b7b');
      p.gold -= cost; p.talents = {};
      refresh(p); charDirty(p);
      sys(p, 'Your talents have been reset.', '#ffe680');
      return;
    }
    case 'interact': {
      const [tx, ty] = facing(p);
      const map = maps[p.map];
      const tile = map.tiles[ty * map.w + tx];
      if (tile === T.SIGN) {
        const sign = map.signs.find((g) => g.x === tx && g.y === ty);
        if (sign) send(p, { t: 'dialog', npc: 'Signpost', text: sign.text });
        return;
      }
      if (tile === T.CHEST) return openChest(p, map, tx, ty);
      if (tile === T.STASH) return map.home ? openStash(p) : undefined;
      if (p.gather) { stopGather(p); return; }
      const npc = map.npcs.find((n) => n.x === tx && n.y === ty)
        || map.npcs.find((n) => Math.abs(n.x - p.x) + Math.abs(n.y - p.y) === 1);
      if (!npc) {
        const other = [...players.values()].find((q) => q !== p && q.map === p.map && q.x === tx && q.y === ty && !q.dead);
        if (other) return tradeRequest(p, other);
        return tryGather(p, map, tx, ty, tile);
      }
      npc.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' })[p.dir];
      npc.talkUntil = now + 4000;
      p.dialogNpc = npc.id;
      if (npc.housing) {
        return send(p, { t: 'dialog', npc: npc.name, npcId: npc.id, buy: p.house ? null : `Buy a home (${HOUSE_PRICE} gold)`,
          text: p.house ? 'Welcome back! Every door in Hearthside opens onto your own home. Your storage chest is inside, by the hearth.'
            : `A cosy home with a bed, a hearth for cooking and a storage chest with ${STASH_SIZE} slots. Only ${HOUSE_PRICE} gold, and it is yours forever.` });
      }
      const ready = Object.entries(p.quests).map(([id, s]) => [QUEST_BY_ID[id], s]).find(([q, s]) => q && turninOf(q) === npc.id && questReady(q, s));
      if (ready) return send(p, { t: 'dialog', npc: npc.name, npcId: npc.id, text: ready[0].done, quest: questView(ready[0]), mode: 'turnin', shop: !!npc.shop });
      const offer = questOffers(p, npc.id)[0];
      if (offer) return send(p, { t: 'dialog', npc: npc.name, npcId: npc.id, text: offer.text, quest: questView(offer), mode: 'offer', shop: !!npc.shop });
      const pending = Object.entries(p.quests).map(([id, s]) => [QUEST_BY_ID[id], s]).find(([q, s]) => q && q.giver === npc.id && s.state === 'active');
      if (pending && !npc.shop) {
        const [q, s] = pending;
        return send(p, { t: 'dialog', npc: npc.name, npcId: npc.id, text: q.type === 'kill' ? `How goes it? You have defeated ${s.progress} of ${q.count}.` : `Have you spoken to ${NPC_NAMES[q.turnin]} yet?`, quest: questView(q), mode: 'progress' });
      }
      const line = npc.lines ? npc.lines[rand(0, npc.lines.length - 1)] : npc.greet;
      broadcast({ t: 'chat', from: npc.name, text: line, color: '#d7b8ff', id: npc.id, local: true }, p.map);
      if (npc.shop) { p.shopNpc = npc.id; send(p, { t: 'shop', npc: npc.name, items: shopItems(npc.shop) }); }
      return;
    }
    case 'trade': {
      const npc = maps[p.map].npcs.find((n) => n.id === p.dialogNpc);
      if (!npc || !npc.shop || dist(npc, p) > 2) return;
      p.shopNpc = npc.id;
      send(p, { t: 'shop', npc: npc.name, items: shopItems(npc.shop) });
      return;
    }
    case 'ptrade': return tradeMsg(p, msg);
    case 'worldmap': { const o = mapPayload('overworld'); o.t = 'worldmap'; return send(p, o); }
    case 'buyhouse': {
      const npc = maps[p.map].npcs.find((n) => n.id === p.dialogNpc);
      if (!npc?.housing || dist(npc, p) > 2 || p.house) return;
      if (p.gold < HOUSE_PRICE) return sys(p, `You need ${HOUSE_PRICE} gold to buy a home.`, '#ff7b7b');
      p.gold -= HOUSE_PRICE; p.house = true;
      sys(p, 'You bought a home in Hearthside! Walk through any door here to go inside.', '#7dff9b');
      send(p, { t: 'fx', kind: 'questDone', x: p.x, y: p.y, id: p.id, title: 'A Home of Your Own' });
      charDirty(p); persist(p);
      return;
    }
    case 'stash': return stashMsg(p, msg);
    case 'quest': {
      const q = QUEST_BY_ID[msg.id];
      const npc = maps[p.map].npcs.find((n) => n.id === p.dialogNpc);
      if (!q || !npc || dist(npc, p) > 2) return;
      if (msg.action === 'accept' && questOffers(p, npc.id).includes(q)) {
        p.quests[q.id] = { state: 'active', progress: 0 };
        sys(p, `New quest: ${q.title}`, '#ffe680');
        send(p, { t: 'fx', kind: 'questAccept', x: p.x, y: p.y, title: q.title });
        charDirty(p);
      } else if (msg.action === 'complete' && turninOf(q) === npc.id && p.quests[q.id] && questReady(q, p.quests[q.id])) {
        p.quests[q.id] = { state: 'done', progress: questNeed(q) };
        p.gold += q.rewards.gold;
        for (const [k, n] of Object.entries(q.rewards.items || {})) giveOrDrop(p, { k, n });
        if (q.rewards.gear) {
          const g = q.rewards.gear;
          const it = makeItem(typeFor(p.cls, g.slot), g.tier, g.rarity);
          giveOrDrop(p, it);
          sys(p, `You received ${itemLabel(it)}!`, RARITY_COLOR[it.r]);
        }
        gainXp(p, q.rewards.xp);
        sys(p, `Quest complete: ${q.title}! +${q.rewards.xp} XP, +${q.rewards.gold} gold`, '#7dff9b');
        fx(p.map, { kind: 'questDone', x: p.x, y: p.y, id: p.id, title: q.title });
        charDirty(p);
      }
      return;
    }
    case 'chat': {
      const text = String(msg.text || '').slice(0, 140).trim();
      if (!text || now - p.lastChat < 400) return;
      p.lastChat = now;
      if (text.startsWith('/')) return command(p, text);
      broadcast({ t: 'chat', from: p.name, text, id: p.id, cls: p.cls });
      return;
    }
  }
}

function equip(p, i) {
  const it = p.inv[i];
  const info = itemInfo(it);
  if (!canEquip(p.cls, it)) return sys(p, `A ${CLASSES[p.cls].name} cannot use ${info.name}.`, '#ff7b7b');
  if (p.level < info.req) return sys(p, `You need to be level ${info.req} to use ${info.name}.`, '#ff7b7b');
  p.inv[i] = p.eq[info.slot];
  p.eq[info.slot] = it;
  refresh(p); charDirty(p);
  fx(p.map, { kind: 'equip', x: p.x, y: p.y, id: p.id, r: it.r });
}

function command(p, text) {
  const [cmd, ...rest] = text.split(' ');
  switch (cmd.toLowerCase()) {
    case '/help':
      return sys(p, 'Commands: /who, /w <name> <text> (whisper), /s <text> (say, nearby only), /trade <name>, /skills, /help');
    case '/who':
      return sys(p, `Online (${players.size}): ${[...players.values()].map((q) => `${q.name} [${q.level} ${CLASSES[q.cls].name}]`).join(', ')}`);
    case '/w': {
      const target = [...players.values()].find((q) => q.name.toLowerCase() === (rest[0] || '').toLowerCase());
      const body = rest.slice(1).join(' ');
      if (!target || !body) return sys(p, 'No such player online.');
      send(target, { t: 'chat', from: `${p.name} whispers`, text: body, color: '#f8a' });
      return send(p, { t: 'chat', from: `To ${target.name}`, text: body, color: '#f8a' });
    }
    case '/trade': {
      const target = [...players.values()].find((q) => q.name.toLowerCase() === (rest[0] || '').toLowerCase());
      if (!target || target === p) return sys(p, 'Usage: /trade <name> (they must be close to you).');
      return tradeRequest(p, target);
    }
    case '/skills':
      return sys(p, Object.entries(SKILLS).map(([k, S]) => `${S.name} ${skillLevel(p.skills[k] || 0)}`).join(' · '), '#9fd3ff');
    case '/s': case '/say':
      return broadcast({ t: 'chat', from: p.name, text: rest.join(' '), id: p.id, local: true, color: '#fff' }, p.map);
    case '/g': case '/global':
      return broadcast({ t: 'chat', from: p.name, text: rest.join(' '), id: p.id, cls: p.cls });
    default:
      return sys(p, 'Unknown command. Type /help');
  }
}

function login(ws, msg) {
  const name = String(msg.name || '').trim();
  const pw = String(msg.password || '');
  const cls = CLASSES[msg.cls] ? msg.cls : null;
  if (!/^[A-Za-z0-9_]{3,14}$/.test(name)) return { error: 'Name must be 3–14 characters (letters, digits, _).' };
  if (pw.length < 4 || pw.length > 64) return { error: 'Password must be at least 4 characters.' };
  const key = name.toLowerCase();
  let acc = accounts[key];
  if (!acc) {
    if (!cls) return { error: 'Choose a class for your new hero.' };
    const salt = crypto.randomBytes(16).toString('hex');
    acc = accounts[key] = { name, salt, hash: hashPw(pw, salt), char: defaultChar(Number(msg.look) % 8 || 0, cls) };
    accountsDirty = true;
  } else if (hashPw(pw, acc.salt) !== acc.hash) {
    return { error: 'Wrong password.' };
  }
  if ([...players.values()].some((q) => q.name.toLowerCase() === key)) return { error: 'That character is already logged in.' };
  const c = acc.char;
  if (!c.cls) {
    if (!cls) return { error: 'Your hero needs a class. Pick one and log in again.' };
    migrate(c, cls);
  }
  const p = {
    id: newId('p'), ws, name: acc.name, ...structuredClone(c),
    dead: false, lastMove: 0, lastAttack: 0, lastChat: 0, lastPotion: 0, fx: [], cds: {}, lastHurt: 0,
  };
  p.quests = p.quests || {}; p.chests = p.chests || {}; p.talents = p.talents || {};
  p.inv = Array.from({ length: INV_SIZE }, (_, i) => p.inv?.[i] || null);
  p.eq = Object.fromEntries(SLOTS.map((s) => [s, p.eq?.[s] || null]));
  p.kills = p.kills || 0; p.deaths = p.deaths || 0; p.bossKills = p.bossKills || 0;
  p.skills = p.skills || {};
  p.stash = Array.from({ length: STASH_SIZE }, (_, i) => p.stash?.[i] || null);
  if (p.map?.startsWith('home_')) { if (p.house) ensureHome(p); else p.map = 'hearth'; }
  if (c.wv !== WORLD_VERSION || !maps[p.map] || !walkable(maps[p.map], p.x, p.y)) Object.assign(p, { map: 'overworld', ...maps.overworld.respawns[0] });
  p.hp = p.hp > 0 ? p.hp : 9999; p.mp = p.mp ?? 9999; p.en = p.en ?? 100;
  refresh(p);
  return { player: p };
}


// ---------- Portals, homes and storage ----------
const homeId = (p) => `home_${p.name.toLowerCase()}`;
function ensureHome(p) {
  const id = homeId(p);
  if (!maps[id]) maps[id] = buildHome(id, p.name);
  return id;
}
function usePortal(p, portal) {
  if (portal.to === '@home') {
    if (!p.house) {
      p.y = portal.y + 1;
      send(p, { t: 'teleport', x: p.x, y: p.y });
      return sys(p, 'This door is locked. Speak to Steward Edda to buy a home in Hearthside.', '#c8b890');
    }
    p.homeBack = { map: p.map, x: portal.x, y: portal.y + 1 };
    return changeMap(p, ensureHome(p), 7, 9);
  }
  if (portal.to === '@back') {
    const b = p.homeBack || { map: 'hearth', ...maps.hearth.respawns[0] };
    return changeMap(p, b.map, b.x, b.y);
  }
  changeMap(p, portal.to, portal.tx, portal.ty);
}
function openStash(p) {
  p.stashOpen = true;
  send(p, { t: 'stash', items: p.stash.map(describe) });
}
function stashMsg(p, msg) {
  if (p.map !== homeId(p) || p.dead) return;
  const i = Number(msg.slot);
  const move = (from, to, fi) => {
    const it = from[fi];
    if (!it) return false;
    if (!isEquip(it)) {
      for (const s of to) if (s && !isEquip(s) && s.k === it.k && s.n < 99) { const n = Math.min(99 - s.n, it.n); s.n += n; it.n -= n; if (it.n <= 0) { from[fi] = null; return true; } }
    }
    const e = to.findIndex((s) => !s);
    if (e < 0) return false;
    to[e] = it; from[fi] = null; return true;
  };
  if (msg.action === 'put' && i >= 0 && i < INV_SIZE) { if (!move(p.inv, p.stash, i)) sys(p, 'Your storage chest is full.', '#ff7b7b'); }
  else if (msg.action === 'take' && i >= 0 && i < STASH_SIZE) { if (!move(p.stash, p.inv, i)) sys(p, 'Your bag is full.', '#ff7b7b'); }
  else return;
  charDirty(p); openStash(p);
}

// ---------- Gathering skills ----------
const regrow = [];
const skillLv = (p, k) => skillLevel(p.skills[k] || 0);
function setTile(map, x, y, v) {
  map.tiles[y * map.w + x] = v;
  broadcast({ t: 'tile', map: map.id, x, y, v }, map.id);
}
function skillXp(p, k, xp) {
  const before = skillLv(p, k);
  p.skills[k] = (p.skills[k] || 0) + xp;
  const after = skillLv(p, k);
  if (after > before) {
    sys(p, `Your ${SKILLS[k].name} is now level ${after}!`, '#7dff9b');
    fx(p.map, { kind: 'skillup', x: p.x, y: p.y, id: p.id, skill: k, lv: after });
  }
  charDirty(p);
}
const WATER_TILES = new Set([T.WATER, T.MURK]);
function tryGather(p, map, x, y, tile) {
  let g = null;
  if (TREES[tile]) g = { skill: 'woodcutting', node: TREES[tile] };
  else if (tile === T.ROCK) g = { skill: 'mining', node: ORES[oreAt(map, x, y)] };
  else if (WATER_TILES.has(tile)) g = { skill: 'fishing', node: FISH[fishAt(map, x, y)] };
  else if (tile === T.FIRE) {
    const lv = skillLv(p, 'cooking');
    const raw = p.inv.find((it) => it && !isEquip(it) && RECIPES[it.k]);
    if (!raw) return sys(p, 'You have nothing to cook. Catch some fish first.', '#c8b890');
    if (!p.inv.some((it) => it && !isEquip(it) && RECIPES[it.k] && RECIPES[it.k].lvl <= lv)) return sys(p, `You need Cooking level ${RECIPES[raw.k].lvl} to cook ${GOODS[raw.k].name}.`, '#ff9a6a');
    g = { skill: 'cooking', node: null };
  } else if (tile === T.STUMP) return sys(p, 'Only a stump is left. The tree will grow back soon.', '#c8b890');
  else if (tile === T.RUBBLE) return sys(p, 'This rock is mined out. It will refill soon.', '#c8b890');
  if (!g) return;
  const lv = skillLv(p, g.skill);
  if (g.node && lv < g.node.lvl) return sys(p, `You need ${SKILLS[g.skill].name} level ${g.node.lvl} to gather ${GOODS[g.node.item].name} here.`, '#ff9a6a');
  if (g.node && !p.inv.some((it) => !it || (!isEquip(it) && it.k === g.node.item && it.n < 99))) return sys(p, 'Your bag is full.', '#ff7b7b');
  const ms = actionMs(lv);
  p.gather = { ...g, map: map.id, x, y, tile, next: Date.now() + ms };
  send(p, { t: 'gather', skill: g.skill, ms, label: g.node ? GOODS[g.node.item].name : 'Cooking' });
}
function stopGather(p, why) {
  if (!p.gather) return;
  p.gather = null;
  send(p, { t: 'gather', stop: true });
  if (why) sys(p, why, '#c8b890');
}
function gatherTick(p, now) {
  const g = p.gather;
  if (!g || now < g.next) return;
  const map = maps[p.map];
  if (p.map !== g.map || map.tiles[g.y * map.w + g.x] !== g.tile || Math.abs(p.x - g.x) + Math.abs(p.y - g.y) !== 1) return stopGather(p);
  const lv = skillLv(p, g.skill);
  fx(p.map, { kind: 'gatherhit', id: p.id, x: g.x, y: g.y, skill: g.skill });
  if (g.skill === 'cooking') {
    const i = p.inv.findIndex((it) => it && !isEquip(it) && RECIPES[it.k] && RECIPES[it.k].lvl <= lv);
    if (i < 0) return stopGather(p, 'You have cooked everything you can.');
    const raw = p.inv[i], r = RECIPES[raw.k];
    if (--raw.n <= 0) p.inv[i] = null;
    if (Math.random() < burnChance(lv, r.lvl)) {
      giveOrDrop(p, { k: 'burnt', n: 1 });
      fx(p.map, { kind: 'status', x: p.x, y: p.y, text: 'Burnt!', color: '#a08070' });
      skillXp(p, 'cooking', 1);
    } else {
      giveOrDrop(p, { k: r.out, n: 1 });
      fx(p.map, { kind: 'pickup', id: p.id, x: p.x, y: p.y, item: r.out, amount: 1, name: GOODS[r.out].name });
      skillXp(p, 'cooking', r.xp);
    }
    charDirty(p);
  } else if (Math.random() < successChance(lv, g.node.lvl)) {
    if (!addItem(p, { k: g.node.item, n: 1 })) return stopGather(p, 'Your bag is full.');
    fx(p.map, { kind: 'pickup', id: p.id, x: p.x, y: p.y, item: g.node.item, amount: 1, name: GOODS[g.node.item].name });
    skillXp(p, g.skill, g.node.xp);
    if (g.skill === 'mining' && Math.random() < 0.025 + lv * 0.0005) {
      giveOrDrop(p, { k: 'gem', n: 1 });
      sys(p, 'You found an uncut gem in the rock!', '#c070ff');
      fx(p.map, { kind: 'bigdrop', x: g.x, y: g.y, r: 'epic' });
    }
    const depleteAt = g.skill === 'woodcutting' ? 0.16 : g.skill === 'mining' ? 0.3 : 0;
    if (Math.random() < depleteAt) {
      const v = g.skill === 'woodcutting' ? STUMP_OF[g.tile] : T.RUBBLE;
      setTile(map, g.x, g.y, v);
      regrow.push({ map: map.id, x: g.x, y: g.y, v: g.tile, at: now + REGROW_MS });
      fx(p.map, { kind: g.skill === 'woodcutting' ? 'treefall' : 'rockbreak', x: g.x, y: g.y, tile: g.tile });
      for (const q of players.values()) if (q.gather && q.gather.map === map.id && q.gather.x === g.x && q.gather.y === g.y) stopGather(q, g.skill === 'woodcutting' ? 'The tree falls. A new one will grow in a couple of minutes.' : 'The rock is mined out.');
      return;
    }
  }
  if (!p.gather) return;
  const ms = actionMs(lv);
  p.gather.next = now + ms;
  send(p, { t: 'gather', skill: g.skill, ms, label: g.node ? GOODS[g.node.item].name : 'Cooking' });
}

// ---------- Player trading ----------
const trades = new Map();
function tradeRequest(p, q) {
  if (p.dead || q.dead) return;
  if (q.map !== p.map || dist(p, q) > 6) return sys(p, `${q.name} is too far away to trade.`, '#c8b890');
  if (p.trade || q.trade) return sys(p, `${p.trade ? 'You are' : `${q.name} is`} already trading.`, '#c8b890');
  if (q.invite && q.invite.from === p.id && q.invite.until > Date.now()) return sys(p, `You already asked ${q.name}.`, '#c8b890');
  if (p.invite && p.invite.from === q.id && p.invite.until > Date.now()) return openTrade(q, p);
  q.invite = { from: p.id, until: Date.now() + 30000 };
  send(q, { t: 'ptradeInvite', from: p.id, name: p.name });
  sys(p, `You asked ${q.name} to trade.`, '#9fd3ff');
}
function openTrade(a, b) {
  a.invite = null; b.invite = null;
  const t = { id: newId('t'), a: a.id, b: b.id, offer: { [a.id]: { items: [], gold: 0 }, [b.id]: { items: [], gold: 0 } }, ready: {} };
  trades.set(t.id, t);
  a.trade = t.id; b.trade = t.id;
  stopGather(a); stopGather(b);
  sendTrade(t);
}
function tradeView(t, p) {
  const other = players.get(t.a === p.id ? t.b : t.a);
  const side = (pl) => ({ items: t.offer[pl.id].items.map((o) => ({ slot: o.slot, item: describe(o.ref) })), gold: t.offer[pl.id].gold, ready: !!t.ready[pl.id] });
  return { t: 'ptrade', id: t.id, name: other.name, mine: side(p), theirs: side(other) };
}
function sendTrade(t) { for (const id of [t.a, t.b]) { const p = players.get(id); if (p) send(p, tradeView(t, p)); } }
function cancelTrade(p, why) {
  const t = p.trade && trades.get(p.trade);
  if (!t) return;
  trades.delete(t.id);
  for (const id of [t.a, t.b]) { const q = players.get(id); if (!q) continue; q.trade = null; send(q, { t: 'ptrade', closed: true }); if (why) sys(q, why, '#c8b890'); }
}
function tradeMsg(p, msg) {
  if (msg.action === 'request') { const q = players.get(msg.id); if (q && q !== p) tradeRequest(p, q); return; }
  if (msg.action === 'accept') {
    const q = p.invite && players.get(p.invite.from);
    if (!q || p.invite.until < Date.now()) { p.invite = null; return sys(p, 'That trade offer has expired.', '#c8b890'); }
    if (q.trade || p.trade || q.map !== p.map || dist(p, q) > 8) { p.invite = null; return sys(p, 'The trade could not be started.', '#c8b890'); }
    return openTrade(q, p);
  }
  if (msg.action === 'decline') { const q = p.invite && players.get(p.invite.from); p.invite = null; if (q) sys(q, `${p.name} declined to trade.`, '#c8b890'); return; }
  const t = p.trade && trades.get(p.trade);
  if (!t) return;
  if (msg.action === 'cancel') return cancelTrade(p, `${p.name} cancelled the trade.`);
  const mine = t.offer[p.id];
  if (msg.action === 'offer') {
    const i = Number(msg.slot), it = p.inv[i];
    const at = mine.items.findIndex((o) => o.slot === i);
    if (at >= 0) mine.items.splice(at, 1);
    else if (it && mine.items.length < 12) mine.items.push({ slot: i, ref: it });
    t.ready = {};
  } else if (msg.action === 'gold') {
    mine.gold = Math.max(0, Math.min(p.gold, Math.floor(Number(msg.amount) || 0)));
    t.ready = {};
  } else if (msg.action === 'ready') {
    t.ready[p.id] = true;
    if (t.ready[t.a] && t.ready[t.b]) return finishTrade(t);
  }
  sendTrade(t);
}
function finishTrade(t) {
  const A = players.get(t.a), B = players.get(t.b);
  if (!A || !B) return;
  const valid = (pl) => t.offer[pl.id].items.every((o) => pl.inv[o.slot] === o.ref) && pl.gold >= t.offer[pl.id].gold;
  if (!valid(A) || !valid(B)) return cancelTrade(A, 'The items on offer changed. The trade was cancelled.');
  const freeAfter = (pl) => pl.inv.filter((s) => !s).length + t.offer[pl.id].items.length;
  if (freeAfter(A) < t.offer[B.id].items.length || freeAfter(B) < t.offer[A.id].items.length) return cancelTrade(A, 'Not enough room in a bag. The trade was cancelled.');
  const take = (pl) => t.offer[pl.id].items.map((o) => { pl.inv[o.slot] = null; return o.ref; });
  const fromA = take(A), fromB = take(B);
  for (const it of fromA) B.inv[B.inv.findIndex((s) => !s)] = it;
  for (const it of fromB) A.inv[A.inv.findIndex((s) => !s)] = it;
  const ga = t.offer[A.id].gold, gb = t.offer[B.id].gold;
  A.gold += gb - ga; B.gold += ga - gb;
  trades.delete(t.id);
  for (const pl of [A, B]) { pl.trade = null; send(pl, { t: 'ptrade', closed: true, done: true }); sys(pl, 'Trade complete!', '#7dff9b'); fx(pl.map, { kind: 'coins', x: pl.x, y: pl.y, id: pl.id }); charDirty(pl); }
}

// ---------- Monster spells ----------
function monsterCast(mon, sp, tgt, now) {
  const def = MONSTERS[mon.kind];
  const map = maps[mon.map];
  const enraged = def.boss && mon.hp < mon.maxHp * 0.35;
  mon.cds = mon.cds || {};
  mon.cds[sp.id] = now + sp.cd * 1000 * (enraged ? 0.6 : 1);
  mon.nextCast = now + (def.boss ? (enraged ? 1500 : 2500) : 4500);
  const tiles = [], seen = new Set();
  const add = (x, y) => { const k = x + ',' + y; if (!seen.has(k) && walkable(map, x, y)) { seen.add(k); tiles.push([x, y]); } };
  const area = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (Math.abs(x - cx) + Math.abs(y - cy) <= r + (r >= 2 ? 1 : 0)) add(x, y); };
  const dx = tgt.x - mon.x, dy = tgt.y - mon.y;
  const [ux, uy] = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
  mon.dir = ux > 0 ? 'right' : ux < 0 ? 'left' : uy > 0 ? 'down' : 'up';
  switch (sp.kind) {
    case 'slam': area(mon.x, mon.y, sp.r || 1); break;
    case 'target': area(tgt.x, tgt.y, sp.r || 0); break;
    case 'line': {
      const w = Math.floor((sp.width || 1) / 2);
      for (let i = 1; i <= sp.len; i++) for (let o = -w; o <= w; o++) add(mon.x + ux * i + uy * o, mon.y + uy * i + ux * o);
      break;
    }
    case 'rain': {
      area(tgt.x, tgt.y, 0);
      for (let i = 0; i < 60 && tiles.length < sp.count; i++) area(tgt.x + rand(-3, 3), tgt.y + rand(-3, 3), sp.r || 0);
      break;
    }
  }
  fx(mon.map, { kind: 'telegraph', id: mon.id, tiles, ms: sp.delay, color: sp.color, name: sp.name, boss: !!def.boss, shape: sp.kind });
  if (def.boss && enraged && !mon.enraged) { mon.enraged = true; broadcast({ t: 'chat', from: null, text: `${def.name} becomes enraged!`, color: '#ff5b5b' }, mon.map); }
  mon.castUntil = now + sp.delay + 200;
  setTimeout(() => {
    if (mon.dead || !monsters.has(mon.id)) return;
    if (sp.kind === 'summon') return summonAdds(mon, sp);
    const hit = new Set(tiles.map(([x, y]) => x + ',' + y));
    fx(mon.map, { kind: 'blast', tiles, color: sp.color, shape: sp.kind, x: mon.x, y: mon.y });
    const t = Date.now();
    for (const p of players.values()) {
      if (p.dead || p.map !== mon.map || !hit.has(p.x + ',' + p.y)) continue;
      hurtPlayer(p, def.atk * sp.power * frand(0.9, 1.1), mon);
      if (p.dead) continue;
      if (sp.stun) { addFx(p, { type: 'stun', until: t + sp.stun * 1000 }); fx(p.map, { kind: 'status', x: p.x, y: p.y, text: 'Stunned!', color: '#ffe680' }); }
      if (sp.slow) { addFx(p, { type: 'slow', until: t + sp.slow * 1000 }); fx(p.map, { kind: 'status', x: p.x, y: p.y, text: 'Slowed', color: '#9ae0ff' }); }
      if (sp.dot) addFx(p, { type: 'dot', kind: sp.dot.kind, src: mon.id, until: t + sp.dot.ticks * 1000 + 50, next: t + 1000, dmg: Math.max(1, Math.round(def.atk * sp.dot.power)) });
    }
  }, sp.delay);
}
function summonAdds(mon, sp) {
  const now = Date.now();
  const alive = [...monsters.values()].filter((m) => m.summoner === mon.id && !m.dead).length;
  const map = maps[mon.map];
  let made = 0;
  for (let i = 0; i < 40 && made < Math.min(sp.count, 4 - alive); i++) {
    const x = mon.x + rand(-2, 2), y = mon.y + rand(-2, 2);
    if (!free(mon.map, x, y) || inSafeZone(map, x, y)) continue;
    const def = MONSTERS[sp.summon];
    const m = { id: newId('m'), kind: sp.summon, name: def.name, map: mon.map, zone: mon.zone, maxHp: def.hp, hp: def.hp, x, y, dir: 'down', dead: false, fx: [],
      moveTick: 0, atkCd: 5, temp: true, summoner: mon.id, expires: now + 45000, target: mon.target };
    monsters.set(m.id, m);
    fx(mon.map, { kind: 'spell', spell: 'raise', x, y, color: sp.color, shape: 'summon' });
    made++;
  }
}

// ---------- Game loop ----------
let tick = 0;
every(() => {
  tick++;
  const now = Date.now();
  const second = tick % 10 === 0;

  for (const mon of [...monsters.values()]) {
    if (mon.temp && (mon.dead || now > mon.expires)) {
      if (!mon.dead) fx(mon.map, { kind: 'death', x: mon.x, y: mon.y, mkind: mon.kind, id: mon.id, dir: mon.dir });
      monsters.delete(mon.id); continue;
    }
    if (mon.dead) { if (now >= mon.respawnAt) spawnMonster(mon); continue; }
    // Damage over time and expired effects
    if (mon.fx.length) {
      for (const f of mon.fx) {
        if (f.type !== 'dot' || now < f.next || f.until <= now) continue;
        f.next += 1000;
        const src = players.get(f.src);
        if (src) dealToMonster(src, mon, f.dmg, { school: 'dot', color: { burn: '#ff9a40', poison: '#8aff40', curse: '#9dff8a', bleed: '#ff4040', holy: '#ffe680' }[f.kind] });
        if (mon.dead) break;
      }
      mon.fx = mon.fx.filter((f) => f.until > now);
      if (mon.dead) continue;
    }
    if (mon.owner) { minionAi(mon, now); continue; }
    const def = MONSTERS[mon.kind];
    if (mon.atkCd > 0) mon.atkCd--;
    if (has(mon, 'stun')) continue;
    if (mon.castUntil) { if (now < mon.castUntil) continue; mon.castUntil = 0; }
    const slow = has(mon, 'slow');
    // Find target
    let target = mon.target && players.get(mon.target);
    if (!target || target.dead || target.map !== mon.map || dist(target, mon) > def.aggro * 2) {
      target = null; mon.target = null;
      let best = def.aggro + 1;
      for (const p of players.values()) {
        if (p.dead || p.map !== mon.map || inSafeZone(maps[mon.map], p.x, p.y)) continue;
        const d = dist(p, mon);
        if (d < best && (mon.kind !== 'slime' || d <= 2)) { best = d; target = p; }
      }
      if (target) mon.target = target.id;
    }
    if (target && def.spells && now > (mon.nextCast || 0) && Math.random() < (def.boss ? 0.3 : 0.08)) {
      const ready = def.spells.filter((sp) => now >= (mon.cds?.[sp.id] || 0) && dist(target, mon) <= (sp.range || 1));
      if (ready.length) { monsterCast(mon, ready[rand(0, ready.length - 1)], target, now); continue; }
    }
    if (target) {
      const dx = target.x - mon.x, dy = target.y - mon.y;
      if (Math.abs(dx) + Math.abs(dy) === 1) {
        mon.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
        if (mon.atkCd <= 0) {
          mon.atkCd = slow ? 15 : 10;
          fx(mon.map, { kind: 'swing', id: mon.id, x: target.x, y: target.y });
          hurtPlayer(target, def.atk * frand(0.85, 1.15), mon);
          if (target.dead) mon.target = null;
        }
        continue;
      }
    }
    if (++mon.moveTick < def.moveEvery * (slow ? 2 : 1)) continue;
    mon.moveTick = 0;
    let dir;
    if (target) dir = stepDir(mon, target);
    else if (Math.random() < 0.4) dir = Object.keys(DIRS)[rand(0, 3)];
    if (!dir) continue;
    mon.dir = dir;
    const [ox, oy] = DIRS[dir];
    const nx = mon.x + ox, ny = mon.y + oy;
    const map = maps[mon.map];
    const z = mon.zone;
    const inZone = target || (nx >= z.x0 - 2 && nx <= z.x1 + 2 && ny >= z.y0 - 2 && ny <= z.y1 + 2);
    const tile = map.tiles[ny * map.w + nx];
    if (inZone && walkable(map, nx, ny) && !occupied(mon.map, nx, ny, mon) && tile !== T.DOOR && tile !== T.STAIRS_UP && tile !== T.STAIRS_DOWN && !inSafeZone(map, nx, ny)) {
      mon.x = nx; mon.y = ny;
    }
  }

  // Villagers stroll around town
  for (const map of Object.values(maps)) for (const n of map.npcs) {
    if (!n.wander || (n.talkUntil && now < n.talkUntil) || ++n.moveTick < 25) continue;
    n.moveTick = rand(0, 15);
    if (Math.random() < 0.35) continue;
    const dir = Object.keys(DIRS)[rand(0, 3)];
    const [ox, oy] = DIRS[dir];
    const nx = n.x + ox, ny = n.y + oy;
    n.dir = dir;
    if (Math.abs(nx - n.home.x) + Math.abs(ny - n.home.y) > n.wander) continue;
    const tile = map.tiles[ny * map.w + nx];
    if (walkable(map, nx, ny) && tile !== T.DOOR && !occupied(map.id, nx, ny)) { n.x = nx; n.y = ny; }
  }

  // Trees and rocks grow back
  if (second) for (let i = regrow.length - 1; i >= 0; i--) {
    const r = regrow[i];
    if (now < r.at) continue;
    if (occupied(r.map, r.x, r.y)) { r.at = now + 5000; continue; }
    setTile(maps[r.map], r.x, r.y, r.v);
    regrow.splice(i, 1);
  }

  // Weather changes every few minutes
  if (now > weather.until) {
    weather.rain = !weather.rain && Math.random() < 0.6;
    weather.until = now + (weather.rain ? rand(90, 180) : rand(240, 480)) * 1000;
    broadcast({ t: 'weather', rain: weather.rain });
  }

  // Players: effects and regeneration
  for (const p of players.values()) {
    if (p.dead) continue;
    for (const f of p.fx) {
      if (f.type === 'hot' && now >= f.next && f.until > now) { f.next += 1000; healPlayer(p, f.amount ?? p.s.maxHp * f.pct / 100); }
      if (f.type === 'dot' && now >= f.next && f.until > now) { f.next += 1000; hurtPlayer(p, f.dmg, monsters.get(f.src), { pure: true, color: '#8aff40' }); if (p.dead) break; }
    }
    if (p.dead) continue;
    if (p.gather) gatherTick(p, now);
    if (p.trade && second) { const t = trades.get(p.trade); const o = t && players.get(t.a === p.id ? t.b : t.a); if (!o || o.map !== p.map || dist(o, p) > 10) cancelTrade(p, 'You moved too far apart. The trade was cancelled.'); }
    const before = p.fx.length;
    p.fx = p.fx.filter((f) => f.until > now);
    if (p.fx.length !== before) { refresh(p); charDirty(p); }
    if (second) {
      const calm = now - p.lastHurt > 5000;
      const mp = p.mp, en = p.en, hp = p.hp;
      p.mp = Math.min(p.s.maxMp, p.mp + (p.s.maxMp * (calm ? 0.03 : 0.015) + 0.5) * (1 + (p.s.mpRegen || 0) / 100));
      p.en = Math.min(p.s.maxEn, p.en + 7 * (1 + (p.s.enRegen || 0) / 100));
      if (calm) p.hp = Math.min(p.s.maxHp, Math.round(p.hp + p.s.maxHp * 0.025));
      if (mp !== p.mp || en !== p.en || hp !== p.hp) p.vdirty = true;
    }
  }
  for (const d of drops.values()) if (now > d.expires) drops.delete(d.id);

  // Send changed vitals and character sheets
  for (const p of players.values()) {
    if (p.cdirty) { p.cdirty = false; send(p, charPayload(p)); p.vdirty = true; }
    if (p.vdirty) { p.vdirty = false; send(p, vitals(p)); }
  }

  // Snapshots per player: only what is near them (interest management)
  const VIEW = 24;
  const near = (a, b) => Math.abs(a.x - b.x) <= VIEW && Math.abs(a.y - b.y) <= VIEW;
  for (const mapId of Object.keys(maps)) {
    const ps = [...players.values()].filter((p) => p.map === mapId);
    if (!ps.length) continue;
    const allP = ps.map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, dir: p.dir, look: p.look, cls: p.cls, hp: p.hp, maxHp: p.s.maxHp, level: p.level, dead: p.dead, g: gearView(p), st: statusList(p) }));
    const allM = [...monsters.values()].filter((m) => m.map === mapId && !m.dead).map((m) => ({ id: m.id, kind: m.kind, name: m.name, x: m.x, y: m.y, dir: m.dir, hp: m.hp, maxHp: m.maxHp, st: statusList(m), ally: m.owner ? 1 : 0, lv: MONSTERS[m.kind].level }));
    const allD = [...drops.values()].filter((d) => d.map === mapId).map(({ id, x, y, item }) => (isEquip(item) ? { id, x, y, kind: 'item', b: item.b, r: item.r } : { id, x, y, kind: item.k }));
    const npcs = maps[mapId].npcs.map(({ id, x, y, dir }) => ({ id, x, y, dir }));
    for (const p of ps) {
      if (p.ws.readyState !== 1) continue;
      p.ws.send(JSON.stringify({
        t: 'snap',
        players: allP.filter((o) => near(o, p)),
        monsters: allM.filter((o) => near(o, p)),
        drops: allD.filter((o) => near(o, p)),
        npcs, online: players.size,
      }));
    }
  }
  if (tick % 50 === 0) for (const p of players.values()) persist(p);
}, TICK_MS);

function stepDir(mon, target) {
  const dx = target.x - mon.x, dy = target.y - mon.y;
  const prefs = Math.abs(dx) > Math.abs(dy)
    ? [dx > 0 ? 'right' : 'left', dy > 0 ? 'down' : dy < 0 ? 'up' : null]
    : [dy > 0 ? 'down' : 'up', dx > 0 ? 'right' : dx < 0 ? 'left' : null];
  return prefs.filter(Boolean).find((d) => { const [ox, oy] = DIRS[d]; return free(mon.map, mon.x + ox, mon.y + oy, mon); });
}

function minionAi(m, now) {
  const owner = players.get(m.owner);
  if (!owner || owner.dead || now > m.expires || owner.map !== m.map) return despawnMinion(m);
  if (m.atkCd > 0) m.atkCd--;
  let tgt = m.target && monsters.get(m.target);
  if (!tgt || tgt.dead || tgt.map !== m.map || dist(tgt, owner) > 8) {
    tgt = null; m.target = null;
    const pref = owner.target && monsters.get(owner.target);
    if (pref && !pref.dead && !pref.owner && pref.map === m.map && dist(pref, owner) <= 8) tgt = pref;
    else {
      let best = 7;
      for (const o of monsters.values()) if (!o.dead && !o.owner && o.map === m.map && dist(o, m) < best && dist(o, owner) <= 8) { best = dist(o, m); tgt = o; }
    }
    if (tgt) m.target = tgt.id;
  }
  if (tgt && dist(tgt, m) === 1) {
    m.dir = tgt.x > m.x ? 'right' : tgt.x < m.x ? 'left' : tgt.y > m.y ? 'down' : 'up';
    if (m.atkCd <= 0) {
      m.atkCd = 10;
      fx(m.map, { kind: 'swing', id: m.id, x: tgt.x, y: tgt.y });
      dealToMonster(owner, tgt, m.power * frand(0.85, 1.15), { school: 'phys', srcId: m.id, color: '#c8ffb0' });
    }
    return;
  }
  if (++m.moveTick < 3) return;
  m.moveTick = 0;
  const goal = tgt || (dist(owner, m) > 2 ? owner : null);
  if (!goal) return;
  const dir = stepDir(m, goal);
  if (!dir) return;
  m.dir = dir;
  const [ox, oy] = DIRS[dir];
  m.x += ox; m.y += oy;
}

// ---------- HTTP + WebSocket ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.normalize(path.join(CLIENT_DIR, url === '/' ? 'index.html' : url));
  if (!file.startsWith(CLIENT_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', (ws) => {
  let player = null;
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!player) {
      if (msg.t === 'preview') {
        ws.send(JSON.stringify({ t: 'clock', serverTime: Date.now(), dayMs: DAY_MS, rain: weather.rain }));
        ws.send(JSON.stringify(mapPayload('overworld')));
        ws.send(JSON.stringify({ t: 'classes', classes: CLASSES, spells: SPELLS }));
        return;
      }
      if (msg.t !== 'login') return;
      const res = login(ws, msg);
      if (res.error) return ws.send(JSON.stringify({ t: 'loginError', error: res.error }));
      player = res.player;
      players.set(player.id, player);
      send(player, { t: 'welcome', id: player.id, name: player.name, cls: player.cls, serverTime: Date.now(), dayMs: DAY_MS, rain: weather.rain, online: players.size });
      send(player, mapPayload(player.map));
      send(player, { t: 'talentTree', trees: TALENTS[player.cls], tierReq: TIER_REQ });
      send(player, charPayload(player));
      send(player, vitals(player));
      sys(player, `Welcome to Wildmark, ${player.name} the ${CLASSES[player.cls].name}! Type /help for commands.`, '#9fd3ff');
      broadcast({ t: 'chat', from: null, text: `${player.name} has logged in.`, color: '#aaa' });
      return;
    }
    try { handle(player, msg); } catch (e) { log('Error handling message', msg.t, e); }
  });
  ws.on('close', () => {
    if (!player) return;
    cancelTrade(player, `${player.name} left. The trade was cancelled.`);
    persist(player);
    players.delete(player.id);
    for (const m of [...monsters.values()]) if (m.owner === player.id) despawnMinion(m);
    broadcast({ t: 'chat', from: null, text: `${player.name} has logged out.`, color: '#aaa' });
  });
});

function stop() {
  for (const p of players.values()) persist(p);
  saveAccounts();
  timers.forEach(clearInterval);
  for (const c of wss.clients) c.terminate();
  wss.close();
  server.close();
}

return new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(port, host, () => {
    const actual = server.address().port;
    log(`Wildmark server running on port ${actual}`);
    resolve({ port: actual, stop });
  });
});
}
