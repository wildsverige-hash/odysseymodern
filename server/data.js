// Game data: monsters, items, shops and quests.
// level: item level of drops. loot: chance to drop a piece of equipment.
// elite monsters drop better items, bosses always drop several and may drop legendaries.
export const MONSTERS = {
  // Meadows
  slime:      { name: 'Green Slime',    level: 1,  hp: 16,   atk: 4,  def: 0,  xp: 5,    gold: [1, 4],     moveEvery: 8, aggro: 3, respawn: 15, loot: 0.05 },
  // Whispering Woods
  wolf:       { name: 'Grey Wolf',      level: 4,  hp: 34,   atk: 7,  def: 2,  xp: 12,   gold: [2, 8],     moveEvery: 4, aggro: 6, respawn: 20, loot: 0.06 },
  bandit:     { name: 'Woods Bandit',   level: 7,  hp: 64,   atk: 10, def: 4,  xp: 24,   gold: [8, 18],    moveEvery: 4, aggro: 6, respawn: 25, loot: 0.12, elite: true },
  // Old ruins and Bone Hollow
  skeleton:   { name: 'Skeleton',       level: 10, hp: 85,   atk: 13, def: 6,  xp: 32,   gold: [8, 20],    moveEvery: 5, aggro: 6, respawn: 30, loot: 0.08 },
  bat:        { name: 'Cave Bat',       level: 6,  hp: 30,   atk: 8,  def: 1,  xp: 14,   gold: [3, 9],     moveEvery: 3, aggro: 7, respawn: 20, loot: 0.05 },
  boneking:   { name: 'The Bone King',  level: 15, hp: 1400, atk: 24, def: 10, xp: 500,  gold: [150, 300], moveEvery: 4, aggro: 8, respawn: 180, boss: true, legendaries: ['bonecrown', 'runeblade', 'shadowfang'] },
  // Saltmere coast
  crab:       { name: 'Shore Crab',     level: 8,  hp: 70,   atk: 11, def: 9,  xp: 22,   gold: [5, 14],    moveEvery: 6, aggro: 4, respawn: 20, loot: 0.07 },
  // Mirelands
  toad:       { name: 'Bog Toad',       level: 12, hp: 120,  atk: 15, def: 6,  xp: 38,   gold: [8, 22],    moveEvery: 6, aggro: 5, respawn: 25, loot: 0.08 },
  zombie:     { name: 'Crypt Ghoul',    level: 16, hp: 190,  atk: 19, def: 8,  xp: 60,   gold: [15, 35],   moveEvery: 6, aggro: 7, respawn: 30, loot: 0.14, elite: true },
  drowned:    { name: 'The Drowned Lord', level: 25, hp: 3200, atk: 34, def: 14, xp: 1500, gold: [400, 700], moveEvery: 4, aggro: 9, respawn: 300, boss: true, legendaries: ['tidecaller', 'drownedring', 'grimoire', 'halo', 'sunfire'] },
  // Frostpeak
  icewolf:    { name: 'Frost Wolf',     level: 20, hp: 230,  atk: 23, def: 10, xp: 80,   gold: [15, 40],   moveEvery: 3, aggro: 7, respawn: 25, loot: 0.08 },
  yeti:       { name: 'Yeti',           level: 24, hp: 380,  atk: 29, def: 12, xp: 130,  gold: [25, 60],   moveEvery: 5, aggro: 6, respawn: 35, loot: 0.15, elite: true },
  frostjaw:   { name: 'Frostjaw',       level: 32, hp: 5200, atk: 44, def: 18, xp: 3000, gold: [800, 1200], moveEvery: 4, aggro: 9, respawn: 420, boss: true, legendaries: ['frostfang', 'frostbrand', 'aegis', 'wolfpelt'] },
  // Summoned by necromancers
  minion:     { name: 'Risen Skeleton', level: 1,  hp: 60,   atk: 0,  def: 4,  xp: 0,    gold: [0, 0],     moveEvery: 3, aggro: 6, respawn: 0 },
};

// Shop stock: goods by key, or equipment as "<type>:<tier>" (sold as common items)
const gear = (tiers, types = ['sword', 'axe', 'mace', 'dagger', 'staff', 'scythe', 'shield', 'orb', 'tome', 'parry', 'helm', 'hood', 'hat', 'plate', 'leather', 'cloth']) =>
  tiers.flatMap((t) => types.map((ty) => `${ty}:${t}`));
export const SHOPS = {
  general: ['potion', 'bigpotion', 'manapot', 'bigmana', 'ring:0', 'ring:1'],
  smith: gear([0, 1]),
  harbor: ['potion', 'bigpotion', 'elixir', 'manapot', 'bigmana', ...gear([2])],
  camp: ['bigpotion', 'elixir', 'bigmana', 'ring:3', ...gear([3], ['helm', 'hood', 'hat', 'plate', 'leather', 'cloth'])],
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
    done: 'Thank you! Take this, it belonged to my late husband.', rewards: { xp: 90, gold: 40, gear: { slot: 'chest', tier: 1, rarity: 'uncommon' } } },
  { id: 'bandits', title: 'Bandit Steel', giver: 'npc_smed', level: 4, requires: 'wolves', type: 'kill', target: 'bandit', count: 6,
    text: 'Bandits in the Whispering Woods ambush my iron deliveries. Teach them a lesson and I will forge you a proper blade.',
    done: 'That will keep them off the road. As promised, a sword worthy of you.', rewards: { xp: 180, gold: 60, gear: { slot: 'weapon', tier: 1, rarity: 'rare' } } },
  { id: 'ruins', title: 'Rest for the Dead', giver: 'npc_harald', level: 5, type: 'kill', target: 'skeleton', count: 8,
    text: 'The old ruins to the west were my village once. The dead walk there now. Put eight of them to rest.',
    done: 'Thank you. Perhaps my old friends can finally sleep.', rewards: { xp: 260, gold: 90, items: { bigpotion: 3 } } },
  { id: 'boneking', title: 'The Bone King', giver: 'npc_vakt', level: 8, requires: 'ruins', type: 'kill', target: 'boneking', count: 1,
    text: 'Deep in Bone Hollow, north of the woods, sits the Bone King. Bring him down and Meadowby will sing your name.',
    done: 'You did it! The whole town owes you a debt.', rewards: { xp: 600, gold: 300, gear: { slot: 'offhand', tier: 2, rarity: 'rare' } } },
  { id: 'crabs', title: 'Snappy Crabs', giver: 'npc_nils', level: 6, requires: 'letter', type: 'kill', target: 'crab', count: 8,
    text: 'Shore crabs are cutting my nets to ribbons. Clear the beach south of the docks, would you?',
    done: 'My nets thank you. Here is some coin from the morning catch.', rewards: { xp: 320, gold: 150, items: { bigpotion: 2 } } },
  { id: 'toads', title: 'Bog Bother', giver: 'npc_hilda', level: 9, type: 'kill', target: 'toad', count: 8,
    text: 'Those bloated bog toads keep eating my herbs. Eight of them should do. Mind the fog, dearie.',
    done: 'Lovely. Take these elixirs, brewed from the very herbs you saved.', rewards: { xp: 500, gold: 160, items: { elixir: 2 } } },
  { id: 'crypt', title: 'The Sunken Crypt', giver: 'npc_hilda', level: 12, requires: 'toads', type: 'kill', target: 'zombie', count: 10,
    text: 'Something stirs in the Sunken Crypt deep in the bog. Ghouls crawl out at night. Go down and destroy ten.',
    done: 'You came back alive. That is more than most. But the true evil still sleeps below…', rewards: { xp: 900, gold: 250, gear: { slot: 'head', tier: 3, rarity: 'rare' } } },
  { id: 'drowned', title: 'The Drowned Lord', giver: 'npc_hilda', level: 14, requires: 'crypt', type: 'kill', target: 'drowned', count: 1,
    text: 'The Drowned Lord rules the crypt. Slay him and the bog will be free at last.',
    done: 'The fog is already lifting. You are a true hero of the Wildmark.', rewards: { xp: 2000, gold: 800, gear: { slot: 'weapon', tier: 4, rarity: 'epic' } } },
  { id: 'icewolves', title: 'Ice Fangs', giver: 'npc_eir', level: 12, type: 'kill', target: 'icewolf', count: 8,
    text: 'Frost wolves hunt the passes of Frostpeak. My camp is not safe while they prowl. Cull eight of them.',
    done: 'Good hunting. You have the makings of a ranger.', rewards: { xp: 1000, gold: 300, items: { elixir: 2 }, gear: { slot: 'ring', tier: 3, rarity: 'rare' } } },
  { id: 'frostjaw', title: 'Frostjaw', giver: 'npc_eir', level: 16, requires: 'icewolves', type: 'kill', target: 'frostjaw', count: 1,
    text: 'An ancient yeti called Frostjaw lairs on the high glacier. No one has ever beaten it. Will you be the first?',
    done: 'Frostjaw… defeated? Songs will be sung of this day across the Wildmark!', rewards: { xp: 4000, gold: 1500, gear: { slot: 'chest', tier: 5, rarity: 'epic' } } },
];
