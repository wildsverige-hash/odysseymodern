import {
  TS, T, drawGround, drawTallProp, buildingImage, buildingWindows, drawSmoke, shadow, drawHumanoid,
  drawMonster, drawNpc, drawItemIcon, drawButterfly, drawBird, setLampsOn, setMapTheme, LOOKS,
} from './art.js';
import { Particles, HIT_COLORS } from './fx.js';
import { skyAt, clockText, applyLighting } from './light.js';
import { audio } from './audio.js';

const BLOCKING = new Set([T.WATER, T.TREE, T.WALL, T.ROCK, T.CAVE_WALL, T.WELL, T.FIRE, T.ROOF, T.DEAD_TREE, T.LANTERN, T.BARREL, T.CRATE, T.TORCH,
  T.SNOW_TREE, T.SWAMP_TREE, T.MURK, T.RUIN_WALL, T.PALM, T.CHEST, T.SIGN]);
const TALL = new Set([T.TREE, T.DEAD_TREE, T.BUSH, T.ROCK, T.WELL, T.FIRE, T.LANTERN, T.BARREL, T.CRATE, T.SNOW_TREE, T.SWAMP_TREE, T.PALM, T.CHEST, T.SIGN]);
const DUSTY = new Set([T.DIRT, T.SAND, T.CAVE_FLOOR, T.DOOR, T.STAIRS_DOWN, T.STAIRS_UP, T.SNOW, T.RUIN_FLOOR, T.SWAMP]);
const BOSSES = new Set(['boneking', 'drowned', 'frostjaw']);
const BOSS_LIGHT = { boneking: 'rgba(255,40,90,A)', drowned: 'rgba(60,255,200,A)', frostjaw: 'rgba(120,200,255,A)' };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
const ITEM_NAMES = {
  gold: 'Gold', potion: 'Healing Potion', bigpotion: 'Greater Potion', stick: 'Wooden Stick', dagger: 'Dagger', ironsword: 'Iron Sword',
  steelaxe: 'Steel Axe', runeblade: 'Runeblade', cloth: 'Cloth Tunic', leather: 'Leather Armor', chain: 'Chainmail', plate: 'Plate Armor',
  elixir: 'Elixir of Life', saber: 'Bandit Saber', cutlass: 'Sea Cutlass', tidecaller: 'Tidecaller', frostbrand: 'Frostbrand',
  furcoat: 'Fur Coat', scalemail: 'Drowned Scale Mail',
};
const MAP_SUBTITLES = { overworld: 'The Wildmark', cave: 'Where the dead do not rest', crypt: 'The water remembers' };
const VILLAGERS = new Set(['npc_tove', 'npc_harald', 'npc_alva', 'npc_sailor']);
const HEALS = ['potion', 'bigpotion', 'elixir'];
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
let ws = null, previewWs = null, myId = null, map = null, me = null, stats = null;
const ents = new Map();
let npcs = [], drops = [], ghosts = [], slashes = [], floaters = [], butterflies = [], birds = [], fireflies = [], rainDrops = [];
const particles = new Particles();
let clockOffset = 0, dayMs = 12 * 60 * 1000, raining = false, online = 0;
let camX = 0, camY = 0, shake = 0, hurtFlash = 0, lightning = 0, nextBirds = 0, nextThunder = 0;
let target = null;
let lastMoveSent = 0, lastFrame = performance.now(), lastHud = 0, lastAmb = 0;
let mmBase = null;
let region = null, climate = null, fogs = [], snowFlakes = [], dialogQuest = null;
const held = [];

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
let look = Math.floor(Math.random() * LOOKS.length);
LOOKS.forEach((_, i) => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  drawHumanoid(c.getContext('2d'), 0, 0, i, 'down', 0, { weapon: 'stick' });
  if (i === look) c.classList.add('sel');
  c.onclick = () => { look = i; audio.init(); audio.play('ui'); document.querySelectorAll('#looks canvas').forEach((e) => e.classList.remove('sel')); c.classList.add('sel'); };
  $('looks').appendChild(c);
});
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
  ws.onopen = () => ws.send(JSON.stringify({ t: 'login', name, password, look }));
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
      map = null;
      break;
    case 'clock': clockOffset = m.serverTime - Date.now(); dayMs = m.dayMs; raining = m.rain; break;
    case 'map': loadMap(m); break;
    case 'snap': applySnap(m); break;
    case 'stats': onStats(m); break;
    case 'chat': addChat(m.from, m.text, m.color, m.id); break;
    case 'fx': onFx(m); break;
    case 'shop': closeDialog(); openShop(m); break;
    case 'dialog': openDialog(m); break;
    case 'weather':
      raining = m.rain;
      addChat(null, raining ? 'Dark clouds roll in. It starts to rain.' : 'The rain stops and the clouds part.', '#9fc8ff');
      break;
  }
}

let mapsSeen = 0;
function loadMap(m) {
  map = m; ents.clear(); drops = []; ghosts = []; me = null;
  $('shop').classList.add('hidden'); closeDialog();
  setMapTheme(m.theme); region = null; climate = null;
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
      if (first && stats) { drawPortrait($('portrait')); drawPortrait($('bag-portrait')); }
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

function onStats(s) {
  const prev = stats;
  stats = s;
  if (prev && s.level > prev.level) {
    audio.play('levelup');
    titleCard('Level Up!', `You are now level ${s.level}`);
    if (me) for (let i = 0; i < 40; i++) {
      particles.add({ x: me.x * TS + rnd(4, 28), y: me.y * TS + rnd(10, 30), vy: -rnd(40, 110), g: -10, life: rnd(700, 1400), size: rnd(1, 3), color: ['#ffe680', '#fff', '#ffc040'][i % 3], glow: true });
    }
  }
  renderStats();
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
      if (f.target === myId) { audio.play('hurt'); shake = Math.max(shake, 5); hurtFlash = 1; target = { id: f.src, until: now + 8000 }; }
      else if (f.src === myId) { audio.play(f.crit ? 'crit' : 'hit'); shake = Math.max(shake, f.crit ? 6 : 2.5); target = { id: f.target, until: now + 8000 }; }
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
    case 'pickup':
      particles.burst(cx, cy, 12, { colors: f.item === 'gold' ? ['#ffd700', '#fff3a0'] : ['#ff9cf0', '#fff'], speed: 70, up: 60, g: 120, size: 2, life: 600, glow: true });
      if (f.id === myId) {
        audio.play(f.item === 'gold' ? 'coin' : 'item');
        floaters.push({ x: cx, y: cy - 14, text: f.item === 'gold' ? `+${f.amount} gold` : ITEM_NAMES[f.item], color: f.item === 'gold' ? '#ffd700' : '#ff9cf0', born: now, small: true });
      }
      break;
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
function addChat(from, text, color, id) {
  const div = document.createElement('div');
  if (color) div.style.color = color;
  if (from) { const b = document.createElement('b'); b.textContent = `${from}: `; div.appendChild(b); }
  div.appendChild(document.createTextNode(text));
  const box = $('chat');
  box.appendChild(div);
  while (box.children.length > 120) box.firstChild.remove();
  box.scrollTop = box.scrollHeight;
  setTimeout(() => div.classList.add('old'), 12000);
  if (id && from) {
    const e = ents.get(id) || npcs.find((n) => n.id === id);
    if (e) { e.bubble = text; e.bubbleAt = performance.now(); }
    if (id.startsWith('npc')) audio.play('talk');
    else if (id !== myId) audio.play('chat');
  }
}

function iconCanvas(kind) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  drawItemIcon(c.getContext('2d'), kind, 0, 0);
  return c;
}
function drawPortrait(c) {
  const x = c.getContext('2d'); x.clearRect(0, 0, 32, 32);
  if (me) drawHumanoid(x, 0, 2, me.look, 'down', 0, { weapon: stats?.weapon, armor: stats?.armor });
}

let hotbarItems = [];
function renderStats() {
  const s = stats;
  $('hpbar').style.width = `${(s.hp / s.maxHp) * 100}%`;
  $('hptext').textContent = `${s.hp} / ${s.maxHp}`;
  $('xpbar').style.width = `${(s.xp / s.xpNext) * 100}%`;
  $('pf-level').textContent = s.level;
  $('gold').textContent = s.gold;
  $('st-level').textContent = s.level; $('st-atk').textContent = s.atk; $('st-def').textContent = s.def; $('st-gold').textContent = s.gold;
  for (const [slot, key] of [['eq-weapon', s.weapon], ['eq-armor', s.armor]]) {
    const el = $(slot); el.innerHTML = ''; el.appendChild(iconCanvas(key)); el.title = ITEM_NAMES[key];
  }
  drawPortrait($('portrait')); drawPortrait($('bag-portrait'));
  renderQuests(s);

  const order = (k) => (HEALS.includes(k) ? HEALS.indexOf(k) : 3);
  hotbarItems = Object.keys(s.inv).sort((a, b) => order(a) - order(b)).slice(0, 6);
  const slots = $('slots'); slots.innerHTML = '';
  for (let i = 0; i < 6; i++) slots.appendChild(makeSlot(hotbarItems[i], s.inv[hotbarItems[i]], i + 1));
  const inv = $('inv'); inv.innerHTML = '';
  for (const [k, n] of Object.entries(s.inv)) inv.appendChild(makeSlot(k, n));
  for (let i = Object.keys(s.inv).length; i < 12; i++) inv.appendChild(makeSlot(null));
}
function makeSlot(k, n, key) {
  const el = document.createElement('div'); el.className = 'slot';
  if (key) { const kk = document.createElement('span'); kk.className = 'key'; kk.textContent = key; el.appendChild(kk); }
  if (!k) { el.classList.add('empty'); return el; }
  el.title = ITEM_NAMES[k];
  el.appendChild(iconCanvas(k));
  const c = document.createElement('span'); c.className = 'count'; c.textContent = n > 1 ? n : ''; el.appendChild(c);
  el.onclick = () => useItem(k, el);
  el.oncontextmenu = (e) => { e.preventDefault(); if (!$('shop').classList.contains('hidden')) { send({ t: 'sell', item: k }); audio.play('coin'); } };
  return el;
}
function useItem(k, el) {
  if (!k) return;
  send({ t: 'use', item: k });
  if (el) { el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
  if (!HEALS.includes(k)) audio.play('item');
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
  $('dialog').classList.remove('hidden');
  audio.play('talk');
}
function closeDialog() { $('dialog').classList.add('hidden'); dialogQuest = null; }
$('dlg-accept').onclick = () => { if (dialogQuest) send({ t: 'quest', action: 'accept', id: dialogQuest.id }); closeDialog(); };
$('dlg-complete').onclick = () => { if (dialogQuest) send({ t: 'quest', action: 'complete', id: dialogQuest.id }); closeDialog(); };
$('dlg-trade').onclick = () => { send({ t: 'trade' }); closeDialog(); };
$('dlg-close').onclick = () => { closeDialog(); audio.play('ui'); };

function openShop(m) {
  $('shop-title').textContent = m.npc;
  const box = $('shop-items'); box.innerHTML = '';
  for (const it of m.items) {
    const row = document.createElement('div'); row.className = 'shop-item';
    if (stats && stats.gold < it.price) row.classList.add('poor');
    const stat = it.atk ? `Attack +${it.atk}` : it.def ? `Defense +${it.def}` : it.heal ? `Heals ${it.heal}` : '';
    const name = document.createElement('div'); name.className = 'name';
    const n1 = document.createElement('div'); n1.textContent = it.name;
    const n2 = document.createElement('div'); n2.className = 'stat'; n2.textContent = stat;
    name.append(n1, n2);
    const price = document.createElement('span'); price.className = 'price'; price.textContent = `${it.price} g`;
    row.append(iconCanvas(it.key), name, price);
    row.onclick = () => { send({ t: 'buy', item: it.key }); audio.play(stats && stats.gold >= it.price ? 'buy' : 'ui'); };
    box.appendChild(row);
  }
  $('shop').classList.remove('hidden');
}
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => { $(b.dataset.close).classList.add('hidden'); audio.play('ui'); }));

let titleTimer = 0;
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
  if (e.key === ' ') { e.preventDefault(); if (!e.repeat) send({ t: 'attack' }); }
  else if (e.key === 'Enter') { e.preventDefault(); chatInput.focus(); }
  else if (e.key === 'e' || e.key === 'E') {
    if (!$('dialog').classList.contains('hidden') && dialogQuest) {
      if (dialogQuest.mode === 'offer') $('dlg-accept').click(); else if (dialogQuest.mode === 'turnin') $('dlg-complete').click(); else closeDialog();
    } else if (!$('dialog').classList.contains('hidden')) closeDialog();
    else send({ t: 'interact' });
  }
  else if (e.key === 'q' || e.key === 'Q') {
    const k = stats && HEALS.find((h) => stats.inv[h]);
    if (k) useItem(k, $('slots').children[hotbarItems.indexOf(k)]);
  } else if (e.key >= '1' && e.key <= '6') {
    const i = Number(e.key) - 1; useItem(hotbarItems[i], $('slots').children[i]);
  } else if (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I') {
    $('bag').classList.toggle('hidden'); audio.play('ui');
  } else if (e.key === 'Escape') {
    if (!$('dialog').classList.contains('hidden')) closeDialog();
    else if (!$('shop').classList.contains('hidden')) $('shop').classList.add('hidden');
    else if (!$('bag').classList.contains('hidden')) $('bag').classList.add('hidden');
    else $('menu').classList.toggle('hidden');
    audio.play('ui');
  }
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
  if (!me || me.dead || !held.length || now - lastMoveSent < MOVE_MS) return;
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

  const wantFlies = sky.night && !raining ? 30 : 0;
  fireflies = fireflies.filter((f) => inView(f.x, f.y) && wantFlies);
  while (fireflies.length < wantFlies) {
    const [x, y] = randTile();
    fireflies.push({ x: x * TS + rnd(0, 32), y: y * TS + rnd(0, 32), seed: Math.random() * 100 });
  }
  for (const f of fireflies) { f.x += Math.sin(now / 1300 + f.seed) * dt * 0.012; f.y += Math.cos(now / 1100 + f.seed * 3) * dt * 0.01; }

  // A flock of birds now and then
  if (!sky.night && !raining && now > nextBirds) {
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
  const dt = Math.min(50, now - lastFrame); lastFrame = now;
  const phase = forcePhase ?? ((((Date.now() + clockOffset) % dayMs) + dayMs) % dayMs) / dayMs;
  if (forceRain !== null) raining = forceRain;
  const cave = !!map && map.id !== 'overworld';
  const sky = skyAt(phase, raining && !cave);
  setLampsOn(cave || sky.dark > 0.15);
  updateMovement(now);
  simulate(dt, now, sky);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  if (!map) { requestAnimationFrame(render); return; }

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
    shadow(ctx, d.x * TS, d.y * TS - 2, 7);
    drawItemIcon(ctx, d.kind, d.x * TS, d.y * TS - 4 + bob);
  }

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

  // Slash arcs
  ctx.globalCompositeOperation = 'lighter';
  for (const s of slashes) {
    const t = (now - s.born) / 180, ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[s.dir] ?? 0;
    ctx.strokeStyle = s.big ? `rgba(255,120,120,${1 - t})` : `rgba(255,255,255,${0.9 * (1 - t)})`;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath(); ctx.arc(s.x - Math.cos(ang) * 14, s.y - Math.sin(ang) * 14, 16, ang - 1.1 + t * 0.8, ang + 0.4 + t * 0.9); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  particles.draw(ctx, false);
  for (const b of birds) drawBird(ctx, b.x, b.y, now, b.seed, b.y + 46);

  // Lighting
  const lights = gatherLights(now, sky, cave, x0, y0, x1, y1);
  for (const L of lights) { L.x -= camPX; L.y -= camPY; }
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
  applyLighting(ctx, viewW * TS, viewH * TS, sky, lights, cave);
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
    ctx.fillStyle = b.f > 0.5 ? '#4ade4a' : b.f > 0.25 ? '#e0c030' : '#e04040'; ctx.fillRect(bx - w / 2, by, w * b.f, h);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx - w / 2, by, w * b.f, Math.max(1, h / 3));
  }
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
  if (now - lastAmb > 500) { lastAmb = now; updateAmbience(sky, cave); }
  requestAnimationFrame(render);
}

function npcMarker(n) {
  if (stats?.turnins?.includes(n.id)) return '?';
  if (stats?.offers?.includes(n.id)) return '!';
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
      drawHumanoid(ctx, x, y, e.look, 'right', 0, { armor: e.armor });
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      shadow(ctx, x, y);
      drawHumanoid(ctx, x, y, e.look, e.dir, step, { weapon: e.weapon, armor: e.armor, flash });
    }
    labels.push({ x: x + 16, y: y - 6, text: e.name, color: e.id === myId ? '#ffffff' : '#fff2c0' });
    if (e.hp < e.maxHp && !e.dead) bars.push({ x: x + 16, y: y + 34, f: e.hp / e.maxHp });
    if (e.bubble && now - e.bubbleAt < 4500) bubbles.push({ x: x + 16, y: y - 18, text: e.bubble });
  } else {
    const spawn = e.spawnAt ? Math.min(1, (now - e.spawnAt) / 400) : 1;
    const boss = BOSSES.has(e.kind);
    if (e.kind === 'bat') shadow(ctx, x, y, 6); else shadow(ctx, x, y, boss ? 17 : e.kind === 'crab' || e.kind === 'toad' ? 10 : 11);
    ctx.globalAlpha = spawn;
    drawMonster(ctx, e.kind, x, y, e.dir, now, e.id, Math.max(flash, 1 - spawn));
    ctx.globalAlpha = 1;
    const top = boss ? -24 : -4;
    if (e.hp < e.maxHp) bars.push({ x: x + 16, y: y + top, f: e.hp / e.maxHp });
    if (boss) labels.push({ x: x + 16, y: y + top - 6, text: e.name, color: '#ff9cf0' });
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
      const glow = { runeblade: 'rgba(120,240,255,A)', tidecaller: 'rgba(60,255,210,A)', frostbrand: 'rgba(190,235,255,A)' }[e.weapon];
      if (glow) lights.push({ x: cx + 8, y: cy - 4, r: 46, i: 0.7, color: glow });
    } else if (BOSSES.has(e.kind)) lights.push({ x: cx, y: cy, r: 90, i: 0.6, color: BOSS_LIGHT[e.kind] });
  }
  for (const d of drops) if (d.kind !== 'potion') lights.push({ x: d.x * TS + 16, y: d.y * TS + 16, r: 26, i: 0.6, color: 'rgba(255,215,80,A)' });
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
function buildMinimap() {
  const colors = {
    [T.GRASS]: '#3b7a2a', [T.FLOWERS]: '#4a8a32', [T.BUSH]: '#2f6a24', [T.DIRT]: '#9a7a52', [T.SAND]: '#cfb57c', [T.WATER]: '#2a64a0', [T.BRIDGE]: '#8a6238',
    [T.TREE]: '#1d4a1a', [T.DEAD_TREE]: '#4a3a2a', [T.ROCK]: '#6a6660', [T.CAVE_FLOOR]: '#5a5048', [T.CAVE_WALL]: '#151210', [T.TORCH]: '#ff9040',
    [T.STAIRS_DOWN]: '#c070ff', [T.STAIRS_UP]: '#c070ff', [T.WELL]: '#6a8aaa', [T.FIRE]: '#ff7020', [T.ROOF]: '#8a4c26', [T.WALL]: '#8a8278', [T.DOOR]: '#5a361a',
    [T.LANTERN]: '#ffd27a', [T.BARREL]: '#7a4e2a', [T.CRATE]: '#a07440',
    [T.SNOW]: '#dfe8f0', [T.SNOW_TREE]: '#2a5a48', [T.ICE]: '#9cc8e4', [T.SWAMP]: '#4a5630', [T.MURK]: '#2e4228', [T.REEDS]: '#5e7030',
    [T.SWAMP_TREE]: '#2a3a1e', [T.RUIN_FLOOR]: '#77736a', [T.RUIN_WALL]: '#4a463e', [T.PALM]: '#3a8a3a', [T.CHEST]: '#ffd700', [T.SIGN]: '#c4955e',
  };
  mmBase = document.createElement('canvas'); mmBase.width = map.w; mmBase.height = map.h;
  const m = mmBase.getContext('2d');
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { m.fillStyle = colors[map.tiles[y * map.w + x]] || '#000'; m.fillRect(x, y, 1, 1); }
}

function updateHud(now, phase, sky) {
  if (!myId || !map) return;
  $('clock').textContent = `${sky.night ? '☾' : '☀'} ${clockText(phase)}`;
  if (me) {
    let r = (map.regions || []).find((q) => me.x >= q.x0 && me.x <= q.x1 && me.y >= q.y0 && me.y <= q.y1);
    if (!r && map.biomeGrid) r = map.biomeRegions?.[map.biomeGrid[me.y * map.w + me.x]];
    const name = r ? r.name : map.name;
    if (name !== region) {
      if (region !== null && r) titleCard(r.name, r.sub || '');
      region = name;
    }
    climate = r?.climate || null;
  }
  $('mm-name').textContent = region || map.name;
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
  $('target-frame').classList.toggle('hidden', !tgt || tgt.type !== 'monster');
  if (tgt && tgt.type === 'monster') {
    $('tf-name').textContent = tgt.name;
    $('tf-bar').style.width = `${Math.max(0, tgt.hp / tgt.maxHp) * 100}%`;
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
