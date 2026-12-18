import { TS, T, drawGround, drawTallProp, buildingImage, drawSmoke, shadow, drawHumanoid, drawMonster, drawNpc, drawItemIcon, LOOKS } from './art.js';

const TALL = new Set([T.TREE, T.DEAD_TREE, T.BUSH, T.ROCK, T.WELL, T.FIRE]);

const BLOCKING = new Set([T.WATER, T.TREE, T.WALL, T.ROCK, T.CAVE_WALL, T.WELL, T.FIRE, T.ROOF, T.DEAD_TREE]);
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
const ITEM_NAMES = {
  potion: 'Healing Potion', bigpotion: 'Greater Potion', stick: 'Wooden Stick', dagger: 'Dagger', ironsword: 'Iron Sword',
  steelaxe: 'Steel Axe', runeblade: 'Runeblade', cloth: 'Cloth Tunic', leather: 'Leather Armor', chain: 'Chainmail', plate: 'Plate Armor',
};
const MOVE_MS = 150;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const VIEW_W = canvas.width / TS, VIEW_H = canvas.height / TS;
const $ = (id) => document.getElementById(id);

let ws, myId = null, map = null, me = null, stats = null;
const ents = new Map();   // id -> {x,y,rx,ry,...}
let drops = [];
const fx = [];
let lastMoveSent = 0, lastServerPos = null;
const held = [];

// ---------- Login ----------
let look = Math.floor(Math.random() * LOOKS.length);
LOOKS.forEach((_, i) => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  drawHumanoid(c.getContext('2d'), 0, 0, i, 'down', 0, { weapon: 'stick' });
  if (i === look) c.classList.add('sel');
  c.onclick = () => { look = i; document.querySelectorAll('#looks canvas').forEach((e) => e.classList.remove('sel')); c.classList.add('sel'); };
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
  // In a plain browser the page is served by the game server itself
  $('server-mode').classList.add('hidden');
}
$('server-mode').value = localStorage.getItem('vm_mode') || 'local';
$('server-addr').value = localStorage.getItem('vm_addr') || '';
const syncMode = () => $('server-addr').classList.toggle('hidden', $('server-mode').value !== 'online');
$('server-mode').onchange = syncMode; syncMode();

function serverUrl() {
  if (isDesktop && $('server-mode').value === 'online') {
    let a = $('server-addr').value.trim();
    if (!a) return null;
    if (!/^wss?:\/\//.test(a)) a = (/^(localhost|127\.|192\.168\.|10\.)/.test(a) ? 'ws://' : 'wss://') + a;
    return a;
  }
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
}

$('login-form').onsubmit = (e) => {
  e.preventDefault();
  const url = serverUrl();
  if (!url) { $('login-error').textContent = 'Enter a server address.'; return; }
  localStorage.setItem('vm_mode', $('server-mode').value);
  localStorage.setItem('vm_addr', $('server-addr').value.trim());
  $('login-error').textContent = 'Connecting…';
  connect(url, $('name').value.trim(), $('password').value);
};

function connect(url, name, password) {
  ws = new WebSocket(url);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'login', name, password, look }));
  ws.onmessage = (ev) => onMessage(JSON.parse(ev.data));
  ws.onclose = () => {
    if (myId) { addChat(null, 'Connection lost. Reloading…', '#ff7b7b'); setTimeout(() => location.reload(), 2500); }
    else $('login-error').textContent = 'Could not connect to the server.';
  };
  localStorage.setItem('vm_name', name);
}
const send = (m) => ws && ws.readyState === 1 && ws.send(JSON.stringify(m));

// ---------- Network ----------
function onMessage(m) {
  switch (m.t) {
    case 'loginError': $('login-error').textContent = m.error; ws.close(); break;
    case 'welcome': myId = m.id; $('login').classList.add('hidden'); break;
    case 'map':
      map = m; ents.clear(); drops = []; me = null; closeShop();
      $('mapname').textContent = m.name; $('mapname').style.opacity = 1;
      setTimeout(() => ($('mapname').style.opacity = 0), 2500);
      break;
    case 'snap': applySnap(m); break;
    case 'stats': stats = m; renderStats(); break;
    case 'chat': addChat(m.from, m.text, m.color, m.id); break;
    case 'fx': fx.push({ ...m, born: performance.now() }); break;
    case 'shop': openShop(m); break;
  }
}

function applySnap(m) {
  const seen = new Set();
  for (const p of m.players) {
    seen.add(p.id);
    let e = ents.get(p.id);
    if (!e) { e = { ...p, type: 'player', rx: p.x, ry: p.y }; ents.set(p.id, e); }
    if (p.id === myId) {
      // Client-side prediction: only correct when we haven't moved recently
      const settled = performance.now() - lastMoveSent > 350;
      const { x, y, dir } = e;
      Object.assign(e, p);
      if (!settled && me) { e.x = x; e.y = y; e.dir = dir; }
      if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) > 2) { e.x = p.x; e.y = p.y; }
      me = e;
    } else Object.assign(e, p);
  }
  for (const mo of m.monsters) {
    seen.add(mo.id);
    let e = ents.get(mo.id);
    if (!e) { e = { ...mo, type: 'monster', rx: mo.x, ry: mo.y }; ents.set(mo.id, e); }
    Object.assign(e, mo);
  }
  for (const id of ents.keys()) if (!seen.has(id)) ents.delete(id);
  drops = m.drops;
}

// ---------- UI ----------
function addChat(from, text, color, id) {
  const div = document.createElement('div');
  if (color) div.style.color = color;
  if (from) { const b = document.createElement('b'); b.textContent = `${from}: `; div.appendChild(b); }
  div.appendChild(document.createTextNode(text));
  const box = $('chat');
  box.appendChild(div);
  while (box.children.length > 150) box.firstChild.remove();
  box.scrollTop = box.scrollHeight;
  if (id && from) { const e = ents.get(id); if (e) { e.bubble = text; e.bubbleAt = performance.now(); } }
}

function iconCanvas(kind) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  drawItemIcon(c.getContext('2d'), kind, 0, 0);
  return c;
}

function renderStats() {
  const s = stats;
  $('hpbar').style.width = `${(s.hp / s.maxHp) * 100}%`;
  $('hptext').textContent = `Health ${s.hp} / ${s.maxHp}`;
  $('xpbar').style.width = `${(s.xp / s.xpNext) * 100}%`;
  $('xptext').textContent = `Experience ${s.xp} / ${s.xpNext}`;
  $('lvl').textContent = s.level; $('gold').textContent = s.gold;
  $('atk').textContent = s.atk; $('def').textContent = s.def;
  $('weapon').textContent = ITEM_NAMES[s.weapon]; $('armor').textContent = ITEM_NAMES[s.armor];
  const inv = $('inv'); inv.innerHTML = '';
  for (const [k, n] of Object.entries(s.inv)) {
    const slot = document.createElement('div'); slot.className = 'slot'; slot.title = `${ITEM_NAMES[k]} – click: use/equip, right-click: sell (in a shop)`;
    slot.appendChild(iconCanvas(k));
    const label = document.createElement('span'); label.textContent = ITEM_NAMES[k]; slot.appendChild(label);
    const c = document.createElement('span'); c.className = 'count'; c.textContent = n > 1 ? n : ''; slot.appendChild(c);
    slot.onclick = () => send({ t: 'use', item: k });
    slot.oncontextmenu = (e) => { e.preventDefault(); if (!$('shop').classList.contains('hidden')) send({ t: 'sell', item: k }); };
    inv.appendChild(slot);
  }
}

function openShop(m) {
  $('shop-title').textContent = m.npc;
  const box = $('shop-items'); box.innerHTML = '';
  for (const it of m.items) {
    const row = document.createElement('div'); row.className = 'shop-item';
    const stat = it.atk ? ` (⚔ +${it.atk})` : it.def ? ` (🛡 +${it.def})` : it.heal ? ` (+${it.heal} health)` : '';
    row.append(iconCanvas(it.key));
    const name = document.createElement('span'); name.textContent = it.name + stat; name.style.flex = '1';
    const price = document.createElement('span'); price.className = 'price'; price.textContent = `${it.price} gold`;
    row.append(name, price);
    row.onclick = () => send({ t: 'buy', item: it.key });
    box.appendChild(row);
  }
  $('shop').classList.remove('hidden');
  $('shop').style.left = '50%'; $('shop').style.top = '50%'; $('shop').style.transform = 'translate(-50%,-50%)';
}
function closeShop() { $('shop').classList.add('hidden'); }
$('shop-close').onclick = closeShop;

// ---------- Menu ----------
$('menu-resume').onclick = () => $('menu').classList.add('hidden');
$('menu-fullscreen').onclick = () => window.wildmark?.toggleFullscreen();
$('menu-logout').onclick = () => location.reload();
$('menu-quit').onclick = () => window.wildmark?.quit();

// ---------- Input ----------
const chatInput = $('chat-input');
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { if (chatInput.value.trim()) send({ t: 'chat', text: chatInput.value }); chatInput.value = ''; chatInput.blur(); }
  if (e.key === 'Escape') chatInput.blur();
  e.stopPropagation();
});
window.addEventListener('keydown', (e) => {
  if (!myId || document.activeElement === chatInput) return;
  const dir = KEYMAP[e.key];
  if (dir) { if (!held.includes(dir)) held.push(dir); e.preventDefault(); return; }
  if (e.key === ' ') { e.preventDefault(); if (!e.repeat) send({ t: 'attack' }); }
  else if (e.key === 'Enter') { e.preventDefault(); chatInput.focus(); }
  else if (e.key === 'e' || e.key === 'E') send({ t: 'interact' });
  else if (e.key === 'q' || e.key === 'Q') {
    const k = stats && (stats.inv.potion ? 'potion' : stats.inv.bigpotion ? 'bigpotion' : null);
    if (k) send({ t: 'use', item: k });
  } else if (e.key === 'Escape') {
    if (!$('shop').classList.contains('hidden')) closeShop();
    else $('menu').classList.toggle('hidden');
  }
});
window.addEventListener('keyup', (e) => { const dir = KEYMAP[e.key]; if (dir) held.splice(held.indexOf(dir), 1); });
window.addEventListener('blur', () => (held.length = 0));

function tileAt(x, y) { return x < 0 || y < 0 || x >= map.w || y >= map.h ? T.CAVE_WALL : map.tiles[y * map.w + x]; }
function blocked(x, y) {
  if (BLOCKING.has(tileAt(x, y))) return true;
  for (const e of ents.values()) if (e !== me && e.x === x && e.y === y && !e.dead) return true;
  return map.npcs.some((n) => n.x === x && n.y === y);
}

function updateMovement(now) {
  if (!me || me.dead || !held.length || now - lastMoveSent < MOVE_MS) return;
  const dir = held[held.length - 1];
  lastMoveSent = now;
  me.dir = dir;
  const [dx, dy] = DIRS[dir];
  if (!blocked(me.x + dx, me.y + dy)) { me.x += dx; me.y += dy; me.walkStart = now; send({ t: 'move', dir }); }
  else send({ t: 'face', dir });
  closeShop();
}

// ---------- Rendering ----------
function render(now) {
  updateMovement(now);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!map || !me) { requestAnimationFrame(render); return; }

  for (const e of ents.values()) {
    const speed = e === me ? 0.28 : 0.22;
    e.rx += (e.x - e.rx) * speed; e.ry += (e.y - e.ry) * speed;
    if (Math.abs(e.x - e.rx) > 3 || Math.abs(e.y - e.ry) > 3) { e.rx = e.x; e.ry = e.y; }
  }
  const camX = Math.max(0, Math.min(map.w - VIEW_W, me.rx - VIEW_W / 2 + 0.5));
  const camY = Math.max(0, Math.min(map.h - VIEW_H, me.ry - VIEW_H / 2 + 0.5));
  const ox = Math.round(camX * TS), oy = Math.round(camY * TS);
  const x0 = Math.floor(camX), y0 = Math.floor(camY);

  const getTile = (x, y) => tileAt(x, y);
  for (let y = y0; y <= y0 + VIEW_H; y++) for (let x = x0; x <= x0 + VIEW_W; x++) {
    if (x >= map.w || y >= map.h) continue;
    drawGround(ctx, getTile, x, y, x * TS - ox, y * TS - oy, now);
  }

  for (const d of drops) drawItemIcon(ctx, d.kind, d.x * TS - ox, d.y * TS - oy + Math.sin(now / 300 + d.x) * 2);

  // Y-sorted objects: trees, buildings, NPCs, players, monsters
  const sprites = [];
  for (let y = y0; y <= y0 + VIEW_H + 2; y++) for (let x = x0 - 1; x <= x0 + VIEW_W + 1; x++) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) continue;
    const t = tileAt(x, y);
    if (TALL.has(t)) sprites.push({ y: y + 0.5, draw: () => drawTallProp(ctx, t, x, y, x * TS - ox, y * TS - oy, now) });
  }
  for (const b of map.buildings || []) {
    const bx = b.x * TS - ox - 8, by = b.y * TS - oy - 16;
    if (bx > canvas.width || by > canvas.height || bx + b.w * TS + 16 < 0 || by + b.h * TS + 24 < 0) continue;
    sprites.push({ y: b.y + b.h - 0.5, draw: () => { ctx.drawImage(buildingImage(b), bx, by); drawSmoke(ctx, b, bx, by, now); } });
  }
  for (const n of map.npcs) sprites.push({ y: n.y + 0.6, draw: () => { drawNpc(ctx, n.x * TS - ox, n.y * TS - oy, n.look, now); label(n.name, n.x * TS - ox + 16, n.y * TS - oy - 4, '#d7b8ff'); } });
  for (const e of ents.values()) {
    sprites.push({ y: e.ry + 0.6, draw: () => drawEntity(e, e.rx * TS - ox, e.ry * TS - oy, now) });
  }
  sprites.sort((a, b) => a.y - b.y).forEach((s) => s.draw());

  // Effects
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; const age = now - f.born;
    const sx = f.x * TS - ox, sy = f.y * TS - oy;
    if (f.kind === 'dmg') {
      if (age > 900) { fx.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - age / 900;
      ctx.font = `bold ${f.crit ? 18 : 14}px Georgia`; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(f.value, sx + 17, sy - age / 30 + 1);
      ctx.fillStyle = f.color || '#fff'; ctx.fillText(f.value, sx + 16, sy - age / 30);
      ctx.globalAlpha = 1;
    } else if (f.kind === 'swing') {
      if (age > 180) { fx.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,255,255,${1 - age / 180})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx + 16, sy + 16, 12, -1 + age / 60, 1 + age / 60); ctx.stroke();
    } else if (f.kind === 'levelup') {
      if (age > 1500) { fx.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(125,255,155,${1 - age / 1500})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx + 16, sy + 16, age / 30, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // Darkness in the cave
  if (map.id === 'cave') {
    const lx = me.rx * TS - ox + 16, ly = me.ry * TS - oy + 16;
    const g = ctx.createRadialGradient(lx, ly, 40, lx, ly, 260);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (me.dead) {
    ctx.fillStyle = 'rgba(80,0,0,.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 32px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText('You have fallen…', canvas.width / 2, canvas.height / 2);
  }
  requestAnimationFrame(render);
}

function label(text, x, y, color = '#fff') {
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}

function drawEntity(e, sx, sy, now) {
  const moving = Math.abs(e.x - e.rx) + Math.abs(e.y - e.ry) > 0.05;
  if (e.type === 'player') {
    shadow(ctx, sx, sy);
    if (e.dead) ctx.globalAlpha = 0.35;
    const step = moving ? (Math.floor(now / 120) % 2) + 1 : 0;
    drawHumanoid(ctx, sx, sy, e.look, e.dir, step, { weapon: e.weapon, armor: e.armor });
    ctx.globalAlpha = 1;
    label(e.name, sx + 16, sy - 4, '#ffffff');
    if (e.hp < e.maxHp) hpBar(sx, sy + 32, e.hp / e.maxHp);
    if (e.bubble && now - e.bubbleAt < 4000) bubble(e.bubble, sx + 16, sy - 20);
  } else {
    if (e.kind !== 'bat') shadow(ctx, sx, sy, e.kind === 'boneking' ? 16 : 11);
    else shadow(ctx, sx, sy, 6);
    drawMonster(ctx, e.kind, sx, sy, e.dir, now, e.id);
    if (e.hp < e.maxHp) hpBar(sx, sy + (e.kind === 'boneking' ? -18 : -4), e.hp / e.maxHp);
    if (e.kind === 'boneking') label(e.name, sx + 16, sy - 22, '#ff9cf0');
  }
}

function hpBar(x, y, f) {
  ctx.fillStyle = '#000'; ctx.fillRect(x + 4, y, 24, 4);
  ctx.fillStyle = f > 0.5 ? '#4ade4a' : f > 0.25 ? '#e0c030' : '#e04040';
  ctx.fillRect(x + 5, y + 1, Math.max(0, 22 * f), 2);
}

function bubble(text, x, y) {
  ctx.font = '12px Georgia';
  const t = text.length > 40 ? text.slice(0, 39) + '…' : text;
  const w = ctx.measureText(t).width + 10;
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(x - w / 2, y - 14, w, 18);
  ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.fillText(t, x, y);
}

requestAnimationFrame(render);
