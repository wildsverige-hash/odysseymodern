// Game data: monsters, items, shops and quests.
// level: item level of drops. loot: chance to drop a piece of equipment.
// elite monsters drop better items, bosses always drop several and may drop legendaries.
export const MONSTERS = {
  // Meadows
  slime:      { name: 'Green Slime',    level: 1,  hp: 16,   atk: 4,  def: 0,  xp: 5,    gold: [1, 4],     moveEvery: 8, aggro: 3, respawn: 15, loot: 0.05 },
  boar:       { name: 'Wild Boar',      level: 3,  hp: 28,   atk: 6,  def: 2,  xp: 9,    gold: [2, 6],     moveEvery: 5, aggro: 3, respawn: 18, loot: 0.05 },
  slimeking:  { name: 'King Gloop',     level: 8,  hp: 750,  atk: 14, def: 4,  xp: 260,  gold: [80, 160],  moveEvery: 6, aggro: 7, respawn: 150, boss: true, legendaries: ['gloopheart', 'bonecrown'], favor: ['ring', 'offhand'], trophy: 'gloopcore' },
  // Whispering Woods
  spider:     { name: 'Thicket Spider', level: 6,  hp: 48,   atk: 9,  def: 3,  xp: 17,   gold: [3, 10],    moveEvery: 3, aggro: 6, respawn: 20, loot: 0.06 },
  wolf:       { name: 'Grey Wolf',      level: 4,  hp: 34,   atk: 7,  def: 2,  xp: 12,   gold: [2, 8],     moveEvery: 4, aggro: 6, respawn: 20, loot: 0.06 },
  bandit:     { name: 'Woods Bandit',   level: 7,  hp: 64,   atk: 10, def: 4,  xp: 24,   gold: [8, 18],    moveEvery: 4, aggro: 6, respawn: 25, loot: 0.12, elite: true },
  // Old ruins and Bone Hollow
  skeleton:   { name: 'Skeleton',       level: 10, hp: 85,   atk: 13, def: 6,  xp: 32,   gold: [8, 20],    moveEvery: 5, aggro: 6, respawn: 30, loot: 0.08 },
  wraith:     { name: 'Restless Wraith', level: 13, hp: 130, atk: 17, def: 5,  xp: 46,   gold: [10, 26],   moveEvery: 4, aggro: 7, respawn: 30, loot: 0.09 },
  lich:       { name: 'Morvath the Lich', level: 18, hp: 2100, atk: 27, def: 11, xp: 900, gold: [250, 450], moveEvery: 5, aggro: 9, respawn: 240, boss: true, legendaries: ['lichstaff', 'grimoire', 'shadowfang'], favor: ['weapon', 'head'], trophy: 'phylactery' },
  bat:        { name: 'Cave Bat',       level: 6,  hp: 30,   atk: 8,  def: 1,  xp: 14,   gold: [3, 9],     moveEvery: 3, aggro: 7, respawn: 20, loot: 0.05 },
  boneking:   { name: 'The Bone King',  level: 15, hp: 1400, atk: 24, def: 10, xp: 500,  gold: [150, 300], moveEvery: 4, aggro: 8, respawn: 180, boss: true, legendaries: ['bonecrown', 'runeblade', 'shadowfang'], favor: ['weapon', 'head'], trophy: 'bonejaw' },
  // Saltmere coast
  crab:       { name: 'Shore Crab',     level: 8,  hp: 70,   atk: 11, def: 9,  xp: 22,   gold: [5, 14],    moveEvery: 6, aggro: 4, respawn: 20, loot: 0.07 },
  pirate:     { name: 'Wrecker Pirate', level: 11, hp: 110,  atk: 15, def: 7,  xp: 40,   gold: [12, 30],   moveEvery: 4, aggro: 6, respawn: 25, loot: 0.12, elite: true },
  crabking:   { name: 'Old Pincer',     level: 14, hp: 1700, atk: 22, def: 16, xp: 650,  gold: [200, 380], moveEvery: 6, aggro: 8, respawn: 200, boss: true, legendaries: ['pincerclaw', 'drownedring', 'tidecaller'], favor: ['offhand', 'chest'], trophy: 'pincertip' },
  // Mirelands
  wisp:       { name: 'Bog Wisp',       level: 15, hp: 140,  atk: 19, def: 4,  xp: 55,   gold: [10, 28],   moveEvery: 3, aggro: 7, respawn: 25, loot: 0.08 },
  toad:       { name: 'Bog Toad',       level: 12, hp: 120,  atk: 15, def: 6,  xp: 38,   gold: [8, 22],    moveEvery: 6, aggro: 5, respawn: 25, loot: 0.08 },
  zombie:     { name: 'Crypt Ghoul',    level: 16, hp: 190,  atk: 19, def: 8,  xp: 60,   gold: [15, 35],   moveEvery: 6, aggro: 7, respawn: 30, loot: 0.14, elite: true },
  drowned:    { name: 'The Drowned Lord', level: 25, hp: 3200, atk: 34, def: 14, xp: 1500, gold: [400, 700], moveEvery: 4, aggro: 9, respawn: 300, boss: true, legendaries: ['tidecaller', 'drownedring', 'grimoire', 'halo', 'sunfire'], favor: ['ring', 'chest'], trophy: 'drownedpearl' },
  // Frostpeak
  icewolf:    { name: 'Frost Wolf',     level: 20, hp: 230,  atk: 23, def: 10, xp: 80,   gold: [15, 40],   moveEvery: 3, aggro: 7, respawn: 25, loot: 0.08 },
  yeti:       { name: 'Yeti',           level: 24, hp: 380,  atk: 29, def: 12, xp: 130,  gold: [25, 60],   moveEvery: 5, aggro: 6, respawn: 35, loot: 0.15, elite: true },
  frostjaw:   { name: 'Frostjaw',       level: 32, hp: 5200, atk: 44, def: 18, xp: 3000, gold: [800, 1200], moveEvery: 4, aggro: 9, respawn: 420, boss: true, legendaries: ['frostfang', 'frostbrand', 'aegis', 'wolfpelt'], favor: ['weapon', 'chest'], trophy: 'frostfangt' },
  // Summoned by necromancers
  minion:     { name: 'Risen Skeleton', level: 1,  hp: 60,   atk: 0,  def: 4,  xp: 0,    gold: [0, 0],     moveEvery: 3, aggro: 6, respawn: 0 },
};

// Monster spells. Each is telegraphed on the ground before it lands, so you can step out of it.
// kind: slam (around the caster), target (on the target's tile, r = radius), line (len x width toward the target),
// rain (count spots around the target), summon (adds). power is a multiple of atk. delay is the warning time in ms.
const SPELLS = {
  bandit: [{ id: 'knives', name: 'Knife Throw', kind: 'target', r: 0, range: 5, delay: 750, power: 1.3, cd: 7, color: '#e8e8f0' }],
  skeleton: [{ id: 'bonetoss', name: 'Bone Toss', kind: 'target', r: 0, range: 5, delay: 800, power: 1.2, cd: 8, color: '#f0ead8' }],
  crab: [{ id: 'pinch', name: 'Crushing Pinch', kind: 'slam', r: 1, range: 1, delay: 900, power: 1.5, cd: 10, color: '#ff8060' }],
  toad: [{ id: 'spit', name: 'Acid Spit', kind: 'target', r: 0, range: 5, delay: 850, power: 0.8, dot: { kind: 'poison', power: 0.25, ticks: 4 }, cd: 7, color: '#9aff40' }],
  zombie: [{ id: 'graveslam', name: 'Grave Slam', kind: 'slam', r: 1, range: 1, delay: 950, power: 1.4, stun: 1, cd: 9, color: '#8aff9a' }],
  icewolf: [{ id: 'frostbreath', name: 'Frost Breath', kind: 'line', len: 3, width: 1, range: 3, delay: 800, power: 1.2, slow: 3, cd: 8, color: '#9ae0ff' }],
  yeti: [{ id: 'pound', name: 'Ground Pound', kind: 'slam', r: 1, range: 1, delay: 1000, power: 1.6, stun: 1.5, cd: 9, color: '#c8e8ff' }],
  boneking: [
    { id: 'bonestorm', name: 'Bone Storm', kind: 'slam', r: 2, range: 2, delay: 1200, power: 1.6, cd: 10, color: '#ff3060' },
    { id: 'bonespears', name: 'Bone Spears', kind: 'line', len: 6, width: 1, range: 6, delay: 900, power: 1.8, cd: 7, color: '#f0ead8' },
    { id: 'gravefire', name: 'Grave Fire', kind: 'rain', count: 7, r: 0, range: 7, delay: 1100, power: 1.3, cd: 11, color: '#c040ff' },
    { id: 'raisedead', name: 'Raise the Dead', kind: 'summon', summon: 'skeleton', count: 2, range: 8, delay: 1000, cd: 25, color: '#c8ffb0' },
  ],
  drowned: [
    { id: 'tidalwave', name: 'Tidal Wave', kind: 'line', len: 7, width: 3, range: 7, delay: 1200, power: 1.8, slow: 3, cd: 9, color: '#40c0ff' },
    { id: 'whirlpool', name: 'Whirlpool', kind: 'target', r: 1, range: 7, delay: 1200, power: 1.6, slow: 2, cd: 8, color: '#40ffd0' },
    { id: 'deeprain', name: 'Rain of the Deep', kind: 'rain', count: 9, r: 0, range: 8, delay: 1150, power: 1.3, cd: 12, color: '#3a8aff' },
    { id: 'calldeep', name: 'Call of the Deep', kind: 'summon', summon: 'zombie', count: 2, range: 9, delay: 1000, cd: 30, color: '#8aff9a' },
  ],
  frostjaw: [
    { id: 'avalanche', name: 'Avalanche', kind: 'rain', count: 11, r: 0, range: 8, delay: 1300, power: 1.6, cd: 10, color: '#e0f4ff' },
    { id: 'glacialslam', name: 'Glacial Slam', kind: 'slam', r: 2, range: 2, delay: 1300, power: 2.0, stun: 2, cd: 12, color: '#9ae0ff' },
    { id: 'blizzard', name: 'Blizzard Breath', kind: 'line', len: 5, width: 3, range: 5, delay: 1100, power: 1.5, slow: 4, cd: 8, color: '#c8f0ff' },
    { id: 'packcall', name: 'Call the Pack', kind: 'summon', summon: 'icewolf', count: 2, range: 9, delay: 1000, cd: 35, color: '#9ae0ff' },
  ],
};
Object.assign(SPELLS, {
  boar: [{ id: 'charge', name: 'Tusk Charge', kind: 'line', len: 3, width: 1, range: 3, delay: 850, power: 1.3, cd: 9, color: '#d89a60' }],
  spider: [{ id: 'web', name: 'Web Spit', kind: 'target', r: 0, range: 5, delay: 800, power: 0.6, slow: 3, cd: 9, color: '#e8e8e8' }],
  wraith: [{ id: 'wail', name: 'Chilling Wail', kind: 'slam', r: 1, range: 1, delay: 900, power: 1.3, slow: 2, cd: 8, color: '#a0c8ff' }],
  pirate: [{ id: 'powder', name: 'Powder Keg', kind: 'target', r: 1, range: 5, delay: 1100, power: 1.5, cd: 10, color: '#ff9030' }],
  wisp: [{ id: 'mirefire', name: 'Mire Fire', kind: 'target', r: 0, range: 6, delay: 750, power: 1.0, dot: { kind: 'burn', power: 0.25, ticks: 4 }, cd: 7, color: '#7dffb0' }],
  slimeking: [
    { id: 'belly', name: 'Belly Flop', kind: 'slam', r: 2, range: 2, delay: 1300, power: 1.6, stun: 1, cd: 10, color: '#7dff5a' },
    { id: 'goorain', name: 'Goo Rain', kind: 'rain', count: 6, r: 0, range: 7, delay: 1200, power: 1.2, slow: 2, cd: 10, color: '#9aff40' },
    { id: 'split', name: 'Split', kind: 'summon', summon: 'slime', count: 3, range: 8, delay: 900, cd: 20, color: '#5cd04a' },
  ],
  lich: [
    { id: 'soulbolt', name: 'Soul Lance', kind: 'line', len: 7, width: 1, range: 7, delay: 900, power: 1.8, cd: 6, color: '#b070ff' },
    { id: 'deathring', name: 'Ring of Death', kind: 'slam', r: 2, range: 2, delay: 1300, power: 1.8, cd: 11, color: '#c040ff' },
    { id: 'plaguerain', name: 'Plague Rain', kind: 'rain', count: 8, r: 0, range: 8, delay: 1200, power: 1.1, dot: { kind: 'poison', power: 0.3, ticks: 4 }, cd: 12, color: '#8aff60' },
    { id: 'wraiths', name: 'Call the Restless', kind: 'summon', summon: 'wraith', count: 2, range: 9, delay: 1000, cd: 28, color: '#a0c8ff' },
  ],
  crabking: [
    { id: 'shellslam', name: 'Shell Slam', kind: 'slam', r: 2, range: 2, delay: 1200, power: 1.7, stun: 1.5, cd: 10, color: '#ff7050' },
    { id: 'tidesurge', name: 'Tide Surge', kind: 'line', len: 6, width: 3, range: 6, delay: 1100, power: 1.5, slow: 3, cd: 9, color: '#40b0ff' },
    { id: 'clawsnap', name: 'Claw Snap', kind: 'target', r: 1, range: 5, delay: 1000, power: 1.6, cd: 7, color: '#ff5a3a' },
    { id: 'brood', name: 'Call the Brood', kind: 'summon', summon: 'crab', count: 2, range: 8, delay: 1000, cd: 25, color: '#ff8060' },
  ],
});
for (const [k, list] of Object.entries(SPELLS)) MONSTERS[k].spells = list;

// Shop stock: goods by key, or equipment as "<type>:<tier>" (sold as common items)
const gear = (tiers, types = ['sword', 'axe', 'mace', 'dagger', 'staff', 'scythe', 'shield', 'orb', 'tome', 'parry', 'helm', 'hood', 'hat', 'plate', 'leather', 'cloth']) =>
  tiers.flatMap((t) => types.map((ty) => `${ty}:${t}`));
export const SHOPS = {
  general: ['potion', 'bigpotion', 'manapot', 'bigmana', 'ring:0', 'ring:1'],
  smith: gear([0, 1]),
  harbor: ['potion', 'bigpotion', 'elixir', 'manapot', 'bigmana', ...gear([2])],
  lodge: ['potion', 'bigpotion', 'manapot', 'bigmana', ...gear([1], ['helm', 'hood', 'hat', 'plate', 'leather', 'cloth', 'shield', 'orb', 'tome', 'parry'])],
  outpost: ['bigpotion', 'bigmana', 'ring:2', ...gear([2], ['sword', 'axe', 'mace', 'dagger', 'staff', 'scythe', 'helm', 'hood', 'hat'])],
  mire: ['bigpotion', 'elixir', 'bigmana', ...gear([3], ['sword', 'axe', 'mace', 'dagger', 'staff', 'scythe', 'shield', 'orb', 'tome', 'parry'])],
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
  { id: 'gloop', title: 'The Slime King', giver: 'npc_vakt', level: 3, requires: 'slimes', type: 'kill', target: 'slimeking', count: 1,
    text: 'Those slimes come from somewhere. Farmers speak of a giant one in the southern meadows, wearing a crown! Deal with it.',
    done: 'A slime with a crown… what next? Well done, hero.', rewards: { xp: 320, gold: 120, gear: { slot: 'ring', tier: 1, rarity: 'rare' } } },
  { id: 'spiders', title: 'Webs in the Thicket', giver: 'npc_ranger', level: 4, type: 'kill', target: 'spider', count: 8,
    text: 'Spiders spin webs across every trail around the lodge. Clear out eight before they eat my supply runner.',
    done: 'The trails are clear again. Take these, you earned them.', rewards: { xp: 220, gold: 70, items: { bigpotion: 2 } } },
  { id: 'wraiths', title: 'The Restless', giver: 'npc_priest', level: 9, type: 'kill', target: 'wraith', count: 8,
    text: 'Wraiths drift through the ruins after dark, wailing for the living. Release eight of them.',
    done: 'Their wailing has grown quieter. Bless you.', rewards: { xp: 700, gold: 200, items: { bigpotion: 3 } } },
  { id: 'morvath', title: 'Morvath the Lich', giver: 'npc_priest', level: 12, requires: 'wraiths', type: 'kill', target: 'lich', count: 1,
    text: 'The dead do not rise by themselves. Morvath, a lich, works his magic from the old chapel in the far west of the ruins. End him.',
    done: 'Morvath is dust. The ruins can finally rest.', rewards: { xp: 1600, gold: 600, gear: { slot: 'head', tier: 3, rarity: 'epic' } } },
  { id: 'pirates', title: 'Wreckers', giver: 'npc_maren', level: 8, type: 'kill', target: 'pirate', count: 8,
    text: 'Pirates have made camp on the northern shore and they lure ships onto the rocks. Sink eight of them.',
    done: 'Fewer pirates, more trade. Here is your share.', rewards: { xp: 520, gold: 220, items: { elixir: 1 } } },
  { id: 'pincer', title: 'Old Pincer', giver: 'npc_nils', level: 10, requires: 'crabs', type: 'kill', target: 'crabking', count: 1,
    text: 'There is a crab out on the southern sandbar as big as a boat. The old fishers call it Old Pincer. Will you face it?',
    done: 'Old Pincer is gone? I will tell this one for the rest of my life!', rewards: { xp: 1200, gold: 450, gear: { slot: 'offhand', tier: 3, rarity: 'epic' } } },
  { id: 'wisps', title: 'Lights in the Fog', giver: 'npc_bogwarden', level: 11, type: 'kill', target: 'wisp', count: 8,
    text: 'Those lights in the fog are no lanterns. Bog wisps lure travellers into the murk. Snuff out eight.',
    done: 'The fog feels a little less hungry. Thank you.', rewards: { xp: 900, gold: 260, items: { elixir: 2 } } },
];
