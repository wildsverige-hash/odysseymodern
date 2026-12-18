// Gathering and crafting skills: woodcutting, mining, fishing and cooking.
import { T } from './world.js';

export const SKILLS = {
  woodcutting: { name: 'Woodcutting', verb: 'chop', desc: 'Chop trees for logs. Different trees grow in each region.' },
  mining: { name: 'Mining', verb: 'mine', desc: 'Mine rocks for ore and the odd gem. Richer ore lies further from town.' },
  fishing: { name: 'Fishing', verb: 'fish', desc: 'Fish in rivers, lakes, the sea and the swamp.' },
  cooking: { name: 'Cooking', verb: 'cook', desc: 'Cook raw fish at a campfire. Cooked fish heals you.' },
};
export const SKILL_MAX = 50;
// Total xp needed to reach a level
export const skillXpAt = (lv) => Math.floor(25 * Math.pow(lv - 1, 1.75));
export function skillLevel(xp) {
  let lv = 1;
  while (lv < SKILL_MAX && xp >= skillXpAt(lv + 1)) lv++;
  return lv;
}

// Trees: tile -> what it gives
export const TREES = {
  [T.TREE]: { item: 'log', lvl: 1, xp: 14 },
  [T.DEAD_TREE]: { item: 'oldlog', lvl: 8, xp: 30 },
  [T.PALM]: { item: 'palmlog', lvl: 15, xp: 48 },
  [T.SWAMP_TREE]: { item: 'boglog', lvl: 22, xp: 70 },
  [T.SNOW_TREE]: { item: 'frostlog', lvl: 30, xp: 100 },
};
// Rocks: ore depends on the region the rock is in
export const ORES = {
  copper: { item: 'copper', lvl: 1, xp: 14 },
  iron: { item: 'iron', lvl: 10, xp: 32 },
  silver: { item: 'silver', lvl: 18, xp: 55 },
  gold: { item: 'goldore', lvl: 25, xp: 80 },
  mithril: { item: 'mithril', lvl: 32, xp: 115 },
};
const ORE_BY_BIOME = { m: 'copper', w: 'iron', r: 'iron', c: 'silver', x: 'silver', s: 'mithril' };
export function oreAt(map, x, y) {
  if (map.id === 'cave') return (x * 7 + y * 13) % 5 === 0 ? 'gold' : 'iron';
  if (map.id === 'crypt') return 'silver';
  const b = map.biomeGrid ? map.biomeGrid[y * map.w + x] : 'm';
  if ((x * 31 + y * 17) % 23 === 0) return 'gold';
  return ORE_BY_BIOME[b] || 'copper';
}
// Fishing: catch depends on the water
export const FISH = {
  trout: { item: 'trout', lvl: 1, xp: 15 },
  mackerel: { item: 'mackerel', lvl: 10, xp: 34 },
  eel: { item: 'eel', lvl: 20, xp: 60 },
  icefish: { item: 'icefish', lvl: 30, xp: 95 },
};
export function fishAt(map, x, y) {
  const t = map.tiles[y * map.w + x];
  if (t === T.MURK) return 'eel';
  const b = map.biomeGrid ? map.biomeGrid[y * map.w + x] : 'm';
  if (b === 's' || t === T.ICE) return 'icefish';
  if (b === 'x') return 'eel';
  if (b === 'c' || x > 140) return 'mackerel';
  return 'trout';
}
// Cooking: raw -> cooked
export const RECIPES = {
  trout: { out: 'ctrout', lvl: 1, xp: 16 },
  mackerel: { out: 'cmackerel', lvl: 10, xp: 36 },
  eel: { out: 'ceel', lvl: 20, xp: 62 },
  icefish: { out: 'cicefish', lvl: 30, xp: 96 },
};
export const STUMP_OF = { [T.TREE]: T.STUMP, [T.DEAD_TREE]: T.STUMP, [T.PALM]: T.STUMP, [T.SWAMP_TREE]: T.STUMP, [T.SNOW_TREE]: T.STUMP };
export const REGROW_MS = 120000;

// Time between attempts and chance of success
export const actionMs = (lv) => Math.max(1100, 2400 - lv * 25);
export const successChance = (lv, req) => Math.max(0.25, Math.min(0.92, 0.5 + (lv - req) * 0.035));
export const burnChance = (lv, req) => Math.max(0.02, 0.45 - (lv - req) * 0.04);
