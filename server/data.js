// Game data: monsters, items and shops.
export const MONSTERS = {
  slime:    { name: 'Green Slime', hp: 14,  atk: 3,  def: 0, xp: 5,   gold: [1, 4],    moveEvery: 8, aggro: 3, respawn: 15 },
  wolf:     { name: 'Grey Wolf',   hp: 28,  atk: 6,  def: 1, xp: 12,  gold: [2, 8],    moveEvery: 4, aggro: 6, respawn: 20 },
  bat:      { name: 'Cave Bat', hp: 22, atk: 7, def: 1, xp: 14, gold: [3, 9], moveEvery: 3, aggro: 7, respawn: 20 },
  skeleton: { name: 'Skeleton',  hp: 55,  atk: 12, def: 4, xp: 30,  gold: [8, 20],   moveEvery: 5, aggro: 6, respawn: 30 },
  boneking: { name: 'The Bone King',  hp: 400, atk: 22, def: 8, xp: 400, gold: [150, 300], moveEvery: 4, aggro: 8, respawn: 180, boss: true },
};

export const ITEMS = {
  potion:    { name: 'Healing Potion',       type: 'consumable', heal: 30,  price: 10 },
  bigpotion: { name: 'Greater Potion',  type: 'consumable', heal: 90,  price: 40 },
  stick:     { name: 'Wooden Stick',        type: 'weapon', atk: 1,  price: 0 },
  dagger:    { name: 'Dagger',            type: 'weapon', atk: 3,  price: 25 },
  ironsword: { name: 'Iron Sword',       type: 'weapon', atk: 6,  price: 80 },
  steelaxe:  { name: 'Steel Axe',         type: 'weapon', atk: 11, price: 260 },
  runeblade: { name: 'Runeblade',       type: 'weapon', atk: 19, price: 900 },
  cloth:     { name: 'Cloth Tunic',       type: 'armor', def: 0, price: 0 },
  leather:   { name: 'Leather Armor',   type: 'armor', def: 2, price: 40 },
  chain:     { name: 'Chainmail',      type: 'armor', def: 5, price: 180 },
  plate:     { name: 'Plate Armor',    type: 'armor', def: 9, price: 600 },
};

export const SHOPS = {
  general: ['potion', 'bigpotion'],
  smith: ['dagger', 'ironsword', 'steelaxe', 'runeblade', 'leather', 'chain', 'plate'],
};

export const xpForLevel = (lvl) => Math.floor(20 * Math.pow(lvl, 1.6));
