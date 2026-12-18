// Items: stackable goods (potions, materials) and generated equipment.
//
// Equipment is stored as an instance: { uid, b: 'sword:3', r: 'rare', a: { str: 4, crit: 2 }, d: 63, lg?: 'frostfang' }
// b is "<type>:<tier>". Tier 0..6 maps to required levels below.

import { CLASSES } from './classes.js';

export const TIER_LEVEL = [1, 5, 10, 16, 22, 28, 35];
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY_COLOR = { common: '#e8e0d0', uncommon: '#5ee05e', rare: '#5aa8ff', epic: '#c070ff', legendary: '#ff9a2a' };
const RARITY_VALUE = { common: 1, uncommon: 1.6, rare: 2.6, epic: 4.5, legendary: 9 };

const MAT = {
  metal: ['Rusty', 'Iron', 'Steel', 'Silver', 'Mithril', 'Runic', 'Dragonbone'],
  wood: ['Oak', 'Ash', 'Yew', 'Elder', 'Moonwood', 'Starwood', 'Voidwood'],
  grave: ['Rusty', 'Iron', 'Bone', 'Grave', 'Wraith', 'Soulreaver', 'Lich'],
  gem: ['Glass', 'Quartz', 'Amethyst', 'Sapphire', 'Moonstone', 'Starfire', 'Void'],
  holy: ['Worn', 'Bound', 'Gilded', 'Blessed', 'Radiant', 'Seraphic', 'Divine'],
  leather: ['Ragged', 'Leather', 'Hardened', 'Studded', 'Shadow', 'Nightstalker', 'Wyrmhide'],
  cloth: ['Linen', 'Wool', 'Silk', 'Mystic', 'Arcane', 'Celestial', 'Eternal'],
  ring: ['Copper', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Mithril', 'Dragon'],
};

// type -> slot, material set, display name
export const TYPES = {
  sword:  { slot: 'weapon', mat: 'metal', name: 'Sword' },
  axe:    { slot: 'weapon', mat: 'metal', name: 'Axe' },
  mace:   { slot: 'weapon', mat: 'metal', name: 'Mace' },
  dagger: { slot: 'weapon', mat: 'metal', name: 'Dagger' },
  staff:  { slot: 'weapon', mat: 'wood', name: 'Staff' },
  scythe: { slot: 'weapon', mat: 'grave', name: 'Scythe' },
  shield: { slot: 'offhand', mat: 'metal', name: 'Shield' },
  orb:    { slot: 'offhand', mat: 'gem', name: 'Orb' },
  tome:   { slot: 'offhand', mat: 'holy', name: 'Tome' },
  parry:  { slot: 'offhand', mat: 'metal', name: 'Parrying Dagger' },
  helm:   { slot: 'head', mat: 'metal', name: 'Helm', armor: 'plate' },
  hood:   { slot: 'head', mat: 'leather', name: 'Hood', armor: 'leather' },
  hat:    { slot: 'head', mat: 'cloth', name: 'Hat', armor: 'cloth' },
  plate:  { slot: 'chest', mat: 'metal', name: 'Breastplate', armor: 'plate' },
  leather:{ slot: 'chest', mat: 'leather', name: 'Jerkin', armor: 'leather' },
  cloth:  { slot: 'chest', mat: 'cloth', name: 'Robe', armor: 'cloth' },
  ring:   { slot: 'ring', mat: 'ring', name: 'Ring' },
  crown:  { slot: 'head', mat: 'metal', name: 'Crown', armor: 'any' },
};
export const SLOTS = ['weapon', 'offhand', 'head', 'chest', 'ring'];

// Stackable goods
export const GOODS = {
  potion:    { name: 'Healing Potion', heal: 40, price: 12, desc: 'Restores 40 health.' },
  bigpotion: { name: 'Greater Potion', heal: 120, price: 45, desc: 'Restores 120 health.' },
  elixir:    { name: 'Troll Elixir', heal: 320, price: 140, desc: 'Restores 320 health.' },
  manapot:   { name: 'Mana Potion', mana: 40, price: 15, desc: 'Restores 40 mana.' },
  bigmana:   { name: 'Greater Mana Potion', mana: 120, price: 55, desc: 'Restores 120 mana.' },
  // Woodcutting
  log:       { name: 'Oak Log', price: 6, desc: 'Sturdy oak. Merchants buy it.', mat: 'wood' },
  oldlog:    { name: 'Old Log', price: 14, desc: 'Dry, ancient wood from a dead tree.', mat: 'wood' },
  palmlog:   { name: 'Palm Log', price: 24, desc: 'Light and springy wood from the coast.', mat: 'wood' },
  boglog:    { name: 'Bog Log', price: 34, desc: 'Dark wood soaked in swamp water.', mat: 'wood' },
  frostlog:  { name: 'Frostpine Log', price: 56, desc: 'Ice-hard wood from the glacier pines.', mat: 'wood' },
  // Mining
  copper:    { name: 'Copper Ore', price: 6, desc: 'A lump of copper ore.', mat: 'ore' },
  iron:      { name: 'Iron Ore', price: 16, desc: 'Heavy iron ore.', mat: 'ore' },
  silver:    { name: 'Silver Ore', price: 30, desc: 'Gleaming silver ore.', mat: 'ore' },
  goldore:   { name: 'Gold Ore', price: 48, desc: 'Gold! Merchants pay well for this.', mat: 'ore' },
  mithril:   { name: 'Mithril Ore', price: 76, desc: 'Rare, feather-light mithril.', mat: 'ore' },
  gem:       { name: 'Uncut Gem', price: 140, desc: 'A rough gemstone found while mining.', mat: 'gem' },
  // Fishing (raw) and cooking
  trout:     { name: 'Raw Trout', price: 6, desc: 'Cook it at a campfire.', mat: 'fish' },
  mackerel:  { name: 'Raw Mackerel', price: 14, desc: 'Cook it at a campfire.', mat: 'fish' },
  eel:       { name: 'Raw Eel', price: 26, desc: 'Cook it at a campfire.', mat: 'fish' },
  icefish:   { name: 'Raw Icefish', price: 42, desc: 'Cook it at a campfire.', mat: 'fish' },
  ctrout:    { name: 'Cooked Trout', heal: 70, price: 14, desc: 'Restores 70 health.', mat: 'food' },
  cmackerel: { name: 'Cooked Mackerel', heal: 140, price: 30, desc: 'Restores 140 health.', mat: 'food' },
  ceel:      { name: 'Cooked Eel', heal: 230, price: 52, desc: 'Restores 230 health.', mat: 'food' },
  cicefish:  { name: 'Cooked Icefish', heal: 360, price: 84, desc: 'Restores 360 health.', mat: 'food' },
  burnt:     { name: 'Burnt Fish', price: 2, desc: 'Charcoal with fins.', mat: 'food' },
  // Boss trophies (rare, sell for a lot)
  gloopcore: { name: 'Royal Gloop Core', price: 90, desc: 'Still wobbles. A trophy from King Gloop.', mat: 'trophy' },
  pincertip: { name: "Old Pincer's Claw Tip", price: 160, desc: 'Hard as iron. A trophy from Old Pincer.', mat: 'trophy' },
  bonejaw:   { name: "Bone King's Jaw", price: 180, desc: 'It still clacks at night. A trophy from the Bone King.', mat: 'trophy' },
  phylactery:{ name: 'Cracked Phylactery', price: 240, desc: "A shard of Morvath's soul jar. It hums faintly.", mat: 'trophy' },
  drownedpearl: { name: 'Black Pearl', price: 360, desc: 'Cold and heavy. A trophy from the Drowned Lord.', mat: 'trophy' },
  frostfangt: { name: 'Frostjaw Fang', price: 520, desc: 'Never melts. A trophy from Frostjaw.', mat: 'trophy' },
};

// ---------- base stats ----------
function baseStats(type, t) {
  const avg = 4 + t * 7;
  switch (type) {
    case 'sword': return { dmg: [Math.round(avg * 0.8), Math.round(avg * 1.2)] };
    case 'axe': return { dmg: [Math.round(avg * 0.65), Math.round(avg * 1.65)] };
    case 'mace': return { dmg: [Math.round(avg * 0.9), Math.round(avg * 1.1)], armor: 1 + t };
    case 'dagger': return { dmg: [Math.round(avg * 0.7), Math.round(avg * 0.95)], crit: 3 + Math.round(t * 0.5) };
    case 'staff': return { dmg: [Math.round(avg * 0.45), Math.round(avg * 0.7)], spell: 5 + t * 8 };
    case 'scythe': return { dmg: [Math.round(avg * 0.6), Math.round(avg * 0.95)], spell: 4 + t * 7 };
    case 'shield': return { armor: 3 + t * 5 };
    case 'orb': return { spell: 4 + t * 6, mp: 10 + t * 10 };
    case 'tome': return { spell: 3 + t * 5, healPct: 3 + t };
    case 'parry': return { crit: 2 + Math.round(t * 0.5), dodge: 2 + Math.round(t * 0.5) };
    case 'helm': return { armor: Math.round(2 + t * 3.5) };
    case 'hood': return { armor: Math.round(1 + t * 2.3), dex: 1 + t };
    case 'hat': return { armor: Math.round(1 + t * 1.2), int: 1 + Math.round(t * 1.5) };
    case 'plate': return { armor: 4 + t * 7 };
    case 'leather': return { armor: Math.round(3 + t * 4.5), dex: 1 + t };
    case 'cloth': return { armor: Math.round(2 + t * 2.5), mp: 10 + t * 12 };
    case 'ring': return {};
    case 'crown': return { armor: 3 + t * 3 };
  }
  return {};
}

// ---------- affixes ----------
const AFFIX = {
  str:      { roll: (L) => 1 + L * 0.35, suffix: 'of Might', prefix: 'Mighty' },
  dex:      { roll: (L) => 1 + L * 0.35, suffix: 'of the Fox', prefix: 'Swift' },
  int:      { roll: (L) => 1 + L * 0.35, suffix: 'of the Owl', prefix: 'Wise' },
  vit:      { roll: (L) => 1 + L * 0.35, suffix: 'of the Bear', prefix: 'Sturdy' },
  hp:       { roll: (L) => 6 + L * 2.5, suffix: 'of Life', prefix: 'Hale' },
  mp:       { roll: (L) => 6 + L * 2, suffix: 'of Wisdom', prefix: 'Mystic' },
  armor:    { roll: (L) => 1 + L * 0.6, suffix: 'of Warding', prefix: 'Reinforced' },
  crit:     { roll: (L) => 1 + L * 0.08, suffix: 'of Precision', prefix: 'Keen' },
  critDmg:  { roll: (L) => 5 + L * 0.5, suffix: 'of Slaughter', prefix: 'Brutal' },
  dodge:    { roll: (L) => 1 + L * 0.06, suffix: 'of Evasion', prefix: 'Nimble' },
  lifesteal:{ roll: (L) => 1 + L * 0.06, suffix: 'of the Leech', prefix: 'Vampiric', slots: ['weapon', 'ring'] },
  spellPct: { roll: (L) => 2 + L * 0.25, suffix: 'of Sorcery', prefix: 'Arcane' },
  meleePct: { roll: (L) => 2 + L * 0.25, suffix: 'of Fury', prefix: 'Savage' },
  healPct:  { roll: (L) => 2 + L * 0.25, suffix: 'of Mercy', prefix: 'Blessed' },
};
export const STAT_LABEL = {
  str: 'Strength', dex: 'Dexterity', int: 'Intellect', vit: 'Vitality', hp: 'Health', mp: 'Mana', armor: 'Armour',
  crit: '% Critical chance', critDmg: '% Critical damage', dodge: '% Dodge', lifesteal: '% Life steal', spellPct: '% Spell damage',
  meleePct: '% Melee damage', healPct: '% Healing', spell: 'Spell power', thorns: '% Damage reflected', dotPct: '% Damage over time',
  petPct: '% Minion damage', burnChance: '% Chance to burn', poisonChance: '% Chance to poison', freezeChance: '% Chance to freeze',
  healOnKill: '% Health on kill', mpRegen: '% Mana regeneration',
};

// ---------- legendaries ----------
export const LEGENDARIES = {
  runeblade:  { name: 'Runeblade of the Hollow', type: 'sword', tier: 3, a: { str: 8, dex: 8, spellPct: 10, meleePct: 10 }, lore: 'Its runes glow brighter in the dark.' },
  bonecrown:  { name: 'Crown of the Bone King', type: 'crown', tier: 3, a: { vit: 10, str: 6, int: 6, healOnKill: 5 }, lore: 'Heals you for 5% of your health whenever you slay an enemy.' },
  shadowfang: { name: 'Shadowfang', type: 'dagger', tier: 4, a: { dex: 16, critDmg: 40, poisonChance: 20 }, lore: 'Its edge drips with a poison that never dries.' },
  sunfire:    { name: 'Sunfire Maul', type: 'mace', tier: 4, a: { str: 12, int: 10, burnChance: 20 }, lore: 'Every blow has a chance to set the enemy ablaze.' },
  tidecaller: { name: 'Tidecaller', type: 'staff', tier: 4, a: { int: 16, mp: 60, spellPct: 25, mpRegen: 30 }, lore: 'The sea answers whoever holds it.' },
  drownedring:{ name: 'Ring of the Drowned', type: 'ring', tier: 4, a: { lifesteal: 5, vit: 8, hp: 60 }, lore: 'Cold, wet, and hungry.' },
  grimoire:   { name: 'Grimoire of Whispers', type: 'orb', tier: 4, a: { int: 14, dotPct: 30, petPct: 30 }, lore: 'The pages turn by themselves at night.' },
  halo:       { name: 'Halo of Mercy', type: 'hat', tier: 4, a: { int: 12, mp: 50, healPct: 30 }, lore: 'A circlet of pure light.' },
  wolfpelt:   { name: 'Pelt of the Wolfmother', type: 'leather', tier: 4, a: { dex: 12, dodge: 6, crit: 4 }, lore: 'Still warm.' },
  frostfang:  { name: 'Frostfang', type: 'sword', tier: 5, a: { str: 18, crit: 6, freezeChance: 10 }, lore: 'Has a chance to freeze the enemy solid.' },
  frostbrand: { name: 'Frostbrand', type: 'axe', tier: 5, a: { str: 16, vit: 8, freezeChance: 8 }, lore: 'Forged from the heart of a glacier.' },
  gloopheart: { name: 'Heart of Gloop', type: 'ring', tier: 1, a: { vit: 8, hp: 40, healOnKill: 4 }, lore: 'Still wobbles. Still warm.' },
  lichstaff:  { name: "Morvath's Last Word", type: 'staff', tier: 3, a: { int: 14, dotPct: 25, spellPct: 15, mp: 40 }, lore: 'It whispers the names of the dead.' },
  pincerclaw: { name: 'Claw of Old Pincer', type: 'shield', tier: 3, a: { vit: 10, armor: 16, thorns: 25 }, lore: 'Snaps shut on anything that touches it.' },
  aegis:      { name: 'Aegis of Dawn', type: 'shield', tier: 5, a: { vit: 14, armor: 20, thorns: 20 }, lore: 'Reflects 20% of melee damage back at the attacker.' },
};

// ---------- helpers ----------
let uidN = Date.now() % 1e6;
const uid = () => `i${(uidN++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function parseBase(b) { const [type, t] = b.split(':'); return { type, tier: Number(t) }; }
export const isEquip = (s) => s && typeof s === 'object' && !!s.uid;
export const maxDur = (tier) => 40 + tier * 10;

export function itemInfo(item) {
  const { type, tier } = parseBase(item.b);
  const T = TYPES[type];
  const lg = item.lg && LEGENDARIES[item.lg];
  const name = lg ? lg.name : itemName(item, type, tier);
  return { type, tier, slot: T.slot, armorClass: T.armor, req: TIER_LEVEL[tier], name };
}

function itemName(item, type, tier) {
  const base = `${MAT[TYPES[type].mat][tier]} ${TYPES[type].name}`;
  const keys = Object.keys(item.a || {});
  if (!keys.length) return base;
  const suf = AFFIX[keys[0]]?.suffix || '';
  if (keys.length === 1) return `${base} ${suf}`;
  return `${AFFIX[keys[1]]?.prefix || ''} ${base} ${suf}`.trim();
}

// All stats an item gives (base + affixes), scaled by rarity
export function itemStats(item) {
  if (item.d <= 0) return {};
  const { type, tier } = parseBase(item.b);
  const s = { ...baseStats(type, tier) };
  const boost = item.r === 'epic' ? 1.15 : item.r === 'legendary' ? 1.25 : item.r === 'rare' ? 1.07 : 1;
  for (const k of Object.keys(s)) s[k] = Array.isArray(s[k]) ? s[k].map((v) => Math.round(v * boost)) : Math.round(s[k] * boost);
  for (const [k, v] of Object.entries(item.a || {})) s[k] = (s[k] || 0) + v;
  return s;
}

export function itemValue(item) {
  const { tier } = parseBase(item.b);
  return Math.round(8 * Math.pow(tier + 1, 2.1) * RARITY_VALUE[item.r]);
}

export function canEquip(cls, item) {
  const C = CLASSES[cls];
  const { type, slot, armorClass } = itemInfo(item);
  if (slot === 'weapon') return C.weapons.includes(type);
  if (slot === 'offhand') return C.offhands.includes(type);
  if (slot === 'head' || slot === 'chest') return armorClass === 'any' || C.armor.includes(armorClass);
  return true;
}

export function makeItem(type, tier, rarity = 'common', ilvl) {
  const L = ilvl ?? TIER_LEVEL[tier];
  const item = { uid: uid(), b: `${type}:${tier}`, r: rarity, a: {}, d: maxDur(tier) };
  const n = { common: 0, uncommon: 1, rare: 2, epic: 3 }[rarity] || 0;
  const slot = TYPES[type].slot;
  const pool = Object.keys(AFFIX).filter((k) => !AFFIX[k].slots || AFFIX[k].slots.includes(slot));
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const max = AFFIX[k].roll(L) * (rarity === 'epic' ? 1.2 : 1);
    item.a[k] = Math.max(1, Math.round(max * (0.6 + Math.random() * 0.4)));
  }
  if (type === 'ring' && n === 0) item.a[pick(['str', 'dex', 'int', 'vit'])] = Math.max(1, Math.round(AFFIX.str.roll(L) * 0.7));
  return item;
}

export function makeLegendary(key) {
  const L = LEGENDARIES[key];
  return { uid: uid(), b: `${L.type}:${L.tier}`, r: 'legendary', a: { ...L.a }, d: maxDur(L.tier), lg: key };
}

// Pick a type that fits the class (or any type)
export function typeFor(cls, slot) {
  const C = CLASSES[cls];
  const opts = {
    weapon: C.weapons, offhand: C.offhands, ring: ['ring'],
    head: C.armor.map((a) => ({ plate: 'helm', leather: 'hood', cloth: 'hat' }[a])),
    chest: C.armor.map((a) => ({ plate: 'plate', leather: 'leather', cloth: 'cloth' }[a])),
  }[slot];
  return pick(opts);
}
const ALL_TYPES = Object.keys(TYPES).filter((t) => t !== 'crown');

export function rollRarity(weights) {
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return RARITIES[i]; }
  return 'common';
}

// A random piece of equipment for an item level. Half of all drops fit the killer's class.
export function randomDrop(ilvl, weights, cls, opts = {}) {
  let tier = 0;
  for (let t = 0; t < TIER_LEVEL.length; t++) if (TIER_LEVEL[t] <= ilvl + 1) tier = t;
  if (tier > 0 && Math.random() < 0.3) tier--;
  if (opts.tierUp && tier < TIER_LEVEL.length - 1) tier++;
  const slot = opts.slot || pick(['weapon', 'weapon', 'offhand', 'head', 'chest', 'chest', 'ring']);
  const type = cls && Math.random() < 0.5 ? typeFor(cls, slot) : pick(ALL_TYPES.filter((t) => TYPES[t].slot === slot));
  return makeItem(type, tier, rollRarity(weights), ilvl);
}

// What the client needs to show an item (tooltip, icon)
export function describe(item) {
  if (!item) return null;
  if (!isEquip(item)) {
    const g = GOODS[item.k];
    return { k: item.k, n: item.n, name: g?.name || item.k, desc: g?.desc, mat: g?.mat, value: Math.floor((g?.price || 2) / 2) };
  }
  const info = itemInfo(item);
  const classes = Object.entries(CLASSES).filter(([c]) => canEquip(c, item)).map(([, C]) => C.name);
  return {
    uid: item.uid, b: item.b, r: item.r, name: info.name, type: info.type, slot: info.slot, tier: info.tier, req: info.req,
    stats: itemStats({ ...item, d: 1 }), affixes: Object.keys(item.a || {}), d: item.d, maxD: maxDur(info.tier),
    value: Math.floor(itemValue(item) / 3), classes: classes.length === 6 ? null : classes,
    lore: item.lg ? LEGENDARIES[item.lg].lore : null, lg: item.lg || null,
  };
}
