// Game data: monsters, items, shops and quests.
export const MONSTERS = {
  // Meadows
  slime:      { name: 'Green Slime',    hp: 14,   atk: 3,  def: 0,  xp: 5,    gold: [1, 4],     moveEvery: 8, aggro: 3, respawn: 15 },
  // Whispering Woods
  wolf:       { name: 'Grey Wolf',      hp: 28,   atk: 6,  def: 1,  xp: 12,   gold: [2, 8],     moveEvery: 4, aggro: 6, respawn: 20 },
  bandit:     { name: 'Woods Bandit',   hp: 45,   atk: 9,  def: 3,  xp: 22,   gold: [8, 18],    moveEvery: 4, aggro: 6, respawn: 25, drop: ['saber', 0.04] },
  // Old ruins and Bone Hollow
  skeleton:   { name: 'Skeleton',       hp: 55,   atk: 12, def: 4,  xp: 30,   gold: [8, 20],    moveEvery: 5, aggro: 6, respawn: 30 },
  bat:        { name: 'Cave Bat',       hp: 22,   atk: 7,  def: 1,  xp: 14,   gold: [3, 9],     moveEvery: 3, aggro: 7, respawn: 20 },
  boneking:   { name: 'The Bone King',  hp: 400,  atk: 22, def: 8,  xp: 400,  gold: [150, 300], moveEvery: 4, aggro: 8, respawn: 180, boss: true, drop: ['runeblade', 1] },
  // Saltmere coast
  crab:       { name: 'Shore Crab',     hp: 40,   atk: 10, def: 6,  xp: 20,   gold: [5, 14],    moveEvery: 6, aggro: 4, respawn: 20 },
  // Mirelands
  toad:       { name: 'Bog Toad',       hp: 60,   atk: 14, def: 4,  xp: 34,   gold: [8, 22],    moveEvery: 6, aggro: 5, respawn: 25 },
  zombie:     { name: 'Crypt Ghoul',    hp: 90,   atk: 18, def: 6,  xp: 55,   gold: [15, 35],   moveEvery: 6, aggro: 7, respawn: 30, drop: ['scalemail', 0.02] },
  drowned:    { name: 'The Drowned Lord', hp: 900, atk: 32, def: 12, xp: 1200, gold: [400, 700], moveEvery: 4, aggro: 9, respawn: 300, boss: true, drop: ['tidecaller', 1] },
  // Frostpeak
  icewolf:    { name: 'Frost Wolf',     hp: 110,  atk: 22, def: 8,  xp: 70,   gold: [15, 40],   moveEvery: 3, aggro: 7, respawn: 25 },
  yeti:       { name: 'Yeti',           hp: 180,  atk: 28, def: 10, xp: 110,  gold: [25, 60],   moveEvery: 5, aggro: 6, respawn: 35, drop: ['furcoat', 0.05] },
  frostjaw:   { name: 'Frostjaw',       hp: 1600, atk: 42, def: 16, xp: 2500, gold: [800, 1200], moveEvery: 4, aggro: 9, respawn: 420, boss: true, drop: ['frostbrand', 1] },
};

export const ITEMS = {
  potion:     { name: 'Healing Potion', type: 'consumable', heal: 30,  price: 10 },
  bigpotion:  { name: 'Greater Potion', type: 'consumable', heal: 90,  price: 40 },
  elixir:     { name: 'Troll Elixir',   type: 'consumable', heal: 250, price: 120 },
  stick:      { name: 'Wooden Stick',   type: 'weapon', atk: 1,  price: 0 },
  dagger:     { name: 'Dagger',         type: 'weapon', atk: 3,  price: 25 },
  ironsword:  { name: 'Iron Sword',     type: 'weapon', atk: 6,  price: 80 },
  saber:      { name: 'Bandit Saber',   type: 'weapon', atk: 9,  price: 160 },
  steelaxe:   { name: 'Steel Axe',      type: 'weapon', atk: 11, price: 260 },
  cutlass:    { name: 'Sea Cutlass',    type: 'weapon', atk: 15, price: 600 },
  runeblade:  { name: 'Runeblade',      type: 'weapon', atk: 19, price: 900 },
  tidecaller: { name: 'Tidecaller',     type: 'weapon', atk: 27, price: 2400 },
  frostbrand: { name: 'Frostbrand',     type: 'weapon', atk: 36, price: 4000 },
  cloth:      { name: 'Cloth Tunic',    type: 'armor', def: 0,  price: 0 },
  leather:    { name: 'Leather Armor',  type: 'armor', def: 2,  price: 40 },
  chain:      { name: 'Chainmail',      type: 'armor', def: 5,  price: 180 },
  furcoat:    { name: 'Yeti Fur Coat',  type: 'armor', def: 8,  price: 450 },
  plate:      { name: 'Plate Armor',    type: 'armor', def: 9,  price: 600 },
  scalemail:  { name: 'Drowned Scale',  type: 'armor', def: 14, price: 1800 },
};

export const SHOPS = {
  general: ['potion', 'bigpotion'],
  smith: ['dagger', 'ironsword', 'steelaxe', 'leather', 'chain'],
  harbor: ['potion', 'bigpotion', 'elixir', 'cutlass', 'plate'],
  camp: ['bigpotion', 'elixir', 'furcoat'],
};

export const xpForLevel = (lvl) => Math.floor(20 * Math.pow(lvl, 1.6));

// Quests. type 'kill' counts monster kills, 'talk' completes by speaking to an NPC.
export const QUESTS = [
  { id: 'slimes', title: 'Slime Trouble', giver: 'npc_vakt', level: 1, type: 'kill', target: 'slime', count: 6,
    text: 'Slimes keep oozing into the fields south of town. Squash six of them and I will make it worth your while.',
    done: 'Ha! The farmers will sleep easier tonight.', rewards: { xp: 40, gold: 20, items: { potion: 2 } } },
  { id: 'letter', title: 'A Letter for Saltmere', giver: 'npc_alva', turnin: 'npc_nils', level: 1, type: 'talk',
    text: 'Can you bring this letter to my uncle Nils in Saltmere? Follow the road east until you smell the sea!',
    done: 'A letter from little Alva? Thank you, traveller. Here, take this for your trouble.', rewards: { xp: 60, gold: 30 } },
  { id: 'wolves', title: 'Wolves at the Door', giver: 'npc_tove', level: 2, type: 'kill', target: 'wolf', count: 6,
    text: 'Wolves from the Whispering Woods took two of my sheep! Please thin the pack north of town.',
    done: 'Thank you! Take this, it belonged to my late husband.', rewards: { xp: 90, gold: 40, items: { leather: 1 } } },
  { id: 'bandits', title: 'Bandit Steel', giver: 'npc_smed', level: 4, requires: 'wolves', type: 'kill', target: 'bandit', count: 6,
    text: 'Bandits in the Whispering Woods ambush my iron deliveries. Teach them a lesson and I will forge you a proper blade.',
    done: 'That will keep them off the road. As promised, a sword worthy of you.', rewards: { xp: 180, gold: 60, items: { ironsword: 1 } } },
  { id: 'ruins', title: 'Rest for the Dead', giver: 'npc_harald', level: 5, type: 'kill', target: 'skeleton', count: 8,
    text: 'The old ruins to the west were my village once. The dead walk there now. Put eight of them to rest.',
    done: 'Thank you. Perhaps my old friends can finally sleep.', rewards: { xp: 260, gold: 90, items: { bigpotion: 3 } } },
  { id: 'boneking', title: 'The Bone King', giver: 'npc_vakt', level: 8, requires: 'ruins', type: 'kill', target: 'boneking', count: 1,
    text: 'Deep in Bone Hollow, north of the woods, sits the Bone King. Bring him down and Meadowby will sing your name.',
    done: 'You did it! The whole town owes you a debt.', rewards: { xp: 600, gold: 300 } },
  { id: 'crabs', title: 'Snappy Crabs', giver: 'npc_nils', level: 6, requires: 'letter', type: 'kill', target: 'crab', count: 8,
    text: 'Shore crabs are cutting my nets to ribbons. Clear the beach south of the docks, would you?',
    done: 'My nets thank you. Here is some coin from the morning catch.', rewards: { xp: 320, gold: 150, items: { bigpotion: 2 } } },
  { id: 'toads', title: 'Bog Bother', giver: 'npc_hilda', level: 9, type: 'kill', target: 'toad', count: 8,
    text: 'Those bloated bog toads keep eating my herbs. Eight of them should do. Mind the fog, dearie.',
    done: 'Lovely. Take these elixirs, brewed from the very herbs you saved.', rewards: { xp: 500, gold: 160, items: { elixir: 2 } } },
  { id: 'crypt', title: 'The Sunken Crypt', giver: 'npc_hilda', level: 12, requires: 'toads', type: 'kill', target: 'zombie', count: 10,
    text: 'Something stirs in the Sunken Crypt deep in the bog. Ghouls crawl out at night. Go down and destroy ten.',
    done: 'You came back alive. That is more than most. But the true evil still sleeps below…', rewards: { xp: 900, gold: 250 } },
  { id: 'drowned', title: 'The Drowned Lord', giver: 'npc_hilda', level: 14, requires: 'crypt', type: 'kill', target: 'drowned', count: 1,
    text: 'The Drowned Lord rules the crypt. Slay him and the bog will be free at last.',
    done: 'The fog is already lifting. You are a true hero of the Wildmark.', rewards: { xp: 2000, gold: 800 } },
  { id: 'icewolves', title: 'Ice Fangs', giver: 'npc_eir', level: 12, type: 'kill', target: 'icewolf', count: 8,
    text: 'Frost wolves hunt the passes of Frostpeak. My camp is not safe while they prowl. Cull eight of them.',
    done: 'Good hunting. You have the makings of a ranger.', rewards: { xp: 1000, gold: 300, items: { elixir: 2 } } },
  { id: 'frostjaw', title: 'Frostjaw', giver: 'npc_eir', level: 16, requires: 'icewolves', type: 'kill', target: 'frostjaw', count: 1,
    text: 'An ancient yeti called Frostjaw lairs on the high glacier. No one has ever beaten it. Will you be the first?',
    done: 'Frostjaw… defeated? Songs will be sung of this day across the Wildmark!', rewards: { xp: 4000, gold: 1500 } },
];
