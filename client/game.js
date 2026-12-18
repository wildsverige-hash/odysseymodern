import {
  TS, T, drawGround, drawTallProp, buildingImage, buildingWindows, drawSmoke, shadow, drawHumanoid,
  drawMonster, drawNpc, drawItemIcon, drawButterfly, drawBird, setLampsOn, setMapTheme, LOOKS,
  drawHero, drawHeroFlat, drawIcon, drawSpellIcon, RARITY_COLOR, CLASS_STYLE, setMapStyle,
} from './art.js';
import { Particles, HIT_COLORS } from './fx.js';
import { skyAt, clockText, applyLighting } from './light.js';
import { audio } from './audio.js';

const BLOCKING = new Set([T.WATER, T.TREE, T.WALL, T.ROCK, T.CAVE_WALL, T.WELL, T.FIRE, T.ROOF, T.DEAD_TREE, T.LANTERN, T.BARREL, T.CRATE, T.TORCH,
  T.SNOW_TREE, T.SWAMP_TREE, T.MURK, T.RUIN_WALL, T.PALM, T.CHEST, T.SIGN, T.STUMP, T.RUBBLE,
  T.GRAVE, T.INWALL, T.BED, T.TABLE, T.SHELF, T.ANVIL, T.COUNTER, T.STASH, T.FENCE, T.PLANT]);
const TALL = new Set([T.TREE, T.DEAD_TREE, T.BUSH, T.ROCK, T.WELL, T.FIRE, T.LANTERN, T.BARREL, T.CRATE, T.SNOW_TREE, T.SWAMP_TREE, T.PALM, T.CHEST, T.SIGN, T.STUMP, T.RUBBLE,
  T.BED, T.TABLE, T.SHELF, T.ANVIL, T.COUNTER, T.STASH, T.PLANT, T.FENCE, T.GRAVE]);
const DUSTY = new Set([T.DIRT, T.SAND, T.CAVE_FLOOR, T.DOOR, T.STAIRS_DOWN, T.STAIRS_UP, T.SNOW, T.RUIN_FLOOR, T.SWAMP]);
const BOSSES = new Set(['boneking', 'drowned', 'frostjaw', 'slimeking', 'lich', 'crabking']);
const BOSS_LIGHT = { boneking: 'rgba(255,40,90,A)', drowned: 'rgba(60,255,200,A)', frostjaw: 'rgba(120,200,255,A)', slimeking: 'rgba(120,255,90,A)', lich: 'rgba(190,100,255,A)', crabking: 'rgba(255,120,80,A)' };
const GLOW_MONSTER = { wisp: 'rgba(120,255,180,A)', wraith: 'rgba(150,190,255,A)' };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
const GOOD_NAMES = { gold: 'Gold', potion: 'Healing Potion', bigpotion: 'Greater Potion', elixir: 'Troll Elixir', manapot: 'Mana Potion', bigmana: 'Greater Mana Potion' };
const STAT_LABEL = {
  str: 'Strength', dex: 'Dexterity', int: 'Intellect', vit: 'Vitality', hp: 'Health', mp: 'Mana', armor: 'Armour', spell: 'Spell Power',
  crit: '% Critical Chance', critDmg: '% Critical Damage', dodge: '% Dodge', lifesteal: '% Lifesteal', spellPct: '% Spell Damage', meleePct: '% Weapon Damage',
  healPct: '% Healing', burnChance: '% chance to Burn', poisonChance: '% chance to Poison', freezeChance: '% chance to Freeze', thorns: '% Thorns',
  dotPct: '% Damage over Time', petPct: '% Minion Damage', healOnKill: '% Health on Kill', mpRegen: '% Mana Regeneration',
};
const SLOT_NAME = { weapon: 'Weapon', offhand: 'Off-hand', head: 'Head', chest: 'Chest', ring: 'Ring' };
const MAP_SUBTITLES = { overworld: 'The Wildmark', cave: 'Where the dead do not rest', crypt: 'The water remembers' };
const VILLAGERS = new Set(['npc_tove', 'npc_harald', 'npc_alva', 'npc_sailor']);
const MOVE_MS = 150;
// Trailer/screenshot mode: ?phase=0.9 locks the time of day, ?rain=1 forces rain
const params = new URLSearchParams(location.search);
const forcePhase = params.has('phase') ? Number(params.get('phase')) : null;
const forceRain = params.has('rain') ? params.get('rain') === '1' : null;
const rnd = (a, b) => a + Math.random() * (b - a);
const $ = (id) => document.getElementById(id);

const canvas = $('game');
const ctx = canvas.getContext('2d');
let dpr = 1, zoom = 2, viewW = 20, viewH = 15;
let vignette = null;

// ---------- state ----------
let ws = null, previewWs = null, myId = null, map = null, me = null;
let char = null, vit = null, classes = null, spellDefs = {}, talentTree = null, myCls = null;
const cds = {}; // spell id -> { start, ms }
let gcdUntil = 0, spellFx = [];
const ents = new Map();
let npcs = [], drops = [], ghosts = [], slashes = [], floaters = [], butterflies = [], birds = [], fireflies = [], rainDrops = [];
const particles = new Particles();
let clockOffset = 0, dayMs = 12 * 60 * 1000, raining = false, online = 0;
let camX = 0, camY = 0, shake = 0, hurtFlash = 0, lightning = 0, nextBirds = 0, nextThunder = 0;
let target = null;
let lastMoveSent = 0, lastFrame = performance.now(), lastHud = 0, lastAmb = 0;
let mmBase = null;
let regionInfo = null, region = null, climate = null, fogs = [], snowFlakes = [], dialogQuest = null;
const held = [];
let stashOpen = false, gathering = null, telegraphs = [], ptrade = null, ptInvite = null;

// ---------- canvas sizing ----------
function resize() {
  dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  zoom = Math.max(1, Math.round(Math.min(canvas.width / (22 * TS), canvas.height / (14 * TS))));
  viewW = canvas.width / zoom / TS;
  viewH = canvas.height / zoom / TS;
  const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.35, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
  vignette = g;
}
addEventListener('resize', resize);
resize();

// ---------- login screen ----------
let look = Number(localStorage.getItem('vm_look') ?? Math.floor(Math.random() * LOOKS.length)) % LOOKS.length;
let pickCls = localStorage.getItem('vm_cls') || 'knight';
const STARTER_G = {
  knight: { w: 'sword:0', o: 'shield:0', c: 'plate:0' }, mage: { w: 'staff:0', o: 'orb:0', c: 'cloth:0' },
  crusader: { w: 'mace:0', o: 'shield:0', c: 'plate:0' }, necromancer: { w: 'scythe:0', o: 'tome:0', c: 'cloth:0' },
  rogue: { w: 'dagger:0', o: 'parry:0', c: 'leather:0' }, cleric: { w: 'mace:0', o: 'tome:0', c: 'cloth:0' },
};
function heroCanvas(c, cls, lk, g, dir = 'down') {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  drawHero(x, 0, 4, { look: lk, cls, g: g || {}, dir, step: 0 });
}
function renderLogin() {
  const box = $('classes'); box.innerHTML = '';
  for (const id of Object.keys(CLASS_STYLE)) {
    const C = classes?.[id];
    const card = document.createElement('div'); card.className = 'ccard' + (id === pickCls ? ' sel' : '');
    const c = document.createElement('canvas'); c.width = 32; c.height = 32; heroCanvas(c, id, look, STARTER_G[id]);
    const n = document.createElement('div'); n.textContent = C ? C.name : id[0].toUpperCase() + id.slice(1);
    if (C) n.style.color = C.color;
    card.append(c, n);
    card.onclick = () => { pickCls = id; audio.init(); audio.play('ui'); renderLogin(); };
    box.appendChild(card);
  }
  heroCanvas($('class-preview'), pickCls, look, STARTER_G[pickCls]);
  const C = classes?.[pickCls];
  $('ci-name').textContent = C ? C.name : pickCls;
  $('ci-role').textContent = C ? `${C.role} · ${'★'.repeat(C.difficulty)}${'☆'.repeat(3 - C.difficulty)} difficulty · uses ${C.res === 'en' ? 'Energy' : 'Mana'}` : '';
  $('ci-desc').textContent = C ? C.desc : '';
  const sp = $('ci-spells'); sp.innerHTML = '';
  for (const [id, S] of Object.entries(spellDefs)) {
    if (S.cls !== pickCls) continue;
    const c = document.createElement('canvas'); c.width = 32; c.height = 32; drawSpellIcon(c.getContext('2d'), id, S.color);
    c.onmouseenter = (e) => showTip(e, spellTip(id, S)); c.onmouseleave = hideTip;
    sp.appendChild(c);
  }
  const lb = $('looks'); lb.innerHTML = '';
  LOOKS.forEach((_, i) => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32; heroCanvas(c, pickCls, i, {});
    if (i === look) c.classList.add('sel');
    c.title = 'Appearance';
    c.onclick = () => { look = i; audio.init(); audio.play('ui'); renderLogin(); };
    lb.appendChild(c);
  });
}
renderLogin();
$('name').value = localStorage.getItem('vm_name') || '';
const isDesktop = !!window.wildmark;
if (isDesktop) {
  document.body.classList.add('desktop');
  window.wildmark.info().then((i) => {
    $('version').textContent = `Version ${i.version}`;
    if (i.steamName && !$('name').value) $('name').value = i.steamName.replace(/[^A-Za-z0-9_]/g, '').slice(0, 14);
  });
} else {
  $('server-mode').classList.add('hidden');
}
$('server-mode').value = localStorage.getItem('vm_mode') || 'local';
$('server-addr').value = localStorage.getItem('vm_addr') || '';
const syncMode = () => $('server-addr').classList.toggle('hidden', $('server-mode').value !== 'online');
$('server-mode').onchange = syncMode; syncMode();

const localUrl = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
function serverUrl() {
  if (isDesktop && $('server-mode').value === 'online') {
    let a = $('server-addr').value.trim();
    if (!a) return null;
    if (!/^wss?:\/\//.test(a)) a = (/^(localhost|127\.|192\.168\.|10\.)/.test(a) ? 'ws://' : 'wss://') + a;
    return a;
  }
  return localUrl;
}

// The living world is shown behind the login screen
function startPreview() {
  previewWs = new WebSocket(localUrl);
  previewWs.onopen = () => previewWs.send(JSON.stringify({ t: 'preview' }));
  previewWs.onmessage = (ev) => { if (!myId) onMessage(JSON.parse(ev.data)); };
}
startPreview();

let loginFailed = false;
$('login-form').onsubmit = (e) => {
  e.preventDefault();
  audio.init(); audio.play('ui');
  const url = serverUrl();
  if (!url) { $('login-error').textContent = 'Enter a server address.'; return; }
  localStorage.setItem('vm_mode', $('server-mode').value);
  localStorage.setItem('vm_addr', $('server-addr').value.trim());
  $('login-error').textContent = 'Connecting…';
  loginFailed = false;
  connect(url, $('name').value.trim(), $('password').value);
};

function connect(url, name, password) {
  ws = new WebSocket(url);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'login', name, password, look, cls: pickCls }));
  localStorage.setItem('vm_look', look); localStorage.setItem('vm_cls', pickCls);
  ws.onmessage = (ev) => onMessage(JSON.parse(ev.data));
  ws.onclose = () => {
    if (myId) { addChat(null, 'Connection lost. Reloading…', '#ff7b7b'); setTimeout(() => location.reload(), 2500); }
    else if (!loginFailed) $('login-error').textContent = 'Could not connect to the server.';
  };
  localStorage.setItem('vm_name', name);
}
const send = (m) => ws && ws.readyState === 1 && ws.send(JSON.stringify(m));

// ---------- network ----------
function onMessage(m) {
  switch (m.t) {
    case 'loginError': loginFailed = true; $('login-error').textContent = m.error; ws.close(); break;
    case 'welcome':
      myId = m.id;
      if (previewWs) { previewWs.close(); previewWs = null; }
      clockOffset = m.serverTime - Date.now(); dayMs = m.dayMs; raining = m.rain; online = m.online;
      $('login').classList.add('hidden'); $('hud').classList.remove('hidden');
      $('pf-name').textContent = m.name;
      myCls = m.cls;
      $('pf-class').textContent = classes?.[m.cls]?.name || m.cls;
      map = null;
      break;
    case 'classes': classes = m.classes; spellDefs = m.spells; renderLogin(); break;
    case 'talentTree': talentTree = m; break;
    case 'char': onChar(m); break;
    case 'vit': onVit(m); break;
    case 'cd': cds[m.spell] = { start: performance.now(), ms: m.ms }; gcdUntil = performance.now() + 300; break;
    case 'teleport':
      if (me) { me.x = m.x; me.y = m.y; me.rx = m.x; me.ry = m.y; lastMoveSent = 0; }
      break;
    case 'clock': clockOffset = m.serverTime - Date.now(); dayMs = m.dayMs; raining = m.rain; break;
    case 'map': loadMap(m); break;
    case 'snap': applySnap(m); break;
    case 'tile': onTile(m); break;
    case 'gather': gathering = m.stop ? null : { ...m, start: performance.now() }; break;
    case 'ptradeInvite': showTradeInvite(m); break;
    case 'ptrade': onPTrade(m); break;
    case 'stash': openStash(m.items); break;
    case 'worldmap': worldCache = { ...m, base: tileCanvas(m) }; wmCentroids = null; drawWorldMap(performance.now()); break;
    case 'chat': addChat(m.from, m.text, m.color, m.id); break;
    case 'fx': onFx(m); break;
    case 'shop': closeDialog(); openShop(m); openWin('inventory'); break;
    case 'dialog': openDialog(m); break;
    case 'weather':
      raining = m.rain;
      addChat(null, raining ? 'Dark clouds roll in. It starts to rain.' : 'The rain stops and the clouds part.', '#9fc8ff');
      break;
  }
}

let mapsSeen = 0;
function loadMap(m) {
  map = m; ents.clear(); drops = []; ghosts = []; me = null; telegraphs = []; gathering = null;
  $('shop').classList.add('hidden'); closeDialog();
  setMapTheme(m.theme); setMapStyle(m.style); region = null; climate = null;
  $('stash').classList.add('hidden'); stashOpen = false;
  npcs = m.npcs.map((n) => ({ ...n, rx: n.x, ry: n.y, walk: 0 }));
  butterflies = []; fireflies = []; birds = [];
  buildMinimap();
  if (myId) {
    titleCard(m.name, MAP_SUBTITLES[m.id] || '');
    if (mapsSeen++ > 0) audio.play('portal');
  } else {
    camX = 70; camY = 56;
  }
}

function applySnap(m) {
  const seen = new Set();
  online = m.online ?? online;
  for (const p of m.players) {
    seen.add(p.id);
    let e = ents.get(p.id);
    if (!e) { e = { ...p, type: 'player', rx: p.x, ry: p.y, walk: 0 }; ents.set(p.id, e); }
    if (p.id === myId) {
      const settled = performance.now() - lastMoveSent > 350;
      const { x, y, dir } = e;
      Object.assign(e, p);
      if (!settled && me) { e.x = x; e.y = y; e.dir = dir; }
      if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) > 2) { e.x = p.x; e.y = p.y; }
      const first = !me;
      me = e;
      if (first && char) { drawPortrait($('portrait')); drawPortrait($('doll')); }
    } else {
      if (e.x !== p.x || e.y !== p.y) footstep(p.x, p.y, false);
      Object.assign(e, p);
    }
  }
  for (const mo of m.monsters) {
    seen.add(mo.id);
    let e = ents.get(mo.id);
    if (!e) {
      e = { ...mo, type: 'monster', rx: mo.x, ry: mo.y, walk: 0, spawnAt: performance.now() };
      ents.set(mo.id, e);
      particles.burst(mo.x * TS + 16, mo.y * TS + 22, 10, { colors: ['rgba(200,200,220,0.6)'], shape: 'smoke', g: -20, speed: 30, size: 4, life: 600 });
    }
    Object.assign(e, mo);
  }
  for (const id of ents.keys()) if (!seen.has(id)) ents.delete(id);
  for (const n of m.npcs || []) {
    const local = npcs.find((q) => q.id === n.id);
    if (local) Object.assign(local, n);
  }
  drops = m.drops;
}

function onVit(v) {
  const prev = vit;
  vit = v;
  if (prev && v.level > prev.level) {
    audio.play('levelup');
    titleCard('Level Up!', `You are now level ${v.level} · +1 talent point`);
    if (me) for (let i = 0; i < 40; i++) {
      particles.add({ x: me.x * TS + rnd(4, 28), y: me.y * TS + rnd(10, 30), vy: -rnd(40, 110), g: -10, life: rnd(700, 1400), size: rnd(1, 3), color: ['#ffe680', '#fff', '#ffc040'][i % 3], glow: true });
    }
  }
  const bar = (id, a, b) => { $(id + 'bar').style.width = `${b ? Math.max(0, Math.min(1, a / b)) * 100 : 0}%`; $(id + 'text').textContent = `${a} / ${b}`; };
  bar('hp', v.hp, v.maxHp); bar('en', v.en, v.maxEn); bar('mp', v.mp, v.maxMp);
  $('xpbar').style.width = `${(v.xp / v.xpNext) * 100}%`;
  $('xptext').textContent = `${Math.floor((v.xp / v.xpNext) * 100)}%  ·  ${v.xp} / ${v.xpNext}`;
  $('pf-level').textContent = v.level;
  if (char) updateSpellbarRes();
}

function onChar(c) {
  const prev = char;
  char = c;
  if (prev && c.points > prev.points && c.level > prev.level) $('talent-alert').classList.remove('hidden');
  $('talent-alert').classList.toggle('hidden', !(c.points > 0));
  $('gold').textContent = c.gold;
  if (classes) $('pf-class').textContent = classes[c.cls]?.name || c.cls;
  drawPortrait($('portrait')); drawPortrait($('doll'));
  renderQuests(c);
  renderSpellbar(); renderPotbar();
  renderInventory(); renderStatsTab(); renderTalents(); renderSpellbook(); renderSkills();
  if (ptrade) renderPTrade();
  if (!$('shop').classList.contains('hidden') && shopData) openShop(shopData);
}

function dist(x, y) { return me ? Math.abs(me.x - x) + Math.abs(me.y - y) : 99; }
function volAt(x, y) { return Math.max(0, 1 - dist(x, y) / 12); }

function onFx(f) {
  const now = performance.now();
  const cx = f.x * TS + 16, cy = f.y * TS + 16;
  switch (f.kind) {
    case 'swing': {
      const e = ents.get(f.id);
      if (e) { e.attackAt = now; e.dir = dirTo(e, f) || e.dir; }
      slashes.push({ x: cx, y: cy, dir: e ? e.dir : 'down', born: now, big: e && e.type === 'monster' });
      audio.play('swing', volAt(f.x, f.y));
      break;
    }
    case 'dmg': {
      const tgt = ents.get(f.target), src = ents.get(f.src);
      if (tgt) {
        tgt.hitAt = now;
        tgt.kx = src ? Math.sign(tgt.x - src.x) : 0; tgt.ky = src ? Math.sign(tgt.y - src.y) : 0;
      }
      const colors = HIT_COLORS[f.mkind] || HIT_COLORS.player;
      particles.burst(cx, cy, f.crit ? 22 : 12, { colors, speed: f.crit ? 160 : 110, up: 40, g: 320, floor: cy + 14, size: 2, life: 650 });
      particles.burst(cx, cy, f.crit ? 10 : 5, { colors: ['#fff', '#ffe9a0'], shape: 'spark', speed: 220, g: 0, drag: 6, size: 1, life: 180, glow: true });
      floaters.push({ x: cx, y: cy - 10, text: String(f.value), color: f.color, born: now, crit: f.crit });
      if (f.target === myId) { audio.play('hurt'); shake = Math.max(shake, 5); hurtFlash = 1; const sm = ents.get(f.src); if (sm && sm.type === 'monster' && !sm.ally && !(target && ents.get(target.id))) setTarget(f.src); }
      else if (f.src === myId) { audio.play(f.crit ? 'crit' : 'hit'); shake = Math.max(shake, f.crit ? 6 : 2.5); if (ents.get(f.target)?.type === 'monster') { if (!target || target.id !== f.target) setTarget(f.target); else target.until = now + 30000; } }
      else audio.play('hit', volAt(f.x, f.y) * 0.6);
      break;
    }
    case 'heal':
      floaters.push({ x: cx, y: cy - 10, text: f.value, color: f.color, born: now });
      for (let i = 0; i < 18; i++) particles.add({ x: cx + rnd(-10, 10), y: cy + rnd(-4, 14), vy: -rnd(20, 60), life: rnd(500, 1000), size: 2, color: ['#7dff9b', '#d0ffd8'][i % 2], glow: true });
      if (f.target === myId) audio.play('potion');
      break;
    case 'death': {
      ghosts.push({ kind: f.mkind, x: f.x * TS, y: f.y * TS, dir: f.dir, born: now, id: f.id });
      const colors = HIT_COLORS[f.mkind] || ['#fff'];
      particles.burst(cx, cy + 6, 26, { colors, speed: 150, up: 80, g: 380, floor: cy + 14, size: 3, life: 900 });
      particles.burst(cx, cy + 10, 12, { colors: ['rgba(220,220,230,0.7)'], shape: 'smoke', g: -30, speed: 40, size: 5, life: 800 });
      for (let i = 0; i < 6; i++) particles.add({ x: cx + rnd(-6, 6), y: cy, vy: -rnd(30, 60), vx: rnd(-10, 10), life: 1400, size: 2, color: '#b8e0ff', glow: true });
      audio.play('death', volAt(f.x, f.y));
      if (target && target.id === f.id) target = null;
      break;
    }
    case 'pickup': {
      const gold = f.item === 'gold', col = gold ? '#ffd700' : f.r ? RARITY_COLOR[f.r] : '#ff9cf0';
      particles.burst(cx, cy, 12, { colors: [col, '#fff'], speed: 70, up: 60, g: 120, size: 2, life: 600, glow: true });
      if (f.id === myId) {
        audio.play(gold ? 'coin' : 'item');
        const label = gold ? `+${f.amount} gold` : f.name || GOOD_NAMES[f.item] || f.item;
        floaters.push({ x: cx, y: cy - 14, text: label, color: col, born: now, small: true });
        if (!gold) addChat(null, `You picked up ${label}.`, col, null, 'loot');
      }
      break;
    }
    case 'bigdrop': {
      const col = RARITY_COLOR[f.r] || '#fff';
      particles.burst(cx, cy, 40, { colors: [col, '#fff'], speed: 160, up: 140, g: 200, size: 3, life: 1200, glow: true });
      particles.add({ x: cx, y: cy + 8, size: 36, life: 1000, color: col, shape: 'ring', glow: true });
      if (dist(f.x, f.y) < 14) { audio.play('levelup'); shake = Math.max(shake, 4); }
      break;
    }
    case 'coins':
      particles.burst(cx, cy, 16, { colors: ['#ffd700', '#fff3a0'], speed: 80, up: 80, g: 220, size: 2, life: 700, glow: true });
      if (f.id === myId) audio.play('coin');
      break;
    case 'equip': {
      const col = RARITY_COLOR[f.r] || '#fff';
      particles.add({ x: cx, y: cy + 10, size: 20, life: 600, color: col, shape: 'ring', glow: true });
      for (let i = 0; i < 14; i++) particles.add({ x: cx + rnd(-10, 10), y: cy + rnd(0, 16), vy: -rnd(30, 70), life: rnd(500, 900), size: 2, color: col, glow: true });
      if (f.id === myId) audio.play('item');
      break;
    }
    case 'talent':
      particles.add({ x: cx, y: cy + 12, size: 28, life: 900, color: '#ffd24a', shape: 'ring', glow: true });
      for (let i = 0; i < 24; i++) particles.add({ x: cx + rnd(-12, 12), y: cy + rnd(0, 16), vy: -rnd(40, 100), g: -10, life: rnd(600, 1200), size: rnd(1, 3), color: ['#ffd24a', '#fff'][i % 2], glow: true });
      if (f.id === myId) audio.play('levelup');
      break;
    case 'status':
      floaters.push({ x: cx, y: cy - 18, text: f.text, color: f.color, born: now, small: true });
      break;
    case 'spell': onSpellFx(f, now); break;
    case 'gatherhit': case 'treefall': case 'rockbreak': case 'skillup': onGatherFx(f, now, cx, cy); break;
    case 'telegraph': onTelegraph(f, now); break;
    case 'blast': onBlast(f, now); break;
    case 'levelup':
      particles.add({ x: cx, y: cy + 12, size: 26, life: 900, color: '#ffe680', shape: 'ring', glow: true });
      break;
    case 'chest':
      particles.burst(cx, cy, 30, { colors: ['#ffd700', '#fff3a0', '#ffffff'], speed: 120, up: 120, g: 260, size: 2, life: 900, glow: true });
      particles.add({ x: cx, y: cy + 4, size: 22, life: 700, color: '#ffe680', shape: 'ring', glow: true });
      if (f.id === myId) audio.play('coin');
      break;
    case 'questAccept':
      audio.play('ui'); titleCard('New Quest', f.title);
      break;
    case 'questDone':
      particles.add({ x: cx, y: cy + 12, size: 30, life: 1000, color: '#7dff9b', shape: 'ring', glow: true });
      for (let i = 0; i < 30; i++) particles.add({ x: cx + rnd(-12, 12), y: cy + rnd(0, 14), vy: -rnd(40, 100), g: -10, life: rnd(700, 1300), size: rnd(1, 3), color: ['#7dff9b', '#fff', '#ffe680'][i % 3], glow: true });
      if (f.id === myId) { audio.play('levelup'); titleCard('Quest Complete', f.title); }
      break;
  }
}
const hexA = (hex, a) => { const n = parseInt((hex || '#ffffff').slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
function onSpellFx(f, now) {
  const c = f.color || '#ffffff', cx = f.x * TS + 16, cy = f.y * TS + 16;
  const src = f.from && ents.get(f.from);
  if (src) { src.attackAt = now; src.castAt = now; src.castColor = c; }
  const v = volAt(f.x, f.y);
  switch (f.shape) {
    case 'bolt': case 'curse': {
      const d = Math.abs(f.x - f.x0) + Math.abs(f.y - f.y0);
      spellFx.push({ shape: 'bolt', x0: f.x0 * TS + 16, y0: f.y0 * TS + 12, x: cx, y: cy, color: c, born: now, dur: Math.min(400, d * 45) + 30, curse: f.shape === 'curse', spell: f.spell });
      audio.play('swing', v);
      break;
    }
    case 'beam':
      spellFx.push({ shape: 'beam', x0: f.x0 * TS + 16, y0: f.y0 * TS + 12, x: cx, y: cy, color: c, born: now, dur: 380 });
      particles.burst(cx, cy, 14, { colors: [c, '#fff'], speed: 90, g: 0, drag: 3, size: 2, life: 500, glow: true });
      break;
    case 'impact':
      particles.burst(cx, cy, 18, { colors: [c, '#fff'], shape: 'spark', speed: 200, g: 0, drag: 5, size: 2, life: 350, glow: true });
      particles.add({ x: cx, y: cy + 4, size: 16, life: 350, color: c, shape: 'ring', glow: true });
      break;
    case 'whirl':
      spellFx.push({ shape: 'whirl', x: cx, y: cy, color: c, born: now, dur: 320 });
      audio.play('swing', v);
      break;
    case 'nova':
      spellFx.push({ shape: 'nova', x: cx, y: cy + 8, color: c, born: now, dur: 550, r: (f.r || 2) * TS + 16 });
      particles.burst(cx, cy, 30, { colors: [c, '#fff'], speed: (f.r || 2) * 70, g: 0, drag: 2, size: 2, life: 600, glow: true });
      if (v > 0.5) shake = Math.max(shake, 3);
      audio.play('crit', v * 0.7);
      break;
    case 'meteor':
      spellFx.push({ shape: 'meteor', x: cx, y: cy, color: c, born: now, dur: 550, r: (f.r || 1) * TS + 16 });
      break;
    case 'buff':
      particles.add({ x: cx, y: cy + 10, size: 22, life: 700, color: c, shape: 'ring', glow: true });
      for (let i = 0; i < 20; i++) particles.add({ x: cx + rnd(-10, 10), y: cy + rnd(4, 16), vy: -rnd(40, 90), life: rnd(500, 1000), size: 2, color: c, glow: true });
      audio.play('levelup', v * 0.5);
      break;
    case 'heal':
      particles.add({ x: cx, y: cy + 10, size: 18, life: 600, color: c, shape: 'ring', glow: true });
      for (let i = 0; i < 18; i++) particles.add({ x: cx + rnd(-10, 10), y: cy + rnd(-4, 14), vy: -rnd(20, 60), life: rnd(500, 1000), size: 2, color: [c, '#ffffff'][i % 2], glow: true });
      audio.play('potion', v * 0.6);
      break;
    case 'blink':
      for (const [bx, by] of [[f.x0 * TS + 16, f.y0 * TS + 16], [cx, cy]]) {
        particles.burst(bx, by, 22, { colors: [c, '#fff'], speed: 110, g: 0, drag: 4, size: 2, life: 450, glow: true });
        particles.add({ x: bx, y: by + 6, size: 14, life: 400, color: c, shape: 'ring', glow: true });
      }
      audio.play('portal', v * 0.6);
      break;
    case 'summon':
      spellFx.push({ shape: 'summon', x: cx, y: cy + 12, color: c, born: now, dur: 900 });
      particles.burst(cx, cy + 10, 24, { colors: [c, '#3a6a2a'], speed: 60, up: 60, g: 100, size: 2, life: 800, glow: true });
      break;
  }
}
function drawSpellFx(now) {
  spellFx = spellFx.filter((e) => now - e.born < e.dur + 50);
  ctx.globalCompositeOperation = 'lighter';
  for (const e of spellFx) {
    const t = Math.max(0, Math.min(1, (now - e.born) / e.dur));
    if (e.shape === 'bolt') {
      if (t >= 1) {
        if (!e.done) { e.done = true; particles.burst(e.x, e.y, 16, { colors: [e.color, '#fff'], speed: 120, g: 0, drag: 4, size: 2, life: 400, glow: true }); particles.add({ x: e.x, y: e.y + 4, size: 14, life: 300, color: e.color, shape: 'ring', glow: true }); }
        continue;
      }
      const bx = e.x0 + (e.x - e.x0) * t, by = e.y0 + (e.y - e.y0) * t - Math.sin(t * Math.PI) * 6;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, 9);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, hexA(e.color, 0.9)); g.addColorStop(1, hexA(e.color, 0));
      ctx.fillStyle = g; ctx.fillRect(bx - 9, by - 9, 18, 18);
      particles.add({ x: bx + rnd(-2, 2), y: by + rnd(-2, 2), vx: rnd(-10, 10), vy: rnd(-10, 10), life: 300, size: 2, color: e.color, glow: true });
    } else if (e.shape === 'beam') {
      ctx.strokeStyle = hexA(e.color, 0.8 * (1 - t)); ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.lineTo(e.x, e.y); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - t)})`; ctx.lineWidth = 1; ctx.stroke();
    } else if (e.shape === 'whirl') {
      ctx.strokeStyle = hexA(e.color, 0.9 * (1 - t)); ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath(); ctx.arc(e.x, e.y + 4, 22 + t * 12, t * Math.PI * 3, t * Math.PI * 3 + Math.PI * 1.4); ctx.stroke();
    } else if (e.shape === 'nova') {
      ctx.strokeStyle = hexA(e.color, 0.9 * (1 - t)); ctx.lineWidth = 6 * (1 - t) + 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * t, e.r * t * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = hexA(e.color, 0.15 * (1 - t)); ctx.fill();
    } else if (e.shape === 'meteor') {
      if (t < 1) {
        const my = e.y - (1 - t) * 220, mx = e.x - (1 - t) * 90;
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, 14);
        g.addColorStop(0, '#fff'); g.addColorStop(0.4, hexA(e.color, 0.95)); g.addColorStop(1, hexA(e.color, 0));
        ctx.fillStyle = g; ctx.fillRect(mx - 14, my - 14, 28, 28);
        particles.add({ x: mx, y: my, vx: rnd(-20, 20), vy: -rnd(10, 40), life: 400, size: 3, color: ['#ffb040', e.color][Math.floor(Math.random() * 2)], glow: true });
        ctx.strokeStyle = hexA(e.color, 0.5 * t); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 8, e.r * 0.9, e.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (!e.done) {
        e.done = true; e.dur += 500; e.born = now - e.dur + 500;
        particles.burst(e.x, e.y, 60, { colors: [e.color, '#ffb040', '#fff'], speed: 220, up: 80, g: 260, size: 3, life: 900, glow: true });
        particles.burst(e.x, e.y + 6, 20, { colors: ['rgba(80,60,50,0.7)'], shape: 'smoke', g: -30, speed: 60, size: 6, life: 1000 });
        particles.add({ x: e.x, y: e.y + 8, size: e.r, life: 500, color: e.color, shape: 'ring', glow: true });
        if (me && Math.abs(me.x * TS - e.x) < 400) shake = Math.max(shake, 8);
        audio.play('thunder', volAt(e.x / TS, e.y / TS) * 0.6);
      }
    } else if (e.shape === 'summon') {
      ctx.strokeStyle = hexA(e.color, 0.8 * (1 - t)); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(e.x, e.y, 14, 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = hexA(e.color, 0.25 * (1 - t)); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
function dirTo(e, f) {
  const dx = f.x - e.x, dy = f.y - e.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  return dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
}

function footstep(x, y, mine) {
  if (!map) return;
  const t = map.tiles[y * map.w + x];
  if (!DUSTY.has(t)) return;
  const col = t === T.SNOW ? 'rgba(245,250,255,0.9)' : t === T.SWAMP ? 'rgba(90,110,60,0.7)' : t === T.CAVE_FLOOR || t === T.RUIN_FLOOR ? 'rgba(120,110,100,0.6)' : 'rgba(170,140,100,0.7)';
  particles.burst(x * TS + 16, y * TS + 28, 4, { colors: [col], shape: 'smoke', g: -10, speed: 18, size: 2, life: 450, spread: 6 });
  if (mine) audio.play('step');
}

// ---------- HUD ----------
let chatTab = 'all';
function addChat(from, text, color, id, ch) {
  const div = document.createElement('div');
  div.dataset.ch = ch || (from ? 'all' : 'sys');
  if (color) div.style.color = color;
  if (from) { const b = document.createElement('b'); b.textContent = `${from}: `; div.appendChild(b); }
  div.appendChild(document.createTextNode(text));
  const box = $('chat');
  if (chatTab !== 'all' && div.dataset.ch !== chatTab) div.style.display = 'none';
  box.appendChild(div);
  while (box.children.length > 150) box.firstChild.remove();
  box.scrollTop = box.scrollHeight;
  setTimeout(() => div.classList.add('old'), 12000);
  if (id && from) {
    const e = ents.get(id) || npcs.find((n) => n.id === id);
    if (e) { e.bubble = text; e.bubbleAt = performance.now(); }
    if (id.startsWith('npc')) audio.play('talk');
    else if (id !== myId) audio.play('chat');
  }
}
document.querySelectorAll('.ctab').forEach((t) => (t.onclick = () => {
  chatTab = t.dataset.ch;
  document.querySelectorAll('.ctab').forEach((o) => o.classList.toggle('sel', o === t));
  for (const d of $('chat').children) d.style.display = chatTab === 'all' || d.dataset.ch === chatTab ? '' : 'none';
  $('chat').scrollTop = $('chat').scrollHeight;
}));

// ---------- icons ----------
function iconCanvas(item) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  drawIcon(c.getContext('2d'), item);
  return c;
}
function spellCanvas(id, color) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  drawSpellIcon(c.getContext('2d'), id, color || '#ffffff', 64);
  return c;
}
function gearOf(c) {
  const g = {};
  for (const [slot, k] of [['weapon', 'w'], ['offhand', 'o'], ['head', 'h'], ['chest', 'c']]) { const it = c?.eq?.[slot]; if (it) { g[k] = it.b; g[k + 'r'] = it.r; } }
  return g;
}
function drawPortrait(c) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  if (!char) return;
  drawHero(x, 0, c.width === 48 ? 10 : 4, { look: me?.look ?? look, cls: char.cls, g: gearOf(char), dir: 'down', step: 0 });
}

// ---------- tooltips ----------
const tip = $('tooltip');
function showTip(e, html) { tip.innerHTML = html; tip.classList.remove('hidden'); moveTip(e); }
function moveTip(e) {
  const r = tip.getBoundingClientRect();
  let x = e.clientX + 16, y = e.clientY + 12;
  if (x + r.width > innerWidth - 6) x = e.clientX - r.width - 12;
  if (y + r.height > innerHeight - 6) y = innerHeight - r.height - 6;
  tip.style.left = `${x}px`; tip.style.top = `${y}px`;
}
function hideTip() { tip.classList.add('hidden'); }
addEventListener('mousemove', (e) => { if (!tip.classList.contains('hidden')) moveTip(e); });
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function statLines(stats) {
  const out = [];
  for (const [k, v] of Object.entries(stats || {})) {
    if (k === 'dmg') out.push(['dmg', `${v[0]}–${v[1]} Damage`, (v[0] + v[1]) / 2]);
    else out.push([k, `+${v} ${STAT_LABEL[k] || k}`.replace('+' + v + ' %', `+${v}%`), v]);
  }
  return out;
}
function itemTip(it, opts = {}) {
  if (!it) return '';
  if (!it.b) {
    return `<div class="tn">${esc(it.name)}</div><div class="tt">${it.mat === 'trophy' ? 'Boss trophy' : it.mat && it.mat !== 'food' ? 'Material' : 'Consumable'}</div><div>${esc(it.desc || '')}</div>${it.n > 1 ? `<div class="tt">Stack: ${it.n}</div>` : ''}<div class="tv">Sells for ${it.value} gold</div>`;
  }
  const col = RARITY_COLOR[it.r] || '#fff';
  let h = `<div class="tn" style="color:${col}">${esc(it.name)}</div>`;
  h += `<div class="tt">${it.r[0].toUpperCase() + it.r.slice(1)} ${SLOT_NAME[it.slot] || it.slot} · Item level ${it.tier + 1}</div>`;
  const cur = opts.compare && char?.eq?.[it.slot];
  const curStats = cur && cur.uid !== it.uid ? Object.fromEntries(statLines(cur.stats).map(([k, , v]) => [k, v])) : null;
  for (const [k, line, v] of statLines(it.stats)) {
    const isBase = !it.affixes?.includes(k);
    let cmp = '';
    if (curStats) { const d = v - (curStats[k] || 0); if (Math.abs(d) >= 0.5) cmp = ` <span class="${d > 0 ? 'cmp-up' : 'cmp-dn'}">(${d > 0 ? '+' : ''}${Math.round(d)})</span>`; }
    h += `<div class="${isBase ? 'ts' : 'ta'}">${esc(line)}${cmp}</div>`;
  }
  if (curStats) for (const [k, v] of Object.entries(curStats)) if (!(k in (it.stats || {}))) h += `<div class="cmp-dn">−${Math.round(v)} ${esc(STAT_LABEL[k] || 'Damage')}</div>`;
  if (it.lore) h += `<div class="tl">“${esc(it.lore)}”</div>`;
  if (it.maxD) h += `<div class="tt" style="color:${it.d <= 0 ? '#ff5040' : it.d < it.maxD * 0.25 ? '#ffb040' : ''}">Durability ${it.d} / ${it.maxD}${it.d <= 0 ? ' — BROKEN' : ''}</div>`;
  if (it.req) h += `<div class="${vit && vit.level < it.req ? 'tr' : 'tt'}">Requires level ${it.req}</div>`;
  if (it.classes) h += `<div class="${char && classes && !it.classes.includes(classes[char.cls]?.name) ? 'tr' : 'tc'}">Classes: ${it.classes.join(', ')}</div>`;
  if (opts.price != null) h += `<div class="tv">Price: ${opts.price} gold</div>`;
  else if (it.value != null) h += `<div class="tv">Sells for ${it.value} gold</div>`;
  if (curStats) h += `<div class="tt">Compared with your ${esc(cur.name)}</div>`;
  return h;
}
function spellTip(id, S, live) {
  const res = S.res === 'en' ? 'Energy' : 'Mana';
  return `<div class="tn" style="color:${S.color}">${esc(S.name)}${S.ult ? ' <span style="color:#ffb040">(Ultimate)</span>' : ''}</div>
    <div class="tt">${live ? live.cost : S.cost} ${res} · ${live ? +live.cd.toFixed(1) : S.cd}s cooldown${S.range ? ` · Range ${S.range}` : ''}</div>
    <div>${esc(S.desc)}</div>${S.ult ? '<div class="tl">Unlocked by a tier 4 talent.</div>' : !live ? `<div class="tt">Learned at level ${S.lvl}</div>` : ''}`;
}

// ---------- action bar ----------
function renderSpellbar() {
  const bar = $('spellbar'); bar.innerHTML = '';
  const list = char.spells;
  for (let i = 0; i < 6; i++) {
    const sp = list[i];
    const el = document.createElement('div'); el.className = 'aslot';
    const k = document.createElement('span'); k.className = 'key'; k.textContent = i + 1; el.appendChild(k);
    if (!sp) { el.classList.add('empty'); bar.appendChild(el); continue; }
    if (sp.ult) el.classList.add('ult');
    el.dataset.spell = sp.id;
    el.appendChild(spellCanvas(sp.id, sp.color));
    const cost = document.createElement('span'); cost.className = 'cost' + (sp.res === 'en' ? ' en' : ''); cost.textContent = sp.cost || ''; el.appendChild(cost);
    const cd = document.createElement('canvas'); cd.className = 'cd'; cd.width = 50; cd.height = 50; el.appendChild(cd);
    const ct = document.createElement('span'); ct.className = 'cdtext'; el.appendChild(ct);
    el.onclick = () => castSlot(i);
    el.onmouseenter = (e) => showTip(e, spellTip(sp.id, sp, sp)); el.onmouseleave = hideTip;
    bar.appendChild(el);
  }
  updateSpellbarRes();
}
function updateSpellbarRes() {
  if (!char || !vit) return;
  for (const el of $('spellbar').children) {
    const sp = char.spells.find((q) => q.id === el.dataset.spell);
    if (sp) el.classList.toggle('nores', (sp.res === 'en' ? vit.en : vit.mp) < sp.cost);
  }
}
function updateCooldowns(now) {
  for (const el of $('spellbar').children) {
    const id = el.dataset.spell; if (!id) continue;
    const c = cds[id], cv = el.querySelector('.cd'), ct = el.querySelector('.cdtext');
    const x = cv.getContext('2d'); x.clearRect(0, 0, 50, 50);
    let left = 0, frac = 0;
    if (c) { left = c.ms - (now - c.start); frac = left / c.ms; }
    if (left <= 0 && now < gcdUntil) { left = gcdUntil - now; frac = left / 300; }
    if (left > 0) {
      x.fillStyle = 'rgba(0,0,0,.62)'; x.beginPath(); x.moveTo(25, 25);
      x.arc(25, 25, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); x.closePath(); x.fill();
      ct.textContent = left > 1000 ? Math.ceil(left / 1000) : '';
      el.dataset.wasCd = '1';
    } else {
      ct.textContent = '';
      if (el.dataset.wasCd) { el.dataset.wasCd = ''; el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
    }
  }
}
function castSlot(i) {
  const sp = char?.spells[i];
  if (!sp || !me || me.dead) return;
  const c = cds[sp.id];
  if (c && performance.now() - c.start < c.ms - 80) { audio.play('ui'); return; }
  send({ t: 'cast', spell: sp.id });
  const el = $('spellbar').children[i];
  if (el) { el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
}
const POTS = [['Q', 'heal', ['potion', 'bigpotion', 'elixir']], ['R', 'mana', ['manapot', 'bigmana']]];
function renderPotbar() {
  const bar = $('potbar'); bar.innerHTML = '';
  for (const [key, kind, keys] of POTS) {
    const el = document.createElement('div'); el.className = 'aslot';
    const k = document.createElement('span'); k.className = 'key'; k.textContent = key; el.appendChild(k);
    let best = null, n = 0;
    for (const it of char.inv) if (it && !it.b && keys.includes(it.k)) { n += it.n; if (!best || keys.indexOf(it.k) < keys.indexOf(best.k)) best = it; }
    if (!best) { el.classList.add('empty'); el.appendChild(iconCanvas(keys[0])); }
    else {
      el.appendChild(iconCanvas(best.k));
      const c = document.createElement('span'); c.className = 'count'; c.textContent = n; el.appendChild(c);
      el.onmouseenter = (e) => showTip(e, itemTip(best)); el.onmouseleave = hideTip;
    }
    el.onclick = () => quaff(kind, el);
    bar.appendChild(el);
  }
}
function quaff(kind, el) {
  send({ t: 'quaff', kind });
  el = el || $('potbar').children[kind === 'mana' ? 1 : 0];
  if (el) { el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
}

// ---------- character window ----------
let curTab = 'inventory';
function openWin(tab, toggle) {
  const w = $('charwin');
  if (toggle && !w.classList.contains('hidden') && curTab === tab) { w.classList.add('hidden'); hideTip(); audio.play('ui'); return; }
  curTab = tab;
  document.querySelectorAll('#charwin .tab').forEach((t) => t.classList.toggle('sel', t.dataset.tab === tab));
  document.querySelectorAll('#charwin .tabpage').forEach((t) => t.classList.toggle('sel', t.id === 'tab-' + tab));
  w.classList.remove('hidden'); audio.play('ui');
}
document.querySelectorAll('#charwin .tab').forEach((t) => (t.onclick = () => openWin(t.dataset.tab)));
document.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openWin(b.dataset.open, true)));
$('talent-alert').onclick = () => openWin('talents');

let dragFrom = null;
function itemSlot(it, cls) {
  const el = document.createElement('div'); el.className = cls;
  if (!it) return el;
  el.appendChild(iconCanvas(it.b ? it : it.k));
  if (it.r && it.r !== 'common') el.classList.add('r-' + it.r);
  if (it.b && it.d <= 0) el.classList.add('broken');
  else if (it.b && it.d < it.maxD * 0.25) el.classList.add('dur-low');
  if (it.n > 1) { const c = document.createElement('span'); c.className = 'count'; c.textContent = it.n; el.appendChild(c); }
  return el;
}
function renderInventory() {
  const inv = $('inv'); inv.innerHTML = '';
  char.inv.forEach((it, i) => {
    const el = itemSlot(it, 'islot');
    el.draggable = !!it;
    if (it) {
      el.onmouseenter = (e) => showTip(e, itemTip(it, { compare: !!it.b }));
      el.onmouseleave = hideTip;
      el.onclick = (e) => {
        hideTip();
        if (stashOpen) { send({ t: 'stash', action: 'put', slot: i }); audio.play('item'); return; }
        if (ptrade) { send({ t: 'ptrade', action: 'offer', slot: i }); audio.play('ui'); return; }
        if (e.shiftKey) { send({ t: 'drop', slot: i }); audio.play('ui'); return; }
        send({ t: 'use', slot: i });
        if (!it.b) audio.play('potion');
      };
      el.oncontextmenu = (e) => {
        e.preventDefault(); hideTip();
        if (!$('shop').classList.contains('hidden')) { send({ t: 'sell', slot: i }); audio.play('coin'); }
        else addChat(null, 'Visit a merchant to sell items. Shift-click drops an item.', '#c8b890');
      };
      el.ondragstart = (e) => { dragFrom = i; el.classList.add('drag'); hideTip(); e.dataTransfer.effectAllowed = 'move'; };
      el.ondragend = () => { el.classList.remove('drag'); dragFrom = null; };
    }
    el.ondragover = (e) => { if (dragFrom !== null) { e.preventDefault(); el.classList.add('over'); } };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = (e) => { e.preventDefault(); el.classList.remove('over'); if (dragFrom !== null && dragFrom !== i) { send({ t: 'swap', a: dragFrom, b: i }); audio.play('ui'); } };
    if (ptrade && ptrade.mine.items.some((o) => o.slot === i)) el.classList.add('offered');
    inv.appendChild(el);
  });
  $('inv-count').textContent = `${char.inv.filter(Boolean).length} / ${char.inv.length} slots used`;
  document.querySelectorAll('.paperdoll .eq-slot').forEach((slotEl) => {
    const slot = slotEl.dataset.slot, it = char.eq[slot];
    const fresh = itemSlot(it, 'eq-slot');
    fresh.dataset.slot = slot;
    if (!it) { const i = document.createElement('i'); i.textContent = SLOT_NAME[slot]; fresh.appendChild(i); }
    else {
      fresh.onmouseenter = (e) => showTip(e, itemTip(it) + '<div class="tt">Click to unequip</div>');
      fresh.onmouseleave = hideTip;
      fresh.onclick = () => { hideTip(); send({ t: 'unequip', slot }); audio.play('ui'); };
    }
    slotEl.replaceWith(fresh);
  });
}
function srow(label, val) { return `<div class="srow"><span>${label}</span><b>${val}</b></div>`; }
function renderStatsTab() {
  const s = char.stats, C = classes?.[char.cls];
  $('st-attr').innerHTML = srow('Class', C?.name || char.cls) + srow('Level', char.level) + srow('Strength', s.str) + srow('Dexterity', s.dex) + srow('Intellect', s.int) + srow('Vitality', s.vit)
    + srow('Health', vit?.maxHp ?? '') + srow(C?.res === 'en' ? 'Energy' : 'Mana', C?.res === 'en' ? vit?.maxEn ?? '' : vit?.maxMp ?? '');
  $('st-combat').innerHTML = srow('Weapon damage', `${s.dmg[0]}–${s.dmg[1]}`) + srow('Spell power', s.spell) + srow('Armour', s.armor)
    + srow('Critical chance', `${s.crit}%`) + srow('Critical damage', `${s.critDmg}%`) + srow('Dodge', `${s.dodge}%`) + srow('Lifesteal', `${s.lifesteal}%`)
    + (s.melee ? srow('Weapon damage bonus', `+${s.melee}%`) : '') + (s.spellPct ? srow('Spell damage bonus', `+${s.spellPct}%`) : '') + (s.heal ? srow('Healing bonus', `+${s.heal}%`) : '');
  const r = char.record;
  $('st-record').innerHTML = srow('Monsters slain', r.kills) + srow('Bosses slain', r.bossKills) + srow('Deaths', r.deaths)
    + srow('K/D', r.deaths ? (r.kills / r.deaths).toFixed(1) : r.kills) + srow('Gold', char.gold);
  const worn = Object.values(char.eq).filter(Boolean);
  const low = worn.filter((it) => it.d < it.maxD * 0.25).length;
  $('st-repair').innerHTML = srow('Repair cost', `${char.repairCost} gold`) + (low ? `<div class="srow" style="color:#ffb040">${low} item(s) nearly broken</div>` : '');
}
$('btn-repair').onclick = () => { send({ t: 'repair' }); };
$('shop-repair').onclick = () => { send({ t: 'repair' }); };

const FX_GLYPH = {
  hpPct: ['heart', '#ff5a5a'], defPct: ['shield', '#9aa8c0'], thorns: ['sun', '#d0a060'], meleePct: ['sword', '#ffb040'], bleed: ['drop', '#d02020'],
  execute: ['mark', '#ff3030'], healOnKill: ['heart', '#7dff9b'], enOnKill: ['horn', '#8aff6a'], enPct: ['horn', '#6adf3a'], enRegen: ['leaf', '#6adf3a'],
  critPct: ['dagger', '#ffe060'], dmgPct: ['sword', '#ff7040'], burnChance: ['flame', '#ff7020'], spellPct: ['star', '#c08aff'], shatter: ['flake', '#9ae0ff'],
  mpPct: ['orb', '#4a8aff'], mpRegen: ['drop', '#4a8aff'], cdr: ['star', '#ffffff'], lifesteal: ['heart', '#c02040'], cheatDeath: ['wings', '#fff6c0'],
  healPct: ['cross', '#7dff9b'], manaOnHit: ['orb', '#7ab0ff'], dotPct: ['skull', '#6aff4a'], petPct: ['skull', '#c8ffb0'], petHp: ['heart', '#c8ffb0'],
  manaOnKill: ['orb', '#9a4aff'], critDmg: ['mark', '#ffe060'], poisonChance: ['drop', '#8aff40'], cleaveHit: ['sword', '#ffffff'], dodge: ['cloak', '#d0d0ff'], dex: ['step', '#8a6aff'],
};
function talentGlyph(t) {
  const fx = t.fx || {};
  if (fx.spell) return [fx.spell, spellDefs[fx.spell]?.color];
  for (const k of Object.keys(fx)) { const id = k.split('_')[0]; if (spellDefs[id]) return [id, spellDefs[id].color]; }
  for (const k of Object.keys(fx)) if (FX_GLYPH[k]) return FX_GLYPH[k];
  return ['star', '#ffd24a'];
}
function renderTalents() {
  if (!talentTree) return;
  $('tal-points').textContent = `${char.points} talent point${char.points === 1 ? '' : 's'} available`;
  $('btn-respec').textContent = `Reset talents (${char.respecCost} gold)`;
  const box = $('tal-trees'); box.innerHTML = '';
  talentTree.trees.forEach((tree) => {
    const spent = tree.talents.reduce((n, t) => n + (char.talents[t.id] || 0), 0);
    const div = document.createElement('div'); div.className = 'tree';
    div.innerHTML = `<h4>${esc(tree.name)}</h4><div class="tdesc">${esc(tree.desc || '')}</div><div class="spent">${spent} points spent</div>`;
    for (let tier = 0; tier < 4; tier++) {
      const row = document.createElement('div'); row.className = 'tier';
      for (const t of tree.talents.filter((q) => q.tier === tier)) {
        const rank = char.talents[t.id] || 0, need = talentTree.tierReq[tier];
        const unlocked = spent >= need && char.level >= 1;
        const el = document.createElement('div'); el.className = 'tal';
        if (tier === 3) el.classList.add('ultimate');
        const [gid, gcol] = talentGlyph(t);
        el.appendChild(spellCanvas(gid, gcol));
        const rk = document.createElement('span'); rk.className = 'rank'; rk.textContent = `${rank}/${t.max}`; el.appendChild(rk);
        if (!unlocked && !rank) el.classList.add('locked');
        else if (rank >= t.max) el.classList.add('max');
        else if (char.points > 0) el.classList.add('can');
        else if (rank) el.classList.add('some');
        const ultSpell = t.fx?.spell && spellDefs[t.fx.spell];
        el.onmouseenter = (e) => showTip(e, `<div class="tn" style="color:#ffd24a">${esc(t.name)}</div><div class="tt">Rank ${rank} / ${t.max}${tier ? ` · Requires ${need} points in ${esc(tree.name)}` : ''}</div><div>${esc(t.desc)}</div>`
          + (ultSpell ? `<hr style="border-color:#3c2f20">${spellTip(t.fx.spell, ultSpell)}` : '')
          + (char.points > 0 && unlocked && rank < t.max ? '<div class="tc">Click to learn</div>' : ''));
        el.onmouseleave = hideTip;
        el.onclick = () => { if (char.points > 0 && unlocked && rank < t.max) { send({ t: 'talent', id: t.id }); audio.play('item'); } else audio.play('ui'); };
        row.appendChild(el);
      }
      div.appendChild(row);
    }
    box.appendChild(div);
  });
}
$('btn-respec').onclick = () => { if (confirm(`Reset all talents for ${char.respecCost} gold?`)) send({ t: 'respec' }); };
function renderSpellbook() {
  const box = $('spellbook'); box.innerHTML = '';
  const known = new Map(char.spells.map((s) => [s.id, s]));
  for (const [id, S] of Object.entries(spellDefs)) {
    if (S.cls !== char.cls) continue;
    const live = known.get(id);
    const div = document.createElement('div'); div.className = 'sb' + (live ? '' : ' locked');
    div.appendChild(spellCanvas(id, S.color));
    const t = document.createElement('div');
    const keyIdx = char.spells.findIndex((s) => s.id === id);
    t.innerHTML = `<div class="n">${esc(S.name)}${keyIdx >= 0 && keyIdx < 6 ? ` <small>[${keyIdx + 1}]</small>` : ''}${S.ult ? ' <small style="color:#ffb040">Ultimate</small>' : ''}</div>`
      + `<div class="m">${live ? live.cost : S.cost} ${S.res === 'en' ? 'Energy' : 'Mana'} · ${live ? +live.cd.toFixed(1) : S.cd}s${live ? '' : S.ult ? ' · Talent' : ` · Level ${S.lvl}`}</div><div class="d">${esc(S.desc)}</div>`;
    div.appendChild(t);
    box.appendChild(div);
  }
}

// ---------- quests & dialog ----------
function renderQuests(s) {
  const box = $('quest-tracker'); box.innerHTML = '';
  for (const q of s.quests || []) {
    const div = document.createElement('div'); div.className = 'qt' + (q.ready ? ' ready' : '');
    const t = document.createElement('div'); t.className = 'qt-title'; t.textContent = q.title;
    const o = document.createElement('div'); o.className = 'qt-obj';
    o.textContent = q.ready ? `Return to ${q.turnin}` : q.type === 'kill' ? `${q.target}: ${q.progress} / ${q.need}` : `Speak to ${q.turnin}`;
    div.append(t, o); box.appendChild(div);
  }
  box.classList.toggle('hidden', !(s.quests || []).length);
}
function openDialog(m) {
  $('shop').classList.add('hidden');
  $('dlg-name').textContent = m.npc;
  $('dlg-text').textContent = m.text;
  const qb = $('dlg-quest');
  dialogQuest = m.quest ? { ...m.quest, mode: m.mode } : null;
  qb.classList.toggle('hidden', !m.quest);
  if (m.quest) {
    $('dlg-qtitle').textContent = m.quest.title;
    $('dlg-qobj').textContent = m.quest.objective;
    const r = m.quest.rewards, parts = [`${r.xp} XP`, `${r.gold} gold`, ...r.items];
    $('dlg-qrew').textContent = `Rewards: ${parts.join(' · ')}`;
  }
  $('dlg-accept').classList.toggle('hidden', m.mode !== 'offer');
  $('dlg-complete').classList.toggle('hidden', m.mode !== 'turnin');
  $('dlg-trade').classList.toggle('hidden', !m.shop);
  $('dlg-buy').classList.toggle('hidden', !m.buy); if (m.buy) $('dlg-buy').textContent = m.buy;
  $('dialog').classList.remove('hidden');
  audio.play('talk');
}
function closeDialog() { $('dialog').classList.add('hidden'); dialogQuest = null; }
$('dlg-accept').onclick = () => { if (dialogQuest) send({ t: 'quest', action: 'accept', id: dialogQuest.id }); closeDialog(); };
$('dlg-complete').onclick = () => { if (dialogQuest) send({ t: 'quest', action: 'complete', id: dialogQuest.id }); closeDialog(); };
$('dlg-trade').onclick = () => { send({ t: 'trade' }); closeDialog(); };
$('dlg-buy').onclick = () => { send({ t: 'buyhouse' }); closeDialog(); };
$('dlg-close').onclick = () => { closeDialog(); audio.play('ui'); };

let shopData = null;
function openShop(m) {
  shopData = m;
  $('shop-title').textContent = m.npc;
  const box = $('shop-items'); box.innerHTML = '';
  for (const it of m.items) {
    const row = document.createElement('div'); row.className = 'shop-item';
    const gold = char ? char.gold : 0;
    if (gold < it.price) row.classList.add('poor');
    const lvlLow = it.req && vit && vit.level < it.req;
    const wrongCls = it.classes && char && classes && !it.classes.includes(classes[char.cls]?.name);
    const name = document.createElement('div'); name.className = 'name';
    const n1 = document.createElement('div'); n1.textContent = it.name; if (it.r) n1.style.color = RARITY_COLOR[it.r];
    const n2 = document.createElement('div'); n2.className = 'stat';
    n2.textContent = it.b ? statLines(it.stats).slice(0, 2).map((l) => l[1]).join(' · ') + (it.req > 1 ? ` · Lv ${it.req}` : '') : it.desc || '';
    if (lvlLow || wrongCls) n2.style.color = '#ff7a6a';
    name.append(n1, n2);
    const price = document.createElement('span'); price.className = 'price'; price.textContent = `${it.price} g`;
    const ic = iconCanvas(it.b ? it : it.k);
    row.append(ic, name, price);
    row.onmouseenter = (e) => showTip(e, itemTip(it, { compare: !!it.b, price: it.price }));
    row.onmouseleave = hideTip;
    row.onclick = () => { send({ t: 'buy', key: it.key }); audio.play(gold >= it.price ? 'buy' : 'ui'); };
    box.appendChild(row);
  }
  $('shop').classList.remove('hidden');
}
new MutationObserver(() => $('hud').classList.toggle('shopping', !$('shop').classList.contains('hidden'))).observe($('shop'), { attributes: true });
new MutationObserver(() => $('hud').classList.toggle('trading', !$('ptrade').classList.contains('hidden'))).observe($('ptrade'), { attributes: true });
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => { $(b.dataset.close).classList.add('hidden'); audio.play('ui'); }));

let titleTimer = 0;
function regionSub(r) {
  const lv = r.lv ? `Level ${r.lv[0]}${r.lv[1] !== r.lv[0] ? '–' + r.lv[1] : ''}` : r.safe ? 'Safe zone' : '';
  return [lv, r.sub].filter(Boolean).join('  ·  ');
}
function titleCard(big, small) {
  const el = $('title-card');
  el.querySelector('.big').textContent = big; el.querySelector('.small').textContent = small;
  el.classList.add('show');
  clearTimeout(titleTimer); titleTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ---------- menu ----------
$('vol-music').value = audio.vol.music; $('vol-sfx').value = audio.vol.sfx;
$('vol-music').oninput = (e) => audio.setVolume('music', Number(e.target.value));
$('vol-sfx').oninput = (e) => audio.setVolume('sfx', Number(e.target.value));
$('menu-resume').onclick = () => { $('menu').classList.add('hidden'); audio.play('ui'); };
$('menu-fullscreen').onclick = () => window.wildmark?.toggleFullscreen();
$('menu-logout').onclick = () => location.reload();
$('menu-quit').onclick = () => window.wildmark?.quit();

// ---------- input ----------
const chatInput = $('chat-input');
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { if (chatInput.value.trim()) send({ t: 'chat', text: chatInput.value }); chatInput.value = ''; chatInput.blur(); }
  if (e.key === 'Escape') chatInput.blur();
  e.stopPropagation();
});
addEventListener('keydown', (e) => {
  if (!myId || document.activeElement === chatInput) return;
  const dir = KEYMAP[e.key];
  if (dir) { if (!held.includes(dir)) held.push(dir); e.preventDefault(); return; }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === ' ') { e.preventDefault(); if (!e.repeat) send({ t: 'attack' }); }
  else if (k === 'Enter') { e.preventDefault(); chatInput.focus(); }
  else if (k === 'e') {
    if (!$('dialog').classList.contains('hidden') && dialogQuest) {
      if (dialogQuest.mode === 'offer') $('dlg-accept').click(); else if (dialogQuest.mode === 'turnin') $('dlg-complete').click(); else closeDialog();
    } else if (!$('dialog').classList.contains('hidden')) closeDialog();
    else send({ t: 'interact' });
  }
  else if (k === 'q') quaff('heal');
  else if (k === 'r') quaff('mana');
  else if (k >= '1' && k <= '6') { if (!e.repeat) castSlot(Number(k) - 1); }
  else if (k === 'Tab') { e.preventDefault(); cycleTarget(); }
  else if (k === 'b' || k === 'i') openWin('inventory', true);
  else if (k === 'c') openWin('stats', true);
  else if (k === 't') openWin('talents', true);
  else if (k === 'p') openWin('spells', true);
  else if (k === 'k') openWin('skills', true);
  else if (k === 'm') toggleWorldMap();
  else if (k === 'Escape') {
    hideTip();
    if (!$('dialog').classList.contains('hidden')) closeDialog();
    else if (!$('worldmap').classList.contains('hidden')) $('worldmap').classList.add('hidden');
    else if (stashOpen) { $('stash').classList.add('hidden'); }
    else if (ptrade) send({ t: 'ptrade', action: 'cancel' });
    else if (!$('shop').classList.contains('hidden')) $('shop').classList.add('hidden');
    else if (!$('charwin').classList.contains('hidden')) $('charwin').classList.add('hidden');
    else $('menu').classList.toggle('hidden');
    audio.play('ui');
  }
});
function setTarget(id) {
  target = { id, until: performance.now() + 30000 };
  send({ t: 'target', id });
}
function cycleTarget() {
  if (!me) return;
  const list = [...ents.values()].filter((e) => e.type === 'monster' && !e.ally && dist(e.x, e.y) <= 8)
    .sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y));
  if (!list.length) return;
  const i = target ? list.findIndex((e) => e.id === target.id) : -1;
  setTarget(list[(i + 1) % list.length].id);
  audio.play('ui');
}
canvas.addEventListener('mousedown', (e) => {
  if (!myId || !map) return;
  const wx = (e.clientX * dpr) / zoom / TS + camX, wy = (e.clientY * dpr) / zoom / TS + camY;
  let best = null, bd = 1.2;
  for (const en of ents.values()) {
    if (en.type !== 'monster' || en.ally) continue;
    const d = Math.hypot(en.rx + 0.5 - wx, en.ry + 0.4 - wy);
    if (d < bd) { bd = d; best = en; }
  }
  if (best) setTarget(best.id);
});
addEventListener('keyup', (e) => { const dir = KEYMAP[e.key]; if (dir && held.includes(dir)) held.splice(held.indexOf(dir), 1); });
addEventListener('blur', () => (held.length = 0));

function tileAt(x, y) { return !map || x < 0 || y < 0 || x >= map.w || y >= map.h ? T.CAVE_WALL : map.tiles[y * map.w + x]; }
function blocked(x, y) {
  if (BLOCKING.has(tileAt(x, y))) return true;
  for (const e of ents.values()) if (e !== me && e.x === x && e.y === y && !e.dead) return true;
  return npcs.some((n) => n.x === x && n.y === y);
}

function updateMovement(now) {
  const st = me?.st || [];
  if (!me || me.dead || !held.length || st.includes('stun') || now - lastMoveSent < (st.includes('slow') ? 275 : MOVE_MS)) return;
  const dir = held[held.length - 1];
  lastMoveSent = now;
  me.dir = dir;
  const [dx, dy] = DIRS[dir];
  if (!blocked(me.x + dx, me.y + dy)) { me.x += dx; me.y += dy; send({ t: 'move', dir }); footstep(me.x, me.y, true); }
  else send({ t: 'face', dir });
  $('shop').classList.add('hidden'); closeDialog();
}

// ---------- simulation ----------
function stepToward(e, dt, msPerTile) {
  const max = dt / msPerTile;
  const dx = e.x - e.rx, dy = e.y - e.ry;
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) { e.rx = e.x; e.ry = e.y; return; }
  const mx = Math.max(-max, Math.min(max, dx)), my = Math.max(-max, Math.min(max, dy));
  e.rx += mx; e.ry += my;
  e.walk = (e.walk || 0) + Math.abs(mx) + Math.abs(my);
  e.moving = Math.abs(dx) + Math.abs(dy) > 0.001;
}

function simulate(dt, now, sky) {
  for (const e of ents.values()) stepToward(e, dt, e.type === 'monster' ? (e.kind === 'slime' ? 600 : 260) : MOVE_MS - 5);
  for (const n of npcs) stepToward(n, dt, 400);
  particles.update(dt);
  shake *= Math.pow(0.0025, dt / 1000);
  hurtFlash = Math.max(0, hurtFlash - dt / 600);
  lightning = Math.max(0, lightning - dt / 280);
  ghosts = ghosts.filter((g) => now - g.born < 550);
  slashes = slashes.filter((s) => now - s.born < 180);
  floaters = floaters.filter((f) => now - f.born < 1100);

  // Camera with a little look-ahead
  if (map) {
    let tx, ty;
    if (me) {
      const [lx, ly] = me.moving ? DIRS[me.dir] : [0, 0];
      tx = me.rx + 0.5 + lx * 1.2 - viewW / 2; ty = me.ry + 0.5 + ly * 1.0 - viewH / 2;
    } else {
      tx = 80 - viewW / 2 + Math.sin(now / 9000) * 7; ty = 64 - viewH / 2 + Math.cos(now / 12000) * 5;
    }
    const k = 1 - Math.exp(-dt / 140);
    camX += (tx - camX) * k; camY += (ty - camY) * k;
    camX = map.w <= viewW ? (map.w - viewW) / 2 : Math.max(0, Math.min(map.w - viewW, camX));
    camY = map.h <= viewH ? (map.h - viewH) / 2 : Math.max(0, Math.min(map.h - viewH, camY));
  }

  // Climate: snow in the north, fog in the swamp and the crypt
  const W = canvas.width, H = canvas.height;
  const wantSnow = climate === 'snow' ? (raining ? 320 : 140) : 0;
  if (snowFlakes.length > wantSnow) snowFlakes.length = wantSnow;
  while (snowFlakes.length < wantSnow) snowFlakes.push({ x: rnd(0, W), y: rnd(-H, H), sp: rnd(0.04, 0.12), r: rnd(1, 2.6), seed: rnd(0, 100) });
  for (const f of snowFlakes) {
    f.y += f.sp * dt * dpr * (raining ? 1.8 : 1); f.x += (Math.sin(now / 1200 + f.seed) * 0.03 - (raining ? 0.12 : 0.02)) * dt * dpr;
    if (f.y > H) { f.y = rnd(-40, 0); f.x = rnd(0, W + 100); } if (f.x < -20) f.x = W + 10;
  }
  const wantFog = climate === 'fog' || map?.theme === 'crypt' ? 9 : 0;
  if (fogs.length > wantFog) fogs.length = wantFog;
  while (fogs.length < wantFog) fogs.push({ x: rnd(-0.2, 1.2), y: rnd(0, 1), r: rnd(0.25, 0.5), v: rnd(0.000004, 0.00001), a: rnd(0.12, 0.22) });
  for (const f of fogs) { f.x += f.v * dt; if (f.x - f.r > 1.2) { f.x = -0.4; f.y = rnd(0, 1); } }

  if (!map || map.id !== 'overworld') return;
  const x0 = Math.floor(camX), y0 = Math.floor(camY), x1 = Math.ceil(camX + viewW), y1 = Math.ceil(camY + viewH);
  const inView = (x, y) => x > camX * TS - 40 && x < (camX + viewW) * TS + 40 && y > camY * TS - 40 && y < (camY + viewH) * TS + 40;
  const randTile = () => [Math.floor(rnd(x0, x1)), Math.floor(rnd(y0, y1))];

  // Falling leaves
  for (let i = 0; i < 3; i++) if (Math.random() < dt * 0.004) {
    const [x, y] = randTile();
    if (tileAt(x, y) === T.TREE) {
      particles.add({ x: x * TS + 16 + rnd(-14, 14), y: y * TS - 30 + rnd(-10, 10), vx: rnd(8, 22), vy: rnd(10, 18), life: rnd(3500, 5500), color: ['#4f9334', '#7aa83a', '#c8a030', '#3d8a30'][Math.floor(Math.random() * 4)], shape: 'leaf', seed: Math.random() * 10, size: 2 });
    }
  }
  // Water glints by day
  if (!sky.night && Math.random() < dt * 0.03) {
    const [x, y] = randTile();
    if (tileAt(x, y) === T.WATER || tileAt(x, y) === T.ICE) particles.add({ x: x * TS + rnd(4, 28), y: y * TS + rnd(4, 28), life: rnd(300, 700), size: rnd(1, 2), color: '#ffffff', glow: true });
  }
  // Butterflies by day, fireflies at night
  const wantButterflies = !sky.night && !raining ? 8 : 0;
  butterflies = butterflies.filter((b) => inView(b.x, b.y) && wantButterflies);
  for (let tries = 0; butterflies.length < wantButterflies && tries < 10; tries++) {
    const [x, y] = randTile();
    if (tileAt(x, y) !== T.GRASS && tileAt(x, y) !== T.FLOWERS) continue;
    butterflies.push({ x: x * TS + 16, y: y * TS + 10, seed: Math.random() * 100, color: ['#fff27a', '#ff9ad0', '#9ad0ff', '#ffffff', '#ffb050'][Math.floor(Math.random() * 5)] });
  }
  for (const b of butterflies) { b.x += Math.sin(now / 900 + b.seed) * dt * 0.03; b.y += Math.cos(now / 700 + b.seed * 2) * dt * 0.02; }

  const wantFlies = sky.night && !raining && map.theme !== 'interior' ? 30 : 0;
  fireflies = fireflies.filter((f) => inView(f.x, f.y) && wantFlies);
  while (fireflies.length < wantFlies) {
    const [x, y] = randTile();
    fireflies.push({ x: x * TS + rnd(0, 32), y: y * TS + rnd(0, 32), seed: Math.random() * 100 });
  }
  for (const f of fireflies) { f.x += Math.sin(now / 1300 + f.seed) * dt * 0.012; f.y += Math.cos(now / 1100 + f.seed * 3) * dt * 0.01; }

  // A flock of birds now and then
  if (!sky.night && !raining && now > nextBirds && map.theme !== 'interior') {
    nextBirds = now + rnd(15000, 35000);
    const by = (camY + rnd(1, viewH - 1)) * TS, bx = camX * TS - 60, n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) birds.push({ x: bx - i * 18 - rnd(0, 10), y: by + (i % 2) * 12 + rnd(-6, 6), vx: rnd(0.11, 0.13), seed: Math.random() * 10 });
  }
  birds = birds.filter((b) => b.x < (camX + viewW) * TS + 80);
  for (const b of birds) { b.x += b.vx * dt; b.y -= dt * 0.01; }

  // Rain and lightning
  if (raining && climate !== 'snow') {
    const W = canvas.width, H = canvas.height;
    while (rainDrops.length < 260) rainDrops.push({ x: rnd(0, W + 200), y: rnd(-H, H), sp: rnd(0.9, 1.4), len: rnd(10, 18) });
    for (const d of rainDrops) { d.y += d.sp * dt * dpr; d.x -= d.sp * dt * 0.25 * dpr; if (d.y > H) { d.y = rnd(-60, 0); d.x = rnd(0, W + 200); } }
    if (Math.random() < dt * 0.08) {
      const [x, y] = randTile();
      if (tileAt(x, y) !== T.WATER && !BLOCKING.has(tileAt(x, y))) particles.add({ x: x * TS + rnd(0, 32), y: y * TS + rnd(0, 32), size: 6, life: 300, color: 'rgba(200,220,255,0.7)', shape: 'ring' });
    }
    if (now > nextThunder) {
      if (nextThunder) { lightning = 1; setTimeout(() => audio.play('thunder'), rnd(400, 1800)); }
      nextThunder = now + rnd(15000, 45000);
    }
  } else rainDrops = [];
}

// ---------- rendering ----------
function render(now) {
  try { frame(now); } catch (err) { console.error(err); }
  requestAnimationFrame(render);
}
function frame(now) {
  const dt = Math.min(50, now - lastFrame); lastFrame = now;
  const phase = forcePhase ?? ((((Date.now() + clockOffset) % dayMs) + dayMs) % dayMs) / dayMs;
  if (forceRain !== null) raining = forceRain;
  const indoor = map?.theme === 'interior';
  const cave = !!map && map.id !== 'overworld' && map.id !== 'hearth';
  const sky = indoor ? { dark: 0.42, warm: 0, sun: 0, night: false, indoor: true } : skyAt(phase, raining && !cave);
  setLampsOn(cave || sky.dark > 0.15);
  updateMovement(now);
  simulate(dt, now, sky);
  if (now - wmLast > 120 && !$('worldmap').classList.contains('hidden')) drawWorldMap(now);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  if (!map) return;

  const sx = shake > 0.2 ? rnd(-shake, shake) : 0, sy = shake > 0.2 ? rnd(-shake, shake) : 0;
  const camPX = Math.round((camX * TS + sx) * zoom) / zoom, camPY = Math.round((camY * TS + sy) * zoom) / zoom;
  ctx.setTransform(zoom, 0, 0, zoom, -camPX * zoom, -camPY * zoom);

  const x0 = Math.floor(camX) - 1, y0 = Math.floor(camY) - 1, x1 = Math.ceil(camX + viewW) + 1, y1 = Math.ceil(camY + viewH) + 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) continue;
    drawGround(ctx, tileAt, x, y, x * TS, y * TS, now);
  }
  for (const d of drops) {
    const bob = Math.sin(now / 300 + d.x) * 2;
    const r = d.r, col = r ? RARITY_COLOR[r] : null;
    if (r === 'epic' || r === 'legendary') {
      // Loot beam so good drops are seen from afar
      const h = r === 'legendary' ? 90 : 60, bx = d.x * TS + 16, by = d.y * TS + 20;
      const g = ctx.createLinearGradient(0, by - h, 0, by);
      g.addColorStop(0, hexA(col, 0)); g.addColorStop(1, hexA(col, 0.6 + 0.2 * Math.sin(now / 200)));
      ctx.fillStyle = g; ctx.fillRect(bx - 4, by - h, 8, h);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(col, 0.5); ctx.fillRect(bx - 1, by - h * 0.8, 2, h * 0.8); ctx.globalCompositeOperation = 'source-over';
      if (Math.random() < 0.15) particles.add({ x: bx + rnd(-4, 4), y: by - rnd(0, 10), vy: -rnd(20, 50), life: 900, size: 2, color: col, glow: true });
    }
    shadow(ctx, d.x * TS, d.y * TS - 2, 7);
    if (col && r !== 'common') {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(col, 0.25 + 0.1 * Math.sin(now / 250));
      ctx.beginPath(); ctx.ellipse(d.x * TS + 16, d.y * TS + 26, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    }
    if (d.kind === 'item') drawIcon(ctx, { b: d.b, r: d.r }, d.x * TS, d.y * TS - 4 + bob);
    else drawIcon(ctx, d.kind, d.x * TS, d.y * TS - 4 + bob);
  }
  // Target ring under the selected enemy
  const tsel = target && ents.get(target.id);
  if (tsel && tsel.type === 'monster') {
    const tx = tsel.rx * TS + 16, ty = tsel.ry * TS + 28, pulse = 1 + 0.08 * Math.sin(now / 150);
    ctx.strokeStyle = 'rgba(255,70,50,.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(tx, ty, 13 * pulse, 5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  }

  drawTelegraphs(now);
  // Y-sorted world objects
  const labels = [], bars = [], bubbles = [], sprites = [];
  for (let y = y0; y <= y1 + 2; y++) for (let x = x0; x <= x1; x++) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) continue;
    const t = tileAt(x, y);
    if (TALL.has(t)) sprites.push({ y: y + 0.5, draw: () => drawTallProp(ctx, t, x, y, x * TS, y * TS, now) });
  }
  for (const b of map.buildings || []) {
    if (b.x + b.w < x0 - 1 || b.x > x1 + 1 || b.y + b.h < y0 - 1 || b.y > y1 + 2) continue;
    sprites.push({ y: b.y + b.h - 0.5, draw: () => { ctx.drawImage(buildingImage(b), b.x * TS - 8, b.y * TS - 16); drawSmoke(ctx, b, b.x * TS - 8, b.y * TS - 16, now); } });
  }
  for (const n of npcs) {
    sprites.push({ y: n.ry + 0.6, draw: () => {
      const step = n.moving ? (Math.floor(n.walk * 2) % 2) + 1 : 0;
      drawNpc(ctx, n.rx * TS, n.ry * TS, n.look, now, n.dir || 'down', step, npcMarker(n));
      labels.push({ x: n.rx * TS + 16, y: n.ry * TS - 6, text: n.name, color: '#d7b8ff' });
      if (n.bubble && now - n.bubbleAt < 4500) bubbles.push({ x: n.rx * TS + 16, y: n.ry * TS - 18, text: n.bubble });
    } });
  }
  for (const e of ents.values()) sprites.push({ y: e.ry + 0.6, draw: () => drawEntity(e, now, labels, bars, bubbles) });
  for (const g of ghosts) sprites.push({ y: g.y / TS + 0.6, draw: () => {
    const t = (now - g.born) / 550;
    ctx.globalAlpha = 1 - t;
    ctx.save(); ctx.translate(g.x + 16, g.y + 30); ctx.scale(1 + t * 0.3, 1 - t * 0.6); ctx.translate(-g.x - 16, -g.y - 30);
    drawMonster(ctx, g.kind, g.x, g.y, g.dir, now, g.id, 1 - t);
    ctx.restore(); ctx.globalAlpha = 1;
  } });
  for (const b of butterflies) sprites.push({ y: b.y / TS + 0.3, draw: () => drawButterfly(ctx, b.x, b.y, now, b.color, b.seed) });
  sprites.sort((a, b) => a.y - b.y).forEach((s) => s.draw());
  // Ghost of the player on top so trees and roofs never hide you completely
  if (me && !me.dead) {
    ctx.globalAlpha = 0.3;
    drawHeroFlat(ctx, me.rx * TS, me.ry * TS, { look: me.look, cls: me.cls, g: me.g, dir: me.dir, step: me.moving ? (Math.floor(me.walk * 2) % 2) + 1 : 0 });
    ctx.globalAlpha = 1;
  }

  // Slash arcs
  ctx.globalCompositeOperation = 'lighter';
  for (const s of slashes) {
    const t = (now - s.born) / 180, ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[s.dir] ?? 0;
    ctx.strokeStyle = s.big ? `rgba(255,120,120,${1 - t})` : `rgba(255,255,255,${0.9 * (1 - t)})`;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath(); ctx.arc(s.x - Math.cos(ang) * 14, s.y - Math.sin(ang) * 14, 16, ang - 1.1 + t * 0.8, ang + 0.4 + t * 0.9); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  drawSpellFx(now);
  particles.draw(ctx, false);
  for (const b of birds) drawBird(ctx, b.x, b.y, now, b.seed, b.y + 46);

  // Lighting
  const lights = gatherLights(now, sky, cave, x0, y0, x1, y1);
  for (const L of lights) { L.x -= camPX; L.y -= camPY; }
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
  applyLighting(ctx, viewW * TS, viewH * TS, sky, lights, cave && !indoor);
  // Additive glow layer: embers, sparks, fireflies
  ctx.setTransform(zoom, 0, 0, zoom, -camPX * zoom, -camPY * zoom);
  ctx.globalCompositeOperation = 'lighter';
  particles.draw(ctx, true);
  for (const f of fireflies) {
    const a = 0.5 + 0.5 * Math.sin(now / 400 + f.seed);
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 6);
    g.addColorStop(0, `rgba(210,255,120,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(f.x - 6, f.y - 6, 12, 12);
  }
  ctx.globalCompositeOperation = 'source-over';
  spawnEmbers(dt, x0, y0, x1, y1, cave);

  // ---------- screen space ----------
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const toS = (wx, wy) => [(wx - camPX) * zoom, (wy - camPY) * zoom];
  if (fogs.length) {
    const W = canvas.width, H = canvas.height, R = Math.max(W, H);
    for (const f of fogs) {
      const g = ctx.createRadialGradient(f.x * W, f.y * H, 0, f.x * W, f.y * H, f.r * R);
      const c = map.theme === 'crypt' ? '140,200,150' : '170,190,160';
      g.addColorStop(0, `rgba(${c},${f.a})`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  if (snowFlakes.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const f of snowFlakes) ctx.fillRect(f.x, f.y, f.r * dpr, f.r * dpr);
  }
  if (raining && !cave && climate !== 'snow') {
    ctx.strokeStyle = 'rgba(190,210,245,0.6)'; ctx.lineWidth = Math.max(1.5, 1.5 * dpr);
    ctx.beginPath();
    for (const d of rainDrops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.len * 0.25 * dpr, d.y - d.len * dpr); }
    ctx.stroke();
  }
  if (lightning > 0 && !cave) { ctx.fillStyle = `rgba(230,240,255,${lightning * 0.55})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }

  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const b of bars) {
    const [bx, by] = toS(b.x, b.y), w = 28 * zoom, h = Math.max(3, 2 * zoom);
    ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(bx - w / 2 - 1, by - 1, w + 2, h + 2);
    ctx.fillStyle = b.ally ? '#7ab0ff' : b.f > 0.5 ? '#4ade4a' : b.f > 0.25 ? '#e0c030' : '#e04040'; ctx.fillRect(bx - w / 2, by, w * b.f, h);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx - w / 2, by, w * b.f, Math.max(1, h / 3));
  }
  drawGatherBar(now, toS);
  ctx.font = `${Math.round(13 * dpr)}px Pixelify, sans-serif`;
  for (const l of labels) {
    const [lx, ly] = toS(l.x, l.y);
    ctx.lineWidth = 3 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(l.text, lx, ly);
    ctx.fillStyle = l.color; ctx.fillText(l.text, lx, ly);
  }
  for (const b of bubbles) {
    const [bx, by] = toS(b.x, b.y);
    const t = b.text.length > 46 ? b.text.slice(0, 45) + '…' : b.text;
    const w = ctx.measureText(t).width + 16 * dpr, h = 20 * dpr;
    ctx.fillStyle = 'rgba(255,250,235,.95)'; ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2 * dpr;
    ctx.beginPath(); ctx.roundRect(bx - w / 2, by - h - 10 * dpr, w, h, 6 * dpr); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 5 * dpr, by - 10 * dpr - 1); ctx.lineTo(bx, by - 4 * dpr); ctx.lineTo(bx + 5 * dpr, by - 10 * dpr - 1); ctx.fill();
    ctx.fillStyle = '#2a1a0e'; ctx.fillText(t, bx, by - 15 * dpr);
  }
  for (const f of floaters) {
    const age = now - f.born, [fx, fy] = toS(f.x, f.y);
    const pop = age < 120 ? 0.5 + (age / 120) * 0.9 : 1.4 - Math.min(0.4, (age - 120) / 250);
    const size = Math.round((f.crit ? 22 : f.small ? 13 : 17) * dpr * pop);
    ctx.font = `700 ${size}px Pixelify, sans-serif`;
    ctx.globalAlpha = age > 750 ? 1 - (age - 750) / 350 : 1;
    const y = fy - (age / 1100) * 34 * dpr, text = f.crit ? `${f.text}!` : f.text;
    ctx.lineWidth = 4 * dpr; ctx.strokeStyle = '#000'; ctx.strokeText(text, fx, y);
    ctx.fillStyle = f.color || '#fff'; ctx.fillText(text, fx, y);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (hurtFlash > 0) {
    const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.3, canvas.width / 2, canvas.height / 2, canvas.height * 0.9);
    g.addColorStop(0, 'rgba(200,0,0,0)'); g.addColorStop(1, `rgba(200,0,0,${0.45 * hurtFlash})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (me && me.dead) {
    ctx.fillStyle = 'rgba(40,0,0,.45)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${Math.round(48 * dpr)}px Pixelify, sans-serif`; ctx.fillStyle = '#ffdddd';
    ctx.lineWidth = 6 * dpr; ctx.strokeStyle = '#000';
    ctx.strokeText('You have fallen…', canvas.width / 2, canvas.height / 2); ctx.fillText('You have fallen…', canvas.width / 2, canvas.height / 2);
  }

  if (now - lastHud > 120) { lastHud = now; updateHud(now, phase, sky); }
  if (char) updateCooldowns(now);
  if (now - lastAmb > 500) { lastAmb = now; updateAmbience(sky, cave); }
}

function npcMarker(n) {
  if (char?.turnins?.includes(n.id)) return '?';
  if (char?.offers?.includes(n.id)) return '!';
  return VILLAGERS.has(n.id) ? null : 'talk';
}

function drawEntity(e, now, labels, bars, bubbles) {
  let x = e.rx * TS, y = e.ry * TS;
  if (e.attackAt && now - e.attackAt < 170) {
    const k = Math.sin(Math.PI * (now - e.attackAt) / 170) * 5, [dx, dy] = DIRS[e.dir] || [0, 0];
    x += dx * k; y += dy * k;
  }
  let flash = 0;
  if (e.hitAt && now - e.hitAt < 160) {
    const t = (now - e.hitAt) / 160;
    x += (e.kx || 0) * (1 - t) * 4; y += (e.ky || 0) * (1 - t) * 4;
    flash = 0.9 * (1 - t);
  }
  if (e.type === 'player') {
    const step = e.moving ? (Math.floor(e.walk * 2) % 2) + 1 : 0;
    if (e.dead) {
      ctx.globalAlpha = 0.6;
      ctx.save(); ctx.translate(x + 16, y + 24); ctx.rotate(Math.PI / 2); ctx.translate(-x - 16, -y - 24);
      drawHero(ctx, x, y, { look: e.look, cls: e.cls, g: e.g, dir: 'right', step: 0 });
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      if (e.g?.lg) legendaryAura(x, y, now);
      statusUnder(e, x, y, now);
      shadow(ctx, x, y);
      if (e.castAt && now - e.castAt < 300) {
        const t = (now - e.castAt) / 300;
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(e.castColor, 0.35 * (1 - t));
        ctx.beginPath(); ctx.arc(x + 16, y + 14, 14 + t * 6, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      }
      drawHero(ctx, x, y, { look: e.look, cls: e.cls, g: e.g, dir: e.dir, step, flash });
      statusOver(e, x, y, now);
    }
    const tag = classes?.[e.cls];
    labels.push({ x: x + 16, y: y - 8, text: `${e.name}`, color: e.id === myId ? '#ffffff' : tag?.color || '#fff2c0' });
    if (e.hp < e.maxHp && !e.dead) bars.push({ x: x + 16, y: y + 34, f: e.hp / e.maxHp });
    if (e.bubble && now - e.bubbleAt < 4500) bubbles.push({ x: x + 16, y: y - 18, text: e.bubble });
  } else {
    const spawn = e.spawnAt ? Math.min(1, (now - e.spawnAt) / 400) : 1;
    const boss = BOSSES.has(e.kind);
    if (e.kind === 'bat') shadow(ctx, x, y, 6); else shadow(ctx, x, y, boss ? 17 : e.kind === 'crab' || e.kind === 'toad' ? 10 : 11);
    statusUnder(e, x, y, now);
    if (e.castUntil && now < e.castUntil) castingGlow(e, x, y, now, boss);
    ctx.globalAlpha = spawn;
    drawMonster(ctx, e.kind, x, y, e.dir, now, e.id, Math.max(flash, 1 - spawn));
    ctx.globalAlpha = 1;
    statusOver(e, x, y, now);
    const top = boss ? -24 : -4;
    const isTgt = target && target.id === e.id;
    if (e.hp < e.maxHp || isTgt) bars.push({ x: x + 16, y: y + top, f: e.hp / e.maxHp, ally: e.ally });
    if (boss) labels.push({ x: x + 16, y: y + top - 6, text: `${e.name} · Lv ${e.lv}`, color: '#ff9cf0' });
    else if (isTgt) labels.push({ x: x + 16, y: y + top - 4, text: `${e.name} · ${e.lv}`, color: lvColor(e.lv) });
  }
}

function lvColor(lv) {
  const d = (lv || 1) - (vit?.level || 1);
  return d >= 5 ? '#ff4040' : d >= 3 ? '#ff9a40' : d >= -2 ? '#ffe680' : d >= -6 ? '#7dff7d' : '#a0a0a0';
}
function legendaryAura(x, y, now) {
  ctx.globalCompositeOperation = 'lighter';
  const a = 0.25 + 0.12 * Math.sin(now / 220);
  const g = ctx.createRadialGradient(x + 16, y + 26, 2, x + 16, y + 26, 18);
  g.addColorStop(0, `rgba(255,170,60,${a})`); g.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 4, y + 10, 40, 30);
  ctx.globalCompositeOperation = 'source-over';
  if (Math.random() < 0.2) particles.add({ x: x + 16 + rnd(-10, 10), y: y + 26, vy: -rnd(20, 50), life: rnd(500, 900), size: rnd(1, 2), color: ['#ffb040', '#ffe080'][Math.floor(Math.random() * 2)], glow: true });
}
const BUFF_AURA = { warcry: '#ffb040', unbreakable: '#ffe680', divineshield: '#fff6c0', wrath: '#ffc020', evasion: '#d0d0ff', arcanesurge: '#d08aff' };
function statusUnder(e, x, y, now) {
  for (const s of e.st || []) {
    const c = BUFF_AURA[s];
    if (!c) continue;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA(c, 0.6 + 0.2 * Math.sin(now / 150)); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x + 16, y + 28, 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(c, 0.12); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if (Math.random() < 0.1) particles.add({ x: x + 16 + rnd(-12, 12), y: y + 28, vy: -rnd(20, 40), life: 600, size: 1, color: c, glow: true });
    if (s === 'divineshield' || s === 'unbreakable') {
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hexA(c, 0.5); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 16, y + 15, 17, 0, Math.PI * 2); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
    }
  }
}
function statusOver(e, x, y, now) {
  const st = e.st || [];
  if (!st.length) return;
  const cx = x + 16, cy = y + 16;
  for (const s of st) {
    if (s === 'stun') {
      for (let i = 0; i < 3; i++) {
        const a = now / 200 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe680'; ctx.fillRect(Math.round(cx + Math.cos(a) * 9) - 1, Math.round(y - 2 + Math.sin(a) * 3) - 1, 3, 3);
      }
    } else if (s === 'slow') {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,200,255,0.18)'; ctx.fillRect(x + 6, y + 4, 20, 26); ctx.globalCompositeOperation = 'source-over';
      if (Math.random() < 0.08) particles.add({ x: cx + rnd(-10, 10), y: cy + rnd(-8, 10), vy: 15, life: 600, size: 1, color: '#c8f0ff', glow: true });
    } else if (s === 'burn') {
      if (Math.random() < 0.35) particles.add({ x: cx + rnd(-8, 8), y: cy + rnd(-2, 12), vy: -rnd(20, 50), life: rnd(300, 600), size: rnd(1, 3), color: ['#ff7020', '#ffb040', '#ffe080'][Math.floor(Math.random() * 3)], glow: true });
    } else if (s === 'poison' || s === 'curse') {
      if (Math.random() < 0.15) particles.add({ x: cx + rnd(-8, 8), y: cy + rnd(-4, 10), vy: -rnd(10, 25), life: 700, size: 2, color: s === 'curse' ? '#6aff4a' : '#8aff40', glow: true });
    } else if (s === 'bleed') {
      if (Math.random() < 0.12) particles.add({ x: cx + rnd(-6, 6), y: cy + rnd(-4, 6), vy: rnd(10, 30), g: 200, life: 500, size: 1, color: '#c01010', floor: y + 29 });
    } else if (s === 'holy') {
      if (Math.random() < 0.15) particles.add({ x: cx + rnd(-10, 10), y: y + 28, vy: -rnd(20, 40), life: 600, size: 1, color: '#ffe680', glow: true });
    } else if (s === 'renew' || s === 'hymn') {
      if (Math.random() < 0.12) particles.add({ x: cx + rnd(-10, 10), y: cy + rnd(0, 12), vy: -rnd(15, 35), life: 800, size: 2, color: '#7dff9b', glow: true });
    } else if (s === 'vuln') {
      const b = Math.sin(now / 150) * 1.5;
      ctx.strokeStyle = '#ff2040'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, y - 8 + b, 4, 0, Math.PI * 2); ctx.moveTo(cx - 6, y - 8 + b); ctx.lineTo(cx + 6, y - 8 + b); ctx.moveTo(cx, y - 14 + b); ctx.lineTo(cx, y - 2 + b); ctx.stroke();
    }
  }
}

function gatherLights(now, sky, cave, x0, y0, x1, y1) {
  const lights = [];
  if (!cave && sky.dark <= 0.05) return lights;
  const flick = (s) => 0.92 + 0.08 * Math.sin(now / 90 + s) + 0.04 * Math.sin(now / 37 + s * 3);
  for (let y = y0 - 3; y <= y1 + 3; y++) for (let x = x0 - 3; x <= x1 + 3; x++) {
    const t = tileAt(x, y);
    if (t === T.FIRE) lights.push({ x: x * TS + 16, y: y * TS + 16, r: 130 * flick(x), i: 1, color: 'rgba(255,140,50,A)' });
    else if (t === T.TORCH) lights.push({ x: x * TS + 16, y: y * TS + 14, r: 115 * flick(x + y), i: 1, color: map.theme === 'crypt' ? 'rgba(80,255,130,A)' : 'rgba(255,150,60,A)' });
    else if (t === T.CHEST) lights.push({ x: x * TS + 16, y: y * TS + 16, r: 30, i: 0.5, color: 'rgba(255,215,80,A)' });
    else if (t === T.LANTERN) lights.push({ x: x * TS + 16, y: y * TS - 14, r: 95, i: 0.95, color: 'rgba(255,210,120,A)' });
  }
  for (const b of map.buildings || []) {
    if (b.x + b.w < x0 - 2 || b.x > x1 + 2 || b.y + b.h < y0 - 2 || b.y > y1 + 2) continue;
    for (const w of buildingWindows(b)) lights.push({ x: b.x * TS + w.x, y: b.y * TS + w.y, r: 50, i: 0.85, color: 'rgba(255,200,110,A)' });
  }
  for (const e of ents.values()) {
    const cx = e.rx * TS + 16, cy = e.ry * TS + 16;
    if (e.type === 'player') {
      lights.push({ x: cx, y: cy, r: e.id === myId ? (cave ? 150 : 80) : (cave ? 110 : 55), i: 0.9, color: cave ? 'rgba(255,170,90,A)' : null });
      if (e.g?.lg) lights.push({ x: cx, y: cy, r: 60, i: 0.75, color: 'rgba(255,170,60,A)' });
      else if (e.g?.wr === 'epic') lights.push({ x: cx + 8, y: cy - 4, r: 40, i: 0.6, color: 'rgba(200,120,255,A)' });
      if (e.g?.w?.startsWith('staff')) lights.push({ x: cx + 9, y: cy - 14, r: 34, i: 0.6, color: null });
    } else if (BOSSES.has(e.kind)) lights.push({ x: cx, y: cy, r: 90, i: 0.6, color: BOSS_LIGHT[e.kind] });
    else if (GLOW_MONSTER[e.kind]) lights.push({ x: cx, y: cy, r: 46, i: 0.7, color: GLOW_MONSTER[e.kind] });
  }
  for (const d of drops) {
    if (d.kind === 'item' && d.r !== 'common') { const n = parseInt(RARITY_COLOR[d.r].slice(1), 16); lights.push({ x: d.x * TS + 16, y: d.y * TS + 16, r: d.r === 'legendary' ? 70 : 34, i: 0.7, color: `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},A)` }); }
    else if (d.kind === 'gold') lights.push({ x: d.x * TS + 16, y: d.y * TS + 16, r: 26, i: 0.6, color: 'rgba(255,215,80,A)' });
  }
  for (const f of spellFx) if (f.shape !== 'beam') lights.push({ x: f.x, y: f.y, r: 60, i: 0.8, color: (() => { const n = parseInt((f.color || '#ffffff').slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},A)`; })() });
  for (const f of fireflies) lights.push({ x: f.x, y: f.y, r: 16, i: 0.35, color: null });
  return lights;
}

function spawnEmbers(dt, x0, y0, x1, y1, cave) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = tileAt(x, y);
    if ((t === T.FIRE && Math.random() < dt * 0.012) || (t === T.TORCH && Math.random() < dt * 0.004)) {
      particles.add({ x: x * TS + 16 + rnd(-5, 5), y: y * TS + (t === T.FIRE ? 10 : 6), vx: rnd(-8, 8), vy: -rnd(25, 55), g: -8, drag: 0.5, life: rnd(700, 1500), size: rnd(1, 2), color: ['#ffb040', '#ff7020', '#ffe080'][Math.floor(Math.random() * 3)], glow: true });
    }
  }
  if (cave && me && Math.random() < dt * 0.01) {
    particles.add({ x: me.rx * TS + rnd(-80, 110), y: me.ry * TS + rnd(-80, 110), vx: rnd(-4, 4), vy: rnd(-4, 4), life: rnd(2000, 4000), size: 1, color: 'rgba(255,220,170,0.6)', glow: true });
  }
}

// ---------- HUD refresh ----------
let MM_COLORS = null, worldCache = null;
function tileCanvas(m) {
  if (!MM_COLORS) MM_COLORS = minimapColors();
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const g = c.getContext('2d');
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { g.fillStyle = MM_COLORS[m.tiles[y * m.w + x]] || '#000'; g.fillRect(x, y, 1, 1); }
  return c;
}
function buildMinimap() {
  const colors = MM_COLORS = minimapColors();
  mmBase = document.createElement('canvas'); mmBase.width = map.w; mmBase.height = map.h;
  const m = mmBase.getContext('2d');
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { m.fillStyle = colors[map.tiles[y * map.w + x]] || '#000'; m.fillRect(x, y, 1, 1); }
  if (map.id === 'overworld') { worldCache = { ...map, base: mmBase }; wmCentroids = null; }
}
function minimapColors() {
  return {
    [T.GRASS]: '#3b7a2a', [T.FLOWERS]: '#4a8a32', [T.BUSH]: '#2f6a24', [T.DIRT]: '#9a7a52', [T.SAND]: '#cfb57c', [T.WATER]: '#2a64a0', [T.BRIDGE]: '#8a6238',
    [T.TREE]: '#1d4a1a', [T.DEAD_TREE]: '#4a3a2a', [T.ROCK]: '#6a6660', [T.CAVE_FLOOR]: '#5a5048', [T.CAVE_WALL]: '#151210', [T.TORCH]: '#ff9040',
    [T.STAIRS_DOWN]: '#c070ff', [T.STAIRS_UP]: '#c070ff', [T.WELL]: '#6a8aaa', [T.FIRE]: '#ff7020', [T.ROOF]: '#8a4c26', [T.WALL]: '#8a8278', [T.DOOR]: '#5a361a',
    [T.LANTERN]: '#ffd27a', [T.BARREL]: '#7a4e2a', [T.CRATE]: '#a07440',
    [T.SNOW]: '#dfe8f0', [T.SNOW_TREE]: '#2a5a48', [T.ICE]: '#9cc8e4', [T.SWAMP]: '#4a5630', [T.MURK]: '#2e4228', [T.REEDS]: '#5e7030',
    [T.SWAMP_TREE]: '#2a3a1e', [T.RUIN_FLOOR]: '#77736a', [T.RUIN_WALL]: '#4a463e', [T.PALM]: '#3a8a3a', [T.CHEST]: '#ffd700', [T.SIGN]: '#c4955e',
    [T.STUMP]: '#3b6a2a', [T.RUBBLE]: '#7a766e', [T.GRAVE]: '#8a847b', [T.INWALL]: '#2a1e14', [T.FLOOR]: '#8a5e36', [T.RUG]: '#a02a2a',
    [T.BED]: '#3a6aa0', [T.TABLE]: '#a87444', [T.SHELF]: '#6a4426', [T.ANVIL]: '#5a5e66', [T.COUNTER]: '#7a4e2a', [T.STASH]: '#c070ff', [T.FENCE]: '#c09a68', [T.PLANT]: '#62b048',
  };
}

function updateHud(now, phase, sky) {
  if (!myId || !map) return;
  $('clock').textContent = `${sky.night ? '☾' : '☀'} ${clockText(phase)}`;
  if (me) {
    let r = (map.regions || []).find((q) => me.x >= q.x0 && me.x <= q.x1 && me.y >= q.y0 && me.y <= q.y1);
    if (!r && map.biomeGrid) r = map.biomeRegions?.[map.biomeGrid[me.y * map.w + me.x]];
    const name = r ? r.name : map.name;
    if (name !== region) {
      if (region !== null && r) titleCard(r.name, regionSub(r));
      region = name; regionInfo = r;
    }
    climate = r?.climate || null;
  }
  const lvTag = regionInfo?.lv ? ` · Lv ${regionInfo.lv[0]}${regionInfo.lv[1] !== regionInfo.lv[0] ? '–' + regionInfo.lv[1] : ''}` : regionInfo?.safe ? ' · Safe' : '';
  $('mm-name').textContent = (region || map.name) + lvTag;
  $('online').textContent = `${online} online`;
  const mm = $('minimap'), m = mm.getContext('2d'), S = 4;
  m.imageSmoothingEnabled = false;
  m.fillStyle = '#000'; m.fillRect(0, 0, mm.width, mm.height);
  const cx = me ? me.rx + 0.5 : camX + viewW / 2, cy = me ? me.ry + 0.5 : camY + viewH / 2;
  m.save(); m.translate(Math.round(mm.width / 2 - cx * S), Math.round(mm.height / 2 - cy * S));
  m.drawImage(mmBase, 0, 0, map.w * S, map.h * S);
  m.strokeStyle = 'rgba(255,255,255,.5)'; m.lineWidth = 1; m.strokeRect(camX * S, camY * S, viewW * S, viewH * S);
  for (const n of npcs) {
    const mk = npcMarker(n);
    m.fillStyle = mk === '?' ? '#7dff9b' : mk === '!' ? '#ffd23a' : '#d7b8ff';
    m.fillRect(n.rx * S - (mk === '!' || mk === '?' ? 1 : 0), n.ry * S - (mk === '!' || mk === '?' ? 1 : 0), S + (mk === '!' || mk === '?' ? 2 : 0), S + (mk === '!' || mk === '?' ? 2 : 0));
  }
  for (const e of ents.values()) {
    if (e.id === myId) continue;
    m.fillStyle = e.type === 'monster' ? (BOSSES.has(e.kind) ? '#ff40c0' : '#ff4040') : '#7fd0ff';
    m.fillRect(e.rx * S, e.ry * S, S, S);
  }
  m.restore();
  m.fillStyle = '#fff'; m.strokeStyle = '#000'; m.lineWidth = 2;
  m.beginPath(); m.arc(mm.width / 2, mm.height / 2, 3.5, 0, Math.PI * 2); m.fill(); m.stroke();
  const dark = map.id !== 'overworld' ? 0.35 : sky.dark * 0.5;
  if (dark > 0) { m.fillStyle = `rgba(8,12,38,${dark})`; m.fillRect(0, 0, mm.width, mm.height); }

  const tgt = target && now < target.until ? ents.get(target.id) : null;
  if (target && !tgt) target = null;
  $('target-frame').classList.toggle('hidden', !tgt || tgt.type !== 'monster');
  if (tgt && tgt.type === 'monster') {
    $('tf-name').textContent = tgt.name; $('tf-name').style.color = tgt.ally ? '#9aff7a' : BOSSES.has(tgt.kind) ? '#ff9cf0' : '#ff9a8a';
    $('tf-level').textContent = `Level ${tgt.lv ?? '?'}`; $('tf-level').style.color = lvColor(tgt.lv);
    $('tf-bar').style.width = `${Math.max(0, tgt.hp / tgt.maxHp) * 100}%`;
    $('tf-text').textContent = `${Math.max(0, tgt.hp)} / ${tgt.maxHp}`;
    $('tf-status').textContent = (tgt.st || []).map((x) => ({ vuln: 'Marked', slow: 'Slowed', stun: 'Stunned', curse: 'Cursed', holy: 'Consecrated' }[x] || x[0].toUpperCase() + x.slice(1))).join(' · ');
  }
  // my buffs
  const mine = (me?.st || []).filter((x) => spellDefs[x]);
  const bb = $('buffs');
  if (bb.dataset.k !== mine.join()) {
    bb.dataset.k = mine.join(); bb.innerHTML = '';
    for (const id of mine) { const d = document.createElement('div'); d.className = 'buff'; d.appendChild(spellCanvas(id, spellDefs[id].color)); d.title = spellDefs[id].name; bb.appendChild(d); }
  }
}

function updateAmbience(sky, cave) {
  let fire = 0;
  if (me) for (let y = me.y - 6; y <= me.y + 6; y++) for (let x = me.x - 6; x <= me.x + 6; x++) {
    const t = tileAt(x, y);
    if (t === T.FIRE || t === T.TORCH) fire = Math.max(fire, 1 - (Math.abs(x - me.x) + Math.abs(y - me.y)) / 7);
  }
  audio.setAmbience({ rain: raining, fire, cave, night: sky.night, outdoors: map?.id === 'overworld' });
}

requestAnimationFrame(render);

// ---------- Gathering skills ----------
function onTile(m) {
  if (!map || m.map !== map.id) return;
  map.tiles[m.y * map.w + m.x] = m.v;
  if (mmBase && MM_COLORS) { const c = mmBase.getContext('2d'); c.fillStyle = MM_COLORS[m.v] || '#000'; c.fillRect(m.x, m.y, 1, 1); }
}
const SKILL_ICON = { woodcutting: 'log', mining: 'iron', fishing: 'trout', cooking: 'ctrout' };
const SKILL_COLOR = { woodcutting: '#c89a60', mining: '#c8d0e0', fishing: '#6ac0ff', cooking: '#ffa040' };
function onGatherFx(f, now, cx, cy) {
  const v = volAt(f.x, f.y);
  if (f.kind === 'gatherhit') {
    const e = ents.get(f.id);
    if (e) { e.attackAt = now; e.dir = dirTo(e, f) || e.dir; }
    if (f.skill === 'woodcutting') {
      particles.burst(cx, cy + 8, 10, { colors: ['#c89a60', '#8a5e36', '#e0c090'], speed: 90, up: 70, g: 300, floor: cy + 16, size: 2, life: 700 });
      if (Math.random() < 0.5) particles.burst(cx, cy - 20, 4, { colors: ['#3d9234', '#62b048'], speed: 30, g: 60, drag: 2, size: 2, life: 1200 });
      audio.play('chop', v);
    } else if (f.skill === 'mining') {
      particles.burst(cx, cy + 4, 8, { colors: ['#fff', '#ffe9a0'], shape: 'spark', speed: 200, g: 0, drag: 6, size: 1, life: 220, glow: true });
      particles.burst(cx, cy + 6, 8, { colors: ['#8a847b', '#6a655e', '#b0a89c'], speed: 90, up: 60, g: 300, floor: cy + 16, size: 2, life: 700 });
      audio.play('pick', v);
    } else if (f.skill === 'fishing') {
      particles.add({ x: cx, y: cy + 6, size: 12, life: 700, color: 'rgba(200,230,255,0.8)', shape: 'ring' });
      particles.burst(cx, cy + 6, 8, { colors: ['#d8f0ff', '#8ac8f0'], speed: 50, up: 70, g: 260, floor: cy + 10, size: 2, life: 600 });
      audio.play('splash', v);
    } else {
      particles.burst(cx, cy, 10, { colors: ['#ffb040', '#ff7020', '#ffe080'], speed: 40, up: 60, g: -40, size: 2, life: 700, glow: true });
      particles.burst(cx, cy - 4, 4, { colors: ['rgba(200,200,200,0.6)'], shape: 'smoke', g: -30, speed: 20, size: 5, life: 1000 });
      audio.play('sizzle', v);
    }
  } else if (f.kind === 'treefall') {
    particles.burst(cx, cy - 20, 40, { colors: ['#3d9234', '#62b048', '#2a7428', '#c89a60'], speed: 120, up: 60, g: 120, drag: 1.5, size: 3, life: 1400 });
    particles.burst(cx, cy + 12, 14, { colors: ['rgba(160,140,110,0.6)'], shape: 'smoke', g: -20, speed: 50, size: 6, life: 900 });
    audio.play('fall', v);
    if (dist(f.x, f.y) < 6) shake = Math.max(shake, 3);
  } else if (f.kind === 'rockbreak') {
    particles.burst(cx, cy + 6, 30, { colors: ['#8a847b', '#6a655e', '#b0a89c', '#56514b'], speed: 150, up: 90, g: 380, floor: cy + 16, size: 3, life: 900 });
    particles.burst(cx, cy + 10, 12, { colors: ['rgba(150,140,130,0.6)'], shape: 'smoke', g: -20, speed: 50, size: 6, life: 900 });
    audio.play('boom', v * 0.5);
    if (dist(f.x, f.y) < 6) shake = Math.max(shake, 3);
  } else if (f.kind === 'skillup') {
    const c = SKILL_COLOR[f.skill] || '#7dff9b';
    particles.add({ x: cx, y: cy + 12, size: 26, life: 900, color: c, shape: 'ring', glow: true });
    for (let i = 0; i < 24; i++) particles.add({ x: cx + rnd(-12, 12), y: cy + rnd(0, 16), vy: -rnd(40, 100), g: -10, life: rnd(600, 1200), size: rnd(1, 3), color: [c, '#fff'][i % 2], glow: true });
    floaters.push({ x: cx, y: cy - 24, text: `${(f.skill || '')[0].toUpperCase() + (f.skill || '').slice(1)} ${f.lv}!`, color: c, born: now });
    if (f.id === myId) audio.play('levelup');
  }
}
function drawGatherBar(now, toS) {
  if (!gathering || !me || me.dead) return;
  const t = Math.min(1, (now - gathering.start) / gathering.ms);
  const [bx, by] = toS(me.rx * TS + 16, me.ry * TS - 22);
  const w = 46 * zoom, h = Math.max(5, 3 * zoom), c = SKILL_COLOR[gathering.skill] || '#7dff9b';
  ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fillRect(bx - w / 2 - 2, by - 2, w + 4, h + 4);
  ctx.fillStyle = c; ctx.fillRect(bx - w / 2, by, w * t, h);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx - w / 2, by, w * t, Math.max(1, h / 3));
  ctx.font = `${Math.round(11 * dpr)}px Pixelify, sans-serif`; ctx.textAlign = 'center';
  const label = { woodcutting: 'Chopping', mining: 'Mining', fishing: 'Fishing', cooking: 'Cooking' }[gathering.skill] || '';
  const text = gathering.skill === 'cooking' ? 'Cooking…' : `${label} ${gathering.label}…`;
  ctx.lineWidth = 3 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(text, bx, by - 4 * dpr);
  ctx.fillStyle = c; ctx.fillText(text, bx, by - 4 * dpr);
}
function renderSkills() {
  const box = $('skills'); if (!box || !char?.skills) return;
  box.innerHTML = '';
  const DESC = { woodcutting: 'Chop trees for logs. Rarer woods grow in harsher lands.', mining: 'Mine ore from rocks. Gems hide in deep veins.', fishing: 'Fish in rivers, lakes and the sea.', cooking: 'Cook raw fish at a campfire for strong healing food.' };
  for (const k of ['woodcutting', 'mining', 'fishing', 'cooking']) {
    const s = char.skills[k] || { lv: 1, cur: 0, next: 1 };
    const el = document.createElement('div'); el.className = 'skill';
    el.appendChild(iconCanvas(SKILL_ICON[k]));
    const pct = s.next ? Math.min(100, (s.cur / s.next) * 100) : 100;
    const body = document.createElement('div'); body.className = 'sk-body';
    body.innerHTML = `<div class="sk-name"><span>${k[0].toUpperCase() + k.slice(1)}</span><b>Lv ${s.lv}</b></div><div class="sk-desc">${DESC[k]}</div>
      <div class="sk-bar"><i style="width:${pct}%"></i></div><div class="sk-xp">${s.next ? `${s.cur} / ${s.next} xp` : 'Mastered'}</div>`;
    el.appendChild(body); box.appendChild(el);
  }
}

// ---------- Monster spell telegraphs ----------
function onTelegraph(f, now) {
  telegraphs.push({ tiles: f.tiles, color: f.color || '#ff4040', born: now, ms: f.ms, boss: f.boss, shape: f.shape });
  const e = ents.get(f.id);
  if (e) {
    e.castUntil = now + f.ms; e.castColor = f.color || '#ff4040';
    floaters.push({ x: e.rx * TS + 16, y: e.ry * TS - (f.boss ? 40 : 16), text: f.name, color: f.boss ? '#ff9cf0' : '#ffb0a0', born: now, crit: f.boss, small: !f.boss });
  }
  const mine = me && f.tiles.some(([x, y]) => x === me.x && y === me.y);
  if (f.boss || mine) audio.play('warn', e ? Math.max(0.3, volAt(e.x, e.y)) : 0.5);
}
function drawTelegraphs(now) {
  telegraphs = telegraphs.filter((g) => now - g.born < g.ms + 60);
  for (const g of telegraphs) {
    const t = Math.min(1, (now - g.born) / g.ms), pulse = 0.5 + 0.5 * Math.sin(now / 70);
    for (const [x, y] of g.tiles) {
      const px0 = x * TS, py0 = y * TS;
      ctx.fillStyle = `rgba(190,20,20,${0.16 + 0.08 * pulse})`; ctx.fillRect(px0 + 1, py0 + 1, TS - 2, TS - 2);
      const s = (TS - 4) * t;
      ctx.fillStyle = hexA(g.color, 0.3 + 0.25 * t); ctx.fillRect(px0 + 16 - s / 2, py0 + 16 - s / 2, s, s);
      ctx.strokeStyle = 'rgba(40,0,0,.55)'; ctx.lineWidth = 3; ctx.strokeRect(px0 + 2, py0 + 2, TS - 4, TS - 4);
      ctx.strokeStyle = pulse > 0.5 ? hexA(g.color, 0.95) : 'rgba(255,60,50,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(px0 + 2, py0 + 2, TS - 4, TS - 4);
    }
    if (t > 0.75 && Math.random() < 0.3) { const [x, y] = g.tiles[Math.floor(Math.random() * g.tiles.length)] || [0, 0]; particles.add({ x: x * TS + rnd(4, 28), y: y * TS + rnd(4, 28), vy: -rnd(20, 50), life: 500, size: 2, color: g.color, glow: true }); }
  }
}
function onBlast(f, now) {
  const c = f.color || '#ff4040';
  let hitMe = false;
  for (const [x, y] of f.tiles) {
    const cx = x * TS + 16, cy = y * TS + 16;
    particles.burst(cx, cy, 6, { colors: [c, '#fff'], speed: 110, up: 70, g: 240, size: 2, life: 600, glow: true });
    if (Math.random() < 0.5) particles.add({ x: cx, y: cy + 8, size: 14, life: 350, color: c, shape: 'ring', glow: true });
    if (me && x === me.x && y === me.y) hitMe = true;
  }
  const many = f.tiles.length > 6;
  if (many) particles.burst(f.x * TS + 16, f.y * TS + 16, 12, { colors: ['rgba(120,110,100,0.6)'], shape: 'smoke', g: -20, speed: 60, size: 6, life: 900 });
  audio.play('boom', Math.max(0.25, volAt(f.x, f.y)) * (many ? 1 : 0.6));
  if (hitMe) { shake = Math.max(shake, 9); hurtFlash = 1; }
  else if (me && dist(f.x, f.y) < 10) shake = Math.max(shake, many ? 4 : 2);
}
function castingGlow(e, x, y, now, boss) {
  const c = e.castColor || '#ff4040', a = 0.35 + 0.2 * Math.sin(now / 60), r = boss ? 26 : 16;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x + 16, y + 20, 2, x + 16, y + 20, r);
  g.addColorStop(0, hexA(c, a)); g.addColorStop(1, hexA(c, 0));
  ctx.fillStyle = g; ctx.fillRect(x + 16 - r, y + 20 - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
  if (Math.random() < 0.4) particles.add({ x: x + 16 + rnd(-r / 2, r / 2), y: y + 26, vy: -rnd(30, 70), life: 500, size: 2, color: c, glow: true });
}

// ---------- Player trade ----------
function showTradeInvite(m) {
  ptInvite = m;
  $('pti-text').innerHTML = `<b>${esc(m.name)}</b> wants to trade with you.`;
  $('pt-invite').classList.remove('hidden');
  audio.play('talk');
  clearTimeout(showTradeInvite.timer);
  showTradeInvite.timer = setTimeout(() => $('pt-invite').classList.add('hidden'), 30000);
}
// ---------- Storage chest ----------
function openStash(items) {
  stashOpen = true;
  const grid = $('stash-grid'); grid.innerHTML = '';
  items.forEach((it, i) => {
    const el = itemSlot(it, 'islot');
    if (it) {
      el.onmouseenter = (e) => showTip(e, itemTip(it, { compare: !!it.b }) + '<div class="tt">Click to take</div>');
      el.onmouseleave = hideTip;
      el.onclick = () => { hideTip(); send({ t: 'stash', action: 'take', slot: i }); audio.play('item'); };
    }
    grid.appendChild(el);
  });
  if ($('stash').classList.contains('hidden')) { $('stash').classList.remove('hidden'); openWin('inventory'); audio.play('ui'); }
}
new MutationObserver(() => {
  const open = !$('stash').classList.contains('hidden');
  if (!open) stashOpen = false;
  $('hud').classList.toggle('stashing', open);
}).observe($('stash'), { attributes: true });

// ---------- World map (M) ----------
let wmCentroids = null, wmLast = 0;
function toggleWorldMap() {
  const w = $('worldmap');
  w.classList.toggle('hidden');
  audio.play('ui');
  if (!w.classList.contains('hidden')) drawWorldMap(performance.now());
}
$('wm-x').onclick = () => $('worldmap').classList.add('hidden');
$('worldmap').onmousedown = (e) => { if (e.target.id === 'worldmap') $('worldmap').classList.add('hidden'); };
function regionCentroids(map) {
  if (wmCentroids) return wmCentroids.list;
  const acc = {};
  if (map.biomeGrid) for (let y = 0; y < map.h; y += 2) for (let x = 0; x < map.w; x += 2) {
    const k = map.biomeGrid[y * map.w + x]; const a = acc[k] || (acc[k] = { x: 0, y: 0, n: 0 }); a.x += x; a.y += y; a.n++;
  }
  const SPOT = { m: [90, 80], w: [30, 7], s: [124, 36], x: [38, 121], c: [146, 68], r: [24, 82] };
  const list = Object.entries(acc).map(([k, a]) => ({ ...map.biomeRegions[k], x: SPOT[k]?.[0] ?? a.x / a.n, y: SPOT[k]?.[1] ?? a.y / a.n }));
  wmCentroids = { list };
  return list;
}
const curMap = () => map;
function drawWorldMap(now) {
  const here = curMap();
  if (!here) return;
  wmLast = now;
  if (!worldCache) { if (!drawWorldMap.asked) { drawWorldMap.asked = true; send({ t: 'worldmap' }); } return; }
  const map = here.id === 'overworld' || here.worldPos ? worldCache : here;
  const base = map === worldCache ? worldCache.base : mmBase;
  const cv = $('wm-canvas');
  const S = Math.max(2, Math.min(Math.floor((innerWidth * 0.86) / map.w), Math.floor((innerHeight * 0.74) / map.h), 6));
  const W = map.w * S, H = map.h * S, d = dpr;
  if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0); c.imageSmoothingEnabled = false;
  c.drawImage(base, 0, 0, W, H);
  c.fillStyle = 'rgba(20,14,6,0.18)'; c.fillRect(0, 0, W, H);
  $('wm-title').textContent = map.id === 'overworld' ? (here.id === 'overworld' ? 'Map of the Wildmark' : `Map of the Wildmark  ·  you are in ${here.name}`) : map.name;
  c.textAlign = 'center'; c.lineJoin = 'round';
  const text = (t, x, y, size, color, bold) => {
    c.font = `${bold ? 'bold ' : ''}${size}px Pixelify, sans-serif`;
    const hw = c.measureText(t).width / 2 + 3; x = Math.max(hw, Math.min(W - hw, x)); y = Math.max(size, Math.min(H - 3, y));
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.9)'; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y);
  };
  if (map.id === 'overworld') {
    for (const r of regionCentroids(map)) {
      text(r.name, r.x * S, r.y * S, 18, 'rgba(255,240,200,0.95)', true);
      if (r.lv) text(`Level ${r.lv[0]}–${r.lv[1]}`, r.x * S, r.y * S + 16, 13, lvColor(Math.round((r.lv[0] + r.lv[1]) / 2)));
    }
    for (const g of map.regions || []) if (g.safe) { c.strokeStyle = 'rgba(255,210,74,0.55)'; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.strokeRect(g.x0 * S, g.y0 * S, (g.x1 - g.x0 + 1) * S, (g.y1 - g.y0 + 1) * S); c.setLineDash([]); }
  }
  for (const L of map.landmarks || []) {
    const x = L.x * S + S / 2, y = L.y * S + S / 2;
    const col = { town: '#ffd24a', boss: '#ff3a5a', dungeon: '#c070ff', house: '#7dff9b' }[L.kind];
    c.fillStyle = '#000'; c.strokeStyle = '#000';
    if (L.kind === 'boss') {
      c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.fillRect(x - 3, y - 3, 2, 2); c.fillRect(x + 1, y - 3, 2, 2); c.fillRect(x - 2, y + 1, 4, 1);
    } else if (L.kind === 'dungeon') {
      c.fillRect(x - 7, y - 7, 14, 14); c.fillStyle = col; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = '#2a1040'; c.fillRect(x - 3, y - 2, 6, 7);
    } else {
      c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 8, y - 1); c.lineTo(x + 6, y - 1); c.lineTo(x + 6, y + 6); c.lineTo(x - 6, y + 6); c.lineTo(x - 6, y - 1); c.lineTo(x - 8, y - 1); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 6, y - 1); c.lineTo(x + 5, y - 1); c.lineTo(x + 5, y + 5); c.lineTo(x - 5, y + 5); c.lineTo(x - 5, y - 1); c.lineTo(x - 6, y - 1); c.closePath(); c.fill();
      c.fillStyle = '#3a2414'; c.fillRect(x - 1, y + 1, 3, 4);
    }
    const label = L.lv ? `${L.name} · Lv ${L.lv}` : L.name;
    text(label, x, y - 12, 13, L.kind === 'boss' ? '#ff9cb0' : L.kind === 'dungeon' ? '#e0b8ff' : '#fff2c0');
  }
  const onWorld = map.id === here.id;
  if (onWorld) for (const e of ents.values()) if (e.type === 'player' && e.id !== myId) { c.fillStyle = '#000'; c.beginPath(); c.arc(e.rx * S + S / 2, e.ry * S + S / 2, 4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(e.rx * S + S / 2, e.ry * S + S / 2, 3, 0, Math.PI * 2); c.fill(); }
  const pos = onWorld ? (me ? { x: me.rx, y: me.ry } : null) : here.worldPos;
  if (pos) {
    const x = pos.x * S + S / 2, y = pos.y * S + S / 2, pulse = 6 + 3 * Math.sin(now / 200);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, pulse + 4, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#000'; c.beginPath(); c.arc(x, y, 5.5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
    text('You', x, y + 20, 13, '#ffffff', true);
  }
}

$('pti-yes').onclick = () => { send({ t: 'ptrade', action: 'accept' }); $('pt-invite').classList.add('hidden'); audio.play('ui'); };
$('pti-no').onclick = () => { send({ t: 'ptrade', action: 'decline' }); $('pt-invite').classList.add('hidden'); audio.play('ui'); };
function onPTrade(m) {
  if (m.closed) {
    ptrade = null; $('ptrade').classList.add('hidden');
    if (m.done) audio.play('coin');
    if (char) renderInventory();
    return;
  }
  const first = !ptrade;
  ptrade = m;
  $('pt-invite').classList.add('hidden');
  $('ptrade').classList.remove('hidden');
  if (first) { openWin('inventory'); audio.play('ui'); }
  renderPTrade();
  if (char) renderInventory();
}
function renderPTrade() {
  if (!ptrade) return;
  $('pt-name').textContent = ptrade.name;
  $('pt-theirs-h').textContent = `${ptrade.name}'s offer`;
  for (const [side, data] of [['pt-mine', ptrade.mine], ['pt-theirs', ptrade.theirs]]) {
    const root = $(side), grid = root.querySelector('.pt-grid');
    grid.innerHTML = '';
    for (const o of data.items) {
      const el = itemSlot(o.item, 'islot');
      el.onmouseenter = (e) => showTip(e, itemTip(o.item, { compare: !!o.item.b }));
      el.onmouseleave = hideTip;
      if (side === 'pt-mine') el.onclick = () => { hideTip(); send({ t: 'ptrade', action: 'offer', slot: o.slot }); };
      grid.appendChild(el);
    }
    root.classList.toggle('ready', !!data.ready);
    root.querySelector('.pt-ready').textContent = data.ready ? '✔ Ready' : 'Not ready';
  }
  if (document.activeElement !== $('pt-gold')) $('pt-gold').value = ptrade.mine.gold;
  $('pt-tgold').textContent = ptrade.theirs.gold;
  $('pt-ready').textContent = ptrade.mine.ready ? 'Waiting…' : 'Ready';
}
$('pt-gold').onkeydown = (e) => e.stopPropagation();
$('pt-gold').onchange = () => send({ t: 'ptrade', action: 'gold', amount: Math.max(0, Math.floor(Number($('pt-gold').value) || 0)) });
$('pt-ready').onclick = () => { send({ t: 'ptrade', action: 'ready' }); audio.play('ui'); };
$('pt-cancel').onclick = $('pt-x').onclick = () => { send({ t: 'ptrade', action: 'cancel' }); audio.play('ui'); };
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (!myId || !map) return;
  const wx = (e.clientX * dpr) / zoom / TS + camX, wy = (e.clientY * dpr) / zoom / TS + camY;
  let best = null, bd = 1.2;
  for (const en of ents.values()) {
    if (en.type !== 'player' || en.id === myId || en.dead) continue;
    const d = Math.hypot(en.rx + 0.5 - wx, en.ry + 0.4 - wy);
    if (d < bd) { bd = d; best = en; }
  }
  if (best) { send({ t: 'ptrade', action: 'request', id: best.id }); audio.play('ui'); }
});
