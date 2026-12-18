import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { buildWorld, walkable, inSafeZone, T } from './world.js';
import { MONSTERS, ITEMS, SHOPS, QUESTS, xpForLevel } from './data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const TICK_MS = 100;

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
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DAY_MS = 12 * 60 * 1000;          // one in-game day = 12 real minutes
const weather = { rain: false, until: Date.now() + 4 * 60 * 1000 };
for (const map of Object.values(maps)) for (const n of map.npcs) { n.home = { x: n.x, y: n.y }; n.dir = 'down'; n.moveTick = rand(0, 30); }
const WORLD_VERSION = 2;   // bump when the map layout changes so old saves start in town
const NPC_NAMES = {};
for (const map of Object.values(maps)) for (const n of map.npcs) NPC_NAMES[n.id] = n.name;
const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
const CHEST_COOLDOWN = 10 * 60 * 1000;

function occupied(mapId, x, y, ignore) {
  for (const p of players.values()) if (p !== ignore && p.map === mapId && p.x === x && p.y === y && !p.dead) return true;
  for (const m of monsters.values()) if (m !== ignore && m.map === mapId && m.x === x && m.y === y && !m.dead) return true;
  for (const n of maps[mapId].npcs) if (n.x === x && n.y === y) return true;
  return false;
}

function spawnMonster(mon) {
  const map = maps[mon.map];
  for (let i = 0; i < 200; i++) {
    const x = rand(mon.zone.x0, mon.zone.x1), y = rand(mon.zone.y0, mon.zone.y1);
    if (walkable(map, x, y) && !occupied(mon.map, x, y) && !inSafeZone(map, x, y) && map.tiles[y * map.w + x] !== T.DOOR) {
      Object.assign(mon, { x, y, hp: mon.maxHp, dead: false, target: null, dir: 'down' });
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
        maxHp: def.hp, hp: def.hp, x: 0, y: 0, dir: 'down', dead: false,
        moveTick: rand(0, def.moveEvery), atkCd: 0, respawnAt: 0,
      };
      spawnMonster(mon);
      monsters.set(mon.id, mon);
    }
  }
}

// ---------- Players ----------
function defaultChar(look) {
  const s = maps.overworld.respawns[0];
  return {
    look, map: 'overworld', x: s.x, y: s.y, dir: 'down', level: 1, xp: 0, gold: 15,
    hp: 50, inv: { potion: 3 }, weapon: 'stick', armor: 'cloth', quests: {}, chests: {}, wv: WORLD_VERSION,
  };
}
function nearestRespawn(map, x, y) {
  let best = map.respawns[0], bd = Infinity;
  for (const r of map.respawns) { const d = Math.abs(r.x - x) + Math.abs(r.y - y); if (d < bd) { bd = d; best = r; } }
  return best;
}
const maxHp = (p) => 40 + p.level * 10;
const atkOf = (p) => 3 + p.level * 2 + ITEMS[p.weapon].atk;
const defOf = (p) => Math.floor(p.level / 2) + ITEMS[p.armor].def;

function send(p, msg) { if (p.ws.readyState === 1) p.ws.send(JSON.stringify(msg)); }
function broadcast(msg, mapId) {
  const s = JSON.stringify(msg);
  for (const p of players.values()) if (!mapId || p.map === mapId) if (p.ws.readyState === 1) p.ws.send(s);
}
function sys(p, text, color = '#ffd86b') { send(p, { t: 'chat', from: null, text, color }); }

function stats(p) {
  return {
    t: 'stats', hp: p.hp, maxHp: maxHp(p), level: p.level, xp: p.xp, xpNext: xpForLevel(p.level),
    gold: p.gold, inv: p.inv, weapon: p.weapon, armor: p.armor, atk: atkOf(p), def: defOf(p),
    ...questInfo(p),
  };
}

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
  const items = Object.entries(q.rewards.items || {}).map(([k, n]) => (n > 1 ? `${n}× ${ITEMS[k].name}` : ITEMS[k].name));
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
    if (s.progress >= q.count) sys(p, `${q.title}: objective complete! Return to ${NPC_NAMES[turninOf(q)]}.`, '#ffe680');
  }
}

// ---------- Chests ----------
const CHEST_LOOT = {
  1: { gold: [10, 25], items: [['potion', 2, 1]], rare: [['dagger', 0.25], ['leather', 0.2]] },
  2: { gold: [25, 60], items: [['potion', 3, 1], ['bigpotion', 1, 0.5]], rare: [['saber', 0.12], ['chain', 0.12], ['ironsword', 0.15]] },
  3: { gold: [60, 140], items: [['bigpotion', 2, 1], ['elixir', 1, 0.3]], rare: [['steelaxe', 0.15], ['plate', 0.08], ['cutlass', 0.06]] },
  4: { gold: [150, 320], items: [['elixir', 2, 1], ['bigpotion', 2, 1]], rare: [['furcoat', 0.15], ['cutlass', 0.12], ['runeblade', 0.06]] },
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
  for (const [k, n, chance] of loot.items) if (Math.random() < chance) { p.inv[k] = (p.inv[k] || 0) + n; got.push(n > 1 ? `${n}× ${ITEMS[k].name}` : ITEMS[k].name); }
  for (const [k, chance] of loot.rare) if (Math.random() < chance) { p.inv[k] = (p.inv[k] || 0) + 1; got.push(ITEMS[k].name); break; }
  broadcast({ t: 'fx', kind: 'chest', x, y, id: p.id, tier: chest.tier }, map.id);
  sys(p, `Treasure! You found ${got.join(', ')}.`, '#ffd700');
  send(p, stats(p));
}

function mapPayload(mapId) {
  const m = maps[mapId];
  return { t: 'map', id: m.id, name: m.name, w: m.w, h: m.h, tiles: m.tiles, buildings: m.buildings, theme: m.theme,
    regions: m.regions, biomeGrid: m.biomeGrid, biomeRegions: m.biomeRegions,
    npcs: m.npcs.map(({ id, name, x, y, look, dir }) => ({ id, name, x, y, look, dir })) };
}

function persist(p) {
  const acc = accounts[p.name.toLowerCase()];
  if (!acc) return;
  acc.char = {
    look: p.look, map: p.map, x: p.x, y: p.y, dir: p.dir, level: p.level, xp: p.xp, gold: p.gold,
    hp: p.hp, inv: p.inv, weapon: p.weapon, armor: p.armor, quests: p.quests, chests: p.chests, wv: WORLD_VERSION,
  };
  accountsDirty = true;
}

function changeMap(p, mapId, x, y) {
  p.map = mapId; p.x = x; p.y = y;
  send(p, mapPayload(mapId));
  sys(p, `You enter ${maps[mapId].name}.`, '#9fd3ff');
}

function gainXp(p, amount) {
  p.xp += amount;
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    p.hp = maxHp(p);
    broadcast({ t: 'fx', kind: 'levelup', x: p.x, y: p.y }, p.map);
    broadcast({ t: 'chat', from: null, text: `${p.name} reached level ${p.level}!`, color: '#7dff9b' });
  }
}

function killPlayer(p, killerName) {
  p.dead = true;
  const lost = Math.floor(p.gold * 0.1);
  p.gold -= lost;
  sys(p, `You were slain by ${killerName} and dropped ${lost} gold.`, '#ff7b7b');
  setTimeout(() => {
    if (!players.has(p.id)) return;
    p.dead = false;
    p.hp = maxHp(p);
    const r = nearestRespawn(maps[p.map], p.x, p.y);
    p.x = r.x; p.y = r.y;
    send(p, stats(p));
  }, 3000);
}

function killMonster(mon, killer) {
  const def = MONSTERS[mon.kind];
  mon.dead = true;
  broadcast({ t: 'fx', kind: 'death', x: mon.x, y: mon.y, mkind: mon.kind, id: mon.id, dir: mon.dir }, mon.map);
  mon.respawnAt = Date.now() + def.respawn * 1000;
  gainXp(killer, def.xp);
  questKill(killer, mon.kind);
  const gold = rand(def.gold[0], def.gold[1]);
  const drop = (kind, amount) => { const id = newId('d'); drops.set(id, { id, map: mon.map, x: mon.x, y: mon.y, kind, amount, expires: Date.now() + 90000 }); };
  drop('gold', gold);
  if (def.drop && Math.random() < def.drop[1]) drop(def.drop[0], 1);
  else if (Math.random() < 0.12) drop(def.xp >= 100 ? 'elixir' : def.xp >= 30 ? 'bigpotion' : 'potion', 1);
  if (def.boss) broadcast({ t: 'chat', from: null, text: `${killer.name} has defeated ${def.name}!`, color: '#ff9cf0' });
  send(killer, stats(killer));
}

function facing(e) { const [dx, dy] = DIRS[e.dir]; return [e.x + dx, e.y + dy]; }

// ---------- Message handling ----------
function handle(p, msg) {
  const now = Date.now();
  switch (msg.t) {
    case 'move': {
      if (p.dead || !DIRS[msg.dir] || now - p.lastMove < 140) return;
      p.lastMove = now;
      p.dir = msg.dir;
      const [nx, ny] = facing(p);
      const map = maps[p.map];
      if (!walkable(map, nx, ny) || occupied(p.map, nx, ny, p)) return;
      p.x = nx; p.y = ny;
      const portal = map.portals.find((q) => q.x === nx && q.y === ny);
      if (portal) changeMap(p, portal.to, portal.tx, portal.ty);
      for (const d of drops.values()) {
        if (d.map === p.map && d.x === p.x && d.y === p.y) {
          broadcast({ t: 'fx', kind: 'pickup', id: p.id, x: d.x, y: d.y, item: d.kind, amount: d.amount }, p.map);
          if (d.kind === 'gold') p.gold += d.amount;
          else if (ITEMS[d.kind].type === 'consumable') { p.inv[d.kind] = (p.inv[d.kind] || 0) + d.amount; sys(p, `You picked up ${ITEMS[d.kind].name}.`); }
          else { p.inv[d.kind] = (p.inv[d.kind] || 0) + 1; sys(p, `You found ${ITEMS[d.kind].name}! Click it in your bag to equip.`, '#ff9cf0'); }
          drops.delete(d.id);
          send(p, stats(p));
        }
      }
      return;
    }
    case 'face':
      if (DIRS[msg.dir]) p.dir = msg.dir;
      return;
    case 'attack': {
      if (p.dead || now - p.lastAttack < 450) return;
      p.lastAttack = now;
      const [tx, ty] = facing(p);
      broadcast({ t: 'fx', kind: 'swing', id: p.id, x: tx, y: ty }, p.map);
      for (const mon of monsters.values()) {
        if (mon.dead || mon.map !== p.map || mon.x !== tx || mon.y !== ty) continue;
        const def = MONSTERS[mon.kind];
        const crit = Math.random() < 0.1;
        let dmg = Math.max(1, atkOf(p) - def.def + rand(-1, 2));
        if (crit) dmg *= 2;
        mon.hp -= dmg;
        mon.target = p.id;
        broadcast({ t: 'fx', kind: 'dmg', x: tx, y: ty, value: dmg, crit, color: crit ? '#ffea00' : '#ffffff', target: mon.id, src: p.id, mkind: mon.kind }, p.map);
        if (mon.hp <= 0) killMonster(mon, p);
        break;
      }
      return;
    }
    case 'use': {
      const item = ITEMS[msg.item];
      if (p.dead || !item || !(p.inv[msg.item] > 0)) return;
      if (item.type === 'consumable') {
        if (now - p.lastPotion < 1000) return;
        p.lastPotion = now;
        p.inv[msg.item]--;
        p.hp = Math.min(maxHp(p), p.hp + item.heal);
        broadcast({ t: 'fx', kind: 'heal', x: p.x, y: p.y, value: `+${item.heal}`, color: '#7dff9b', target: p.id }, p.map);
      } else if (item.type === 'weapon' || item.type === 'armor') {
        const slot = item.type;
        const old = p[slot];
        p.inv[msg.item]--;
        if (old !== 'stick' && old !== 'cloth') p.inv[old] = (p.inv[old] || 0) + 1;
        p[slot] = msg.item;
        sys(p, `You equipped ${item.name}.`);
      }
      if (p.inv[msg.item] <= 0) delete p.inv[msg.item];
      send(p, stats(p));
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
      const npc = map.npcs.find((n) => n.x === tx && n.y === ty)
        || map.npcs.find((n) => Math.abs(n.x - p.x) + Math.abs(n.y - p.y) === 1);
      if (!npc) return;
      npc.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' })[p.dir];
      npc.talkUntil = now + 4000;
      p.dialogNpc = npc.id;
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
      broadcast({ t: 'chat', from: npc.name, text: line, color: '#d7b8ff', id: npc.id }, p.map);
      if (npc.shop) {
        p.shopNpc = npc.id;
        send(p, { t: 'shop', npc: npc.name, items: SHOPS[npc.shop].map((k) => ({ key: k, ...ITEMS[k] })) });
      }
      return;
    }
    case 'trade': {
      const npc = maps[p.map].npcs.find((n) => n.id === p.dialogNpc);
      if (!npc || !npc.shop || Math.abs(npc.x - p.x) + Math.abs(npc.y - p.y) > 2) return;
      p.shopNpc = npc.id;
      send(p, { t: 'shop', npc: npc.name, items: SHOPS[npc.shop].map((k) => ({ key: k, ...ITEMS[k] })) });
      return;
    }
    case 'quest': {
      const q = QUEST_BY_ID[msg.id];
      const npc = maps[p.map].npcs.find((n) => n.id === p.dialogNpc);
      if (!q || !npc || Math.abs(npc.x - p.x) + Math.abs(npc.y - p.y) > 2) return;
      if (msg.action === 'accept' && questOffers(p, npc.id).includes(q)) {
        p.quests[q.id] = { state: 'active', progress: 0 };
        sys(p, `New quest: ${q.title}`, '#ffe680');
        send(p, { t: 'fx', kind: 'questAccept', x: p.x, y: p.y, title: q.title });
        send(p, stats(p));
      } else if (msg.action === 'complete' && turninOf(q) === npc.id && p.quests[q.id] && questReady(q, p.quests[q.id])) {
        p.quests[q.id] = { state: 'done', progress: questNeed(q) };
        p.gold += q.rewards.gold;
        for (const [k, n] of Object.entries(q.rewards.items || {})) p.inv[k] = (p.inv[k] || 0) + n;
        gainXp(p, q.rewards.xp);
        sys(p, `Quest complete: ${q.title}! +${q.rewards.xp} XP, +${q.rewards.gold} gold`, '#7dff9b');
        broadcast({ t: 'fx', kind: 'questDone', x: p.x, y: p.y, id: p.id, title: q.title }, p.map);
        send(p, stats(p));
      }
      return;
    }
    case 'buy': {
      const npc = maps[p.map].npcs.find((n) => n.id === p.shopNpc);
      const item = ITEMS[msg.item];
      if (!npc || !item || !SHOPS[npc.shop].includes(msg.item)) return;
      if (Math.abs(npc.x - p.x) + Math.abs(npc.y - p.y) > 2) return sys(p, 'You are too far away.');
      if (p.gold < item.price) return sys(p, 'You cannot afford that.', '#ff7b7b');
      p.gold -= item.price;
      p.inv[msg.item] = (p.inv[msg.item] || 0) + 1;
      sys(p, `You bought ${item.name}.`);
      send(p, stats(p));
      return;
    }
    case 'sell': {
      const item = ITEMS[msg.item];
      if (!item || !(p.inv[msg.item] > 0) || !p.shopNpc) return;
      const price = Math.floor(item.price / 2);
      p.inv[msg.item]--;
      if (p.inv[msg.item] <= 0) delete p.inv[msg.item];
      p.gold += price;
      sys(p, `You sold ${item.name} for ${price} gold.`);
      send(p, stats(p));
      return;
    }
    case 'chat': {
      const text = String(msg.text || '').slice(0, 140).trim();
      if (!text || now - p.lastChat < 400) return;
      p.lastChat = now;
      if (text.startsWith('/')) return command(p, text);
      broadcast({ t: 'chat', from: p.name, text, id: p.id }, p.map);
      return;
    }
  }
}

function command(p, text) {
  const [cmd, ...rest] = text.split(' ');
  switch (cmd.toLowerCase()) {
    case '/help':
      return sys(p, 'Commands: /who, /w <name> <text> (whisper), /g <text> (global), /help');
    case '/who':
      return sys(p, `Online (${players.size}): ${[...players.values()].map((q) => `${q.name} [${q.level}]`).join(', ')}`);
    case '/w': {
      const target = [...players.values()].find((q) => q.name.toLowerCase() === (rest[0] || '').toLowerCase());
      const body = rest.slice(1).join(' ');
      if (!target || !body) return sys(p, 'No such player online.');
      send(target, { t: 'chat', from: `${p.name} whispers`, text: body, color: '#f8a' });
      return send(p, { t: 'chat', from: `To ${target.name}`, text: body, color: '#f8a' });
    }
    case '/global': case '/g':
      return broadcast({ t: 'chat', from: `[G] ${p.name}`, text: rest.join(' '), color: '#8ef' });
    default:
      return sys(p, 'Unknown command. Type /help');
  }
}

function login(ws, msg) {
  const name = String(msg.name || '').trim();
  const pw = String(msg.password || '');
  if (!/^[A-Za-z0-9_]{3,14}$/.test(name)) return { error: 'Name must be 3–14 characters (letters, digits, _).' };
  if (pw.length < 4 || pw.length > 64) return { error: 'Password must be at least 4 characters.' };
  const key = name.toLowerCase();
  let acc = accounts[key];
  if (!acc) {
    const salt = crypto.randomBytes(16).toString('hex');
    acc = accounts[key] = { name, salt, hash: hashPw(pw, salt), char: defaultChar(Number(msg.look) % 8 || 0) };
    accountsDirty = true;
  } else if (hashPw(pw, acc.salt) !== acc.hash) {
    return { error: 'Wrong password.' };
  }
  if ([...players.values()].some((q) => q.name.toLowerCase() === key)) return { error: 'That character is already logged in.' };
  const c = acc.char;
  const p = {
    id: newId('p'), ws, name: acc.name, ...structuredClone(c),
    dead: false, lastMove: 0, lastAttack: 0, lastChat: 0, lastPotion: 0, regen: 0,
  };
  p.quests = p.quests || {}; p.chests = p.chests || {};
  if (c.wv !== WORLD_VERSION || !maps[p.map] || !walkable(maps[p.map], p.x, p.y)) Object.assign(p, { map: 'overworld', ...maps.overworld.respawns[0] });
  return { player: p };
}

// ---------- Game loop ----------
let tick = 0;
every(() => {
  tick++;
  const now = Date.now();
  for (const mon of monsters.values()) {
    if (mon.dead) { if (now >= mon.respawnAt) spawnMonster(mon); continue; }
    const def = MONSTERS[mon.kind];
    if (mon.atkCd > 0) mon.atkCd--;
    // Find target
    let target = mon.target && players.get(mon.target);
    if (!target || target.dead || target.map !== mon.map || Math.abs(target.x - mon.x) + Math.abs(target.y - mon.y) > def.aggro * 2) {
      target = null; mon.target = null;
      let best = def.aggro + 1;
      for (const p of players.values()) {
        if (p.dead || p.map !== mon.map || inSafeZone(maps[mon.map], p.x, p.y)) continue;
        const d = Math.abs(p.x - mon.x) + Math.abs(p.y - mon.y);
        if (d < best && (mon.kind !== 'slime' || d <= 2)) { best = d; target = p; }
      }
      if (target) mon.target = target.id;
    }
    if (target) {
      const dx = target.x - mon.x, dy = target.y - mon.y;
      if (Math.abs(dx) + Math.abs(dy) === 1) {
        mon.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
        if (mon.atkCd <= 0) {
          mon.atkCd = 10;
          const dmg = Math.max(1, def.atk - defOf(target) + rand(-2, 2));
          target.hp -= dmg;
          broadcast({ t: 'fx', kind: 'dmg', x: target.x, y: target.y, value: dmg, color: '#ff5b5b', target: target.id, src: mon.id }, mon.map);
          broadcast({ t: 'fx', kind: 'swing', id: mon.id, x: target.x, y: target.y }, mon.map);
          if (target.hp <= 0) { target.hp = 0; killPlayer(target, def.name); mon.target = null; }
          send(target, stats(target));
        }
        continue;
      }
    }
    if (++mon.moveTick < def.moveEvery) continue;
    mon.moveTick = 0;
    let dir;
    if (target) {
      const dx = target.x - mon.x, dy = target.y - mon.y;
      const prefs = Math.abs(dx) > Math.abs(dy)
        ? [dx > 0 ? 'right' : 'left', dy > 0 ? 'down' : 'up']
        : [dy > 0 ? 'down' : 'up', dx > 0 ? 'right' : 'left'];
      dir = prefs.find((d) => { const [ox, oy] = DIRS[d]; return walkable(maps[mon.map], mon.x + ox, mon.y + oy) && !occupied(mon.map, mon.x + ox, mon.y + oy, mon); });
    } else if (Math.random() < 0.4) {
      dir = Object.keys(DIRS)[rand(0, 3)];
    }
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

  // Weather changes every few minutes
  if (now > weather.until) {
    weather.rain = !weather.rain && Math.random() < 0.6;
    weather.until = now + (weather.rain ? rand(90, 180) : rand(240, 480)) * 1000;
    broadcast({ t: 'weather', rain: weather.rain });
  }

  // Slow health regeneration
  if (tick % 30 === 0) {
    for (const p of players.values()) {
      if (!p.dead && p.hp < maxHp(p)) { p.hp = Math.min(maxHp(p), p.hp + Math.ceil(maxHp(p) * 0.04)); send(p, stats(p)); }
    }
  }
  for (const d of drops.values()) if (now > d.expires) drops.delete(d.id);

  // Snapshots per player: only what is near them (interest management)
  const VIEW = 24;
  const near = (a, b) => Math.abs(a.x - b.x) <= VIEW && Math.abs(a.y - b.y) <= VIEW;
  for (const mapId of Object.keys(maps)) {
    const ps = [...players.values()].filter((p) => p.map === mapId);
    if (!ps.length) continue;
    const allP = ps.map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, dir: p.dir, look: p.look, hp: p.hp, maxHp: maxHp(p), level: p.level, dead: p.dead, weapon: p.weapon, armor: p.armor }));
    const allM = [...monsters.values()].filter((m) => m.map === mapId && !m.dead).map((m) => ({ id: m.id, kind: m.kind, name: m.name, x: m.x, y: m.y, dir: m.dir, hp: m.hp, maxHp: m.maxHp }));
    const allD = [...drops.values()].filter((d) => d.map === mapId).map(({ id, x, y, kind }) => ({ id, x, y, kind }));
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
        return;
      }
      if (msg.t !== 'login') return;
      const res = login(ws, msg);
      if (res.error) return ws.send(JSON.stringify({ t: 'loginError', error: res.error }));
      player = res.player;
      players.set(player.id, player);
      send(player, { t: 'welcome', id: player.id, name: player.name, serverTime: Date.now(), dayMs: DAY_MS, rain: weather.rain, online: players.size });
      send(player, mapPayload(player.map));
      send(player, stats(player));
      sys(player, `Welcome to Wildmark, ${player.name}! Type /help for commands.`, '#9fd3ff');
      broadcast({ t: 'chat', from: null, text: `${player.name} has logged in.`, color: '#aaa' });
      return;
    }
    handle(player, msg);
  });
  ws.on('close', () => {
    if (!player) return;
    persist(player);
    players.delete(player.id);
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
