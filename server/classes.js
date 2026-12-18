// Classes, spells and talent trees.
//
// Talent effects use a small vocabulary that the server understands:
//   hpPct, mpPct, enPct, defPct, dmgPct, meleePct, spellPct, healPct, dotPct, petPct, petHp
//   critPct, critDmg, dodge, lifesteal, thorns, execute, shatter, cdr, mpRegen, enRegen
//   str, dex, int, vit, healOnKill, enOnKill, manaOnKill, manaOnHit, cheatDeath,
//   burnChance, poisonChance, bleed, cleaveHit
//   <spell>_dmg (%), <spell>_cd (s), <spell>_cost (%), <spell>_dur (s), <spell>_range, <spell>_stun (s)
//   spell: '<id>' unlocks an extra spell

export const CLASSES = {
  knight: {
    name: 'Knight', color: '#c8d0dc', primary: 'str', res: 'en',
    desc: 'A heavily armoured warrior. Hard to kill, protects allies and fights with sword and shield.',
    base: { str: 12, dex: 6, int: 3, vit: 12 }, grow: { str: 2, dex: 1, int: 0.3, vit: 2 },
    hp: 70, hpLv: 13, mp: 20, mpLv: 1,
    weapons: ['sword', 'axe', 'mace'], offhands: ['shield'], armor: ['plate', 'leather', 'cloth'],
    starter: { weapon: 'sword', offhand: 'shield', chest: 'plate' },
    role: 'Tank · Melee', difficulty: 1,
  },
  mage: {
    name: 'Mage', color: '#7ab8ff', primary: 'int', res: 'mp',
    desc: 'A master of fire, frost and arcane power. Fragile, but deals huge damage from range.',
    base: { str: 3, dex: 6, int: 15, vit: 6 }, grow: { str: 0.3, dex: 0.8, int: 2.6, vit: 1 },
    hp: 45, hpLv: 7, mp: 80, mpLv: 8,
    weapons: ['staff'], offhands: ['orb'], armor: ['cloth'],
    starter: { weapon: 'staff', offhand: 'orb', chest: 'cloth' },
    role: 'Ranged · Burst damage', difficulty: 2,
  },
  crusader: {
    name: 'Crusader', color: '#ffd86b', primary: 'str', res: 'mp',
    desc: 'A holy warrior. Strikes with a blessed weapon, heals with every blow and wears heavy armour.',
    base: { str: 10, dex: 5, int: 8, vit: 10 }, grow: { str: 1.8, dex: 0.7, int: 1.2, vit: 1.6 },
    hp: 62, hpLv: 11, mp: 50, mpLv: 4,
    weapons: ['sword', 'mace'], offhands: ['shield', 'tome'], armor: ['plate', 'leather', 'cloth'],
    starter: { weapon: 'mace', offhand: 'shield', chest: 'plate' },
    role: 'Hybrid · Melee & holy magic', difficulty: 2,
  },
  necromancer: {
    name: 'Necromancer', color: '#9dff8a', primary: 'int', res: 'mp',
    desc: 'Commands the dead. Curses enemies, drains their life and raises skeletons to fight for you.',
    base: { str: 4, dex: 5, int: 14, vit: 8 }, grow: { str: 0.4, dex: 0.7, int: 2.4, vit: 1.3 },
    hp: 50, hpLv: 8, mp: 75, mpLv: 7,
    weapons: ['staff', 'scythe'], offhands: ['orb'], armor: ['cloth'],
    starter: { weapon: 'scythe', offhand: 'orb', chest: 'cloth' },
    role: 'Ranged · Damage over time & minions', difficulty: 3,
  },
  rogue: {
    name: 'Rogue', color: '#ff8a8a', primary: 'dex', res: 'en',
    desc: 'Quick and deadly. Lands brutal critical hits, poisons foes and vanishes into the shadows.',
    base: { str: 7, dex: 14, int: 4, vit: 8 }, grow: { str: 1, dex: 2.6, int: 0.4, vit: 1.3 },
    hp: 55, hpLv: 9, mp: 20, mpLv: 1,
    weapons: ['dagger', 'sword'], offhands: ['parry'], armor: ['leather', 'cloth'],
    starter: { weapon: 'dagger', offhand: 'parry', chest: 'leather' },
    role: 'Melee · Critical hits', difficulty: 3,
  },
  cleric: {
    name: 'Cleric', color: '#fff2c0', primary: 'int', res: 'mp',
    desc: 'A healer blessed by the light. Keeps allies alive and smites the wicked with holy fire.',
    base: { str: 6, dex: 5, int: 12, vit: 10 }, grow: { str: 0.8, dex: 0.6, int: 2, vit: 1.6 },
    hp: 58, hpLv: 10, mp: 70, mpLv: 6,
    weapons: ['mace', 'staff'], offhands: ['shield', 'tome'], armor: ['leather', 'cloth'],
    starter: { weapon: 'mace', offhand: 'tome', chest: 'cloth' },
    role: 'Healer · Support', difficulty: 1,
  },
};

// kind: melee | cleave | bolt | aoeSelf | aoeTarget | buff | heal | blink | step | summon | debuff
export const SPELLS = {
  // ----- Knight -----
  cleave:      { cls: 'knight', lvl: 1, name: 'Cleave', res: 'en', cost: 15, cd: 4, kind: 'cleave', power: 1.3, color: '#ffffff', desc: 'Strike every enemy around you for 130% weapon damage.' },
  shieldbash:  { cls: 'knight', lvl: 3, name: 'Shield Bash', res: 'en', cost: 20, cd: 8, kind: 'melee', power: 0.8, stun: 2, color: '#d0d8e8', desc: 'Bash the enemy in front of you for 80% weapon damage and stun it for 2 seconds.' },
  warcry:      { cls: 'knight', lvl: 6, name: 'War Cry', res: 'en', cost: 25, cd: 25, kind: 'buff', dur: 10, buff: { defPct: 30, dmgPct: 10 }, taunt: 5, color: '#ffb040', desc: 'Gain 30% armour and 10% damage for 10 seconds. Nearby enemies turn on you.' },
  secondwind:  { cls: 'knight', lvl: 10, name: 'Second Wind', res: 'en', cost: 30, cd: 40, kind: 'heal', self: true, pctHeal: 30, color: '#7dff9b', desc: 'Catch your breath and recover 30% of your health.' },
  unbreakable: { cls: 'knight', lvl: 1, ult: true, name: 'Unbreakable', res: 'en', cost: 40, cd: 75, kind: 'buff', dur: 6, buff: { dr: 70 }, color: '#ffe680', desc: 'Take 70% less damage for 6 seconds.' },
  // ----- Mage -----
  fireball:    { cls: 'mage', lvl: 1, name: 'Fireball', res: 'mp', cost: 8, cd: 1.2, kind: 'bolt', range: 7, power: 1.0, flat: 8, color: '#ff7020', desc: 'Hurl a ball of fire for 100% spell power.' },
  frostnova:   { cls: 'mage', lvl: 3, name: 'Frost Nova', res: 'mp', cost: 18, cd: 10, kind: 'aoeSelf', radius: 2, power: 0.6, slow: 4, color: '#9ae0ff', desc: 'Blast frost around you for 60% spell power and slow enemies for 4 seconds.' },
  blink:       { cls: 'mage', lvl: 6, name: 'Blink', res: 'mp', cost: 12, cd: 12, kind: 'blink', range: 4, color: '#c08aff', desc: 'Teleport up to 4 tiles forward.' },
  meteor:      { cls: 'mage', lvl: 10, name: 'Meteor', res: 'mp', cost: 35, cd: 18, kind: 'aoeTarget', range: 7, radius: 1, power: 2.2, flat: 20, color: '#ff4a10', desc: 'Call down a meteor that hits the target and everything next to it for 220% spell power.' },
  inferno:     { cls: 'mage', lvl: 1, ult: true, name: 'Inferno', res: 'mp', cost: 60, cd: 45, kind: 'aoeTarget', range: 7, radius: 2, power: 3.0, flat: 40, burn: 1, color: '#ff3000', desc: 'Engulf an area in flames for 300% spell power and set everything ablaze.' },
  arcanesurge: { cls: 'mage', lvl: 1, ult: true, name: 'Arcane Surge', res: 'mp', cost: 0, cd: 60, kind: 'buff', dur: 8, buff: { spellPct: 40, free: 1 }, color: '#d08aff', desc: 'For 8 seconds your spells cost nothing and deal 40% more damage.' },
  // ----- Crusader -----
  holystrike:  { cls: 'crusader', lvl: 1, name: 'Holy Strike', res: 'mp', cost: 6, cd: 3, kind: 'melee', power: 1.2, holy: 0.3, healPct: 25, color: '#ffe680', desc: 'A blessed strike for 120% weapon damage. Heals you for 25% of the damage dealt.' },
  judgement:   { cls: 'crusader', lvl: 3, name: 'Judgement', res: 'mp', cost: 12, cd: 8, kind: 'bolt', range: 5, power: 0.9, weapon: 0.5, stun: 1, color: '#fff0a0', desc: 'Judge an enemy from afar for 90% spell power plus half your weapon damage, stunning it for 1 second.' },
  consecrate:  { cls: 'crusader', lvl: 6, name: 'Consecrate', res: 'mp', cost: 20, cd: 14, kind: 'aoeSelf', radius: 2, power: 0.4, ticks: 3, color: '#ffd040', desc: 'Sanctify the ground around you, dealing 40% spell power every second for 3 seconds.' },
  divineshield:{ cls: 'crusader', lvl: 10, name: 'Divine Shield', res: 'mp', cost: 25, cd: 60, kind: 'buff', dur: 4, buff: { dr: 100 }, color: '#fff6c0', desc: 'Become immune to all damage for 4 seconds.' },
  wrath:       { cls: 'crusader', lvl: 1, ult: true, name: 'Avenging Wrath', res: 'mp', cost: 30, cd: 60, kind: 'buff', dur: 10, buff: { dmgPct: 40, lifesteal: 8 }, color: '#ffc020', desc: 'Deal 40% more damage and heal for 8% of all damage dealt for 10 seconds.' },
  // ----- Necromancer -----
  shadowbolt:  { cls: 'necromancer', lvl: 1, name: 'Shadow Bolt', res: 'mp', cost: 7, cd: 1.3, kind: 'bolt', range: 7, power: 0.95, flat: 7, color: '#9a4aff', desc: 'Fire a bolt of shadow for 95% spell power.' },
  curse:       { cls: 'necromancer', lvl: 3, name: 'Curse of Decay', res: 'mp', cost: 12, cd: 6, kind: 'debuff', range: 7, dot: { power: 0.35, ticks: 5 }, color: '#6aff4a', desc: 'Curse an enemy, dealing 35% spell power every second for 5 seconds.' },
  drainlife:   { cls: 'necromancer', lvl: 6, name: 'Drain Life', res: 'mp', cost: 15, cd: 8, kind: 'bolt', range: 5, power: 1.2, drain: 60, color: '#ff3060', desc: 'Drain an enemy for 120% spell power and heal yourself for 60% of it.' },
  raise:       { cls: 'necromancer', lvl: 10, name: 'Raise Skeleton', res: 'mp', cost: 30, cd: 30, kind: 'summon', count: 1, dur: 40, color: '#c8ffb0', desc: 'Raise a skeleton warrior that fights for you for 40 seconds.' },
  plague:      { cls: 'necromancer', lvl: 1, ult: true, name: 'Plague', res: 'mp', cost: 40, cd: 40, kind: 'aoeSelf', radius: 3, power: 0, dot: { power: 0.5, ticks: 6 }, color: '#7aff30', desc: 'Infect every enemy within 3 tiles, dealing 50% spell power every second for 6 seconds.' },
  army:        { cls: 'necromancer', lvl: 1, ult: true, name: 'Army of the Dead', res: 'mp', cost: 50, cd: 90, kind: 'summon', count: 3, dur: 20, color: '#e0ffd0', desc: 'Raise three skeletons for 20 seconds.' },
  // ----- Rogue -----
  backstab:    { cls: 'rogue', lvl: 1, name: 'Backstab', res: 'en', cost: 15, cd: 3, kind: 'melee', power: 1.6, critBonus: 30, color: '#ff6060', desc: 'A vicious stab for 160% weapon damage with 30% extra critical chance.' },
  poisonblade: { cls: 'rogue', lvl: 3, name: 'Poison Blade', res: 'en', cost: 20, cd: 10, kind: 'melee', power: 0.6, dot: { power: 0.45, ticks: 6, weaponBased: true }, color: '#8aff40', desc: 'Strike for 60% weapon damage and poison the target for 45% weapon damage every second for 6 seconds.' },
  shadowstep:  { cls: 'rogue', lvl: 6, name: 'Shadowstep', res: 'en', cost: 20, cd: 10, kind: 'step', range: 6, power: 1.0, color: '#8a6aff', desc: 'Step through the shadows next to your target and strike for 100% weapon damage.' },
  evasion:     { cls: 'rogue', lvl: 10, name: 'Evasion', res: 'en', cost: 30, cd: 35, kind: 'buff', dur: 6, buff: { dodge: 60 }, color: '#d0d0ff', desc: 'Dodge 60% of attacks for 6 seconds.' },
  deathmark:   { cls: 'rogue', lvl: 1, ult: true, name: 'Death Mark', res: 'en', cost: 35, cd: 45, kind: 'debuff', range: 6, vuln: 40, dur: 8, color: '#ff2040', desc: 'Mark an enemy for death. It takes 40% more damage from all sources for 8 seconds.' },
  // ----- Cleric -----
  smite:       { cls: 'cleric', lvl: 1, name: 'Smite', res: 'mp', cost: 7, cd: 1.4, kind: 'bolt', range: 6, power: 0.9, flat: 6, color: '#fff0a0', desc: 'Smite an enemy with holy light for 90% spell power.' },
  heal:        { cls: 'cleric', lvl: 3, name: 'Heal', res: 'mp', cost: 14, cd: 3, kind: 'heal', range: 6, power: 1.5, flat: 20, color: '#7dff9b', desc: 'Heal the most wounded ally near you (or yourself) for 150% spell power.' },
  renew:       { cls: 'cleric', lvl: 6, name: 'Renew', res: 'mp', cost: 16, cd: 8, kind: 'heal', range: 6, hot: { power: 0.4, ticks: 5 }, color: '#b0ffc0', desc: 'Heal the most wounded ally for 40% spell power every second for 5 seconds.' },
  holynova:    { cls: 'cleric', lvl: 10, name: 'Holy Nova', res: 'mp', cost: 28, cd: 14, kind: 'aoeSelf', radius: 3, power: 0.8, healAllies: 0.8, color: '#fff6c0', desc: 'Burst with light: deal 80% spell power to enemies and heal allies for 80% within 3 tiles.' },
  hymn:        { cls: 'cleric', lvl: 1, ult: true, name: 'Divine Hymn', res: 'mp', cost: 45, cd: 75, kind: 'aoeSelf', radius: 6, power: 0, hotAllies: { pct: 10, ticks: 5 }, color: '#ffffff', desc: 'Sing a hymn that heals every ally within 6 tiles for 10% of their health every second for 5 seconds.' },
};

const T = (id, name, tier, max, desc, fx) => ({ id, name, tier, max, desc, fx });
// Points that must be spent in the tree before each tier unlocks
export const TIER_REQ = [0, 3, 6, 10];

export const TALENTS = {
  knight: [
    { name: 'Protection', talents: [
      T('k_tough', 'Toughness', 0, 5, '+4% maximum health per rank.', { hpPct: 4 }),
      T('k_plate', 'Plate Mastery', 1, 3, '+6% armour per rank.', { defPct: 6 }),
      T('k_wall', 'Shield Wall', 1, 3, 'Shield Bash stuns 0.5s longer and recharges 1.5s faster per rank.', { shieldbash_dur: 0.5, shieldbash_cd: 1.5 }),
      T('k_thorns', 'Spiked Armour', 2, 5, 'Reflect 4% of melee damage taken per rank.', { thorns: 4 }),
      T('k_unbreak', 'Unbreakable', 3, 1, 'Learn Unbreakable: take 70% less damage for 6 seconds.', { spell: 'unbreakable' }),
    ] },
    { name: 'Arms', talents: [
      T('k_weapon', 'Weapon Training', 0, 5, '+3% melee damage per rank.', { meleePct: 3 }),
      T('k_wounds', 'Deep Wounds', 1, 3, 'Critical hits make the target bleed for 20% of the hit over 4 seconds per rank.', { bleed: 20 }),
      T('k_sweep', 'Sweeping Strikes', 1, 3, 'Cleave deals 15% more damage per rank.', { cleave_dmg: 15 }),
      T('k_exec', 'Executioner', 2, 5, '+6% damage against enemies below 30% health per rank.', { execute: 6 }),
      T('k_blood', 'Bloodlust', 3, 1, 'Killing an enemy restores 8% health and 15 energy.', { healOnKill: 8, enOnKill: 15 }),
    ] },
    { name: 'Valor', talents: [
      T('k_vigor', 'Vigor', 0, 5, '+5% maximum energy and +4% energy regeneration per rank.', { enPct: 5, enRegen: 4 }),
      T('k_cry', 'Battle Shout', 1, 3, 'War Cry lasts 2s longer and recharges 3s faster per rank.', { warcry_dur: 2, warcry_cd: 3 }),
      T('k_wind', 'Iron Lungs', 1, 3, 'Second Wind heals 20% more per rank.', { secondwind_dmg: 20 }),
      T('k_command', 'Commander', 2, 5, '+2% critical chance per rank.', { critPct: 2 }),
      T('k_avatar', 'Avatar of War', 3, 1, '+10% damage and +10% armour.', { dmgPct: 10, defPct: 10 }),
    ] },
  ],
  mage: [
    { name: 'Fire', talents: [
      T('m_heat', 'Searing Heat', 0, 5, 'Fireball and Meteor deal 5% more damage per rank.', { fireball_dmg: 5, meteor_dmg: 5 }),
      T('m_ignite', 'Ignite', 1, 3, 'Fireball has a 15% chance per rank to set the target on fire.', { burnChance: 15 }),
      T('m_pyro', 'Pyromaniac', 1, 3, 'Fireball costs 10% less mana per rank.', { fireball_cost: 10 }),
      T('m_mass', 'Critical Mass', 2, 5, '+2% critical chance per rank.', { critPct: 2 }),
      T('m_inferno', 'Inferno', 3, 1, 'Learn Inferno: a huge firestorm for 300% spell power.', { spell: 'inferno' }),
    ] },
    { name: 'Frost', talents: [
      T('m_shards', 'Ice Shards', 0, 5, '+3% spell damage per rank.', { spellPct: 3 }),
      T('m_perma', 'Permafrost', 1, 3, 'Frost Nova slows 1s longer and recharges 1s faster per rank.', { frostnova_dur: 1, frostnova_cd: 1 }),
      T('m_barrier', 'Ice Barrier', 1, 3, '+8% armour and +4% health per rank.', { defPct: 8, hpPct: 4 }),
      T('m_shatter', 'Shatter', 2, 5, '+8% damage against slowed or stunned enemies per rank.', { shatter: 8 }),
      T('m_freeze', 'Deep Freeze', 3, 1, 'Frost Nova also freezes enemies solid for 2 seconds.', { frostnova_stun: 2 }),
    ] },
    { name: 'Arcane', talents: [
      T('m_mind', 'Arcane Mind', 0, 5, '+5% maximum mana per rank.', { mpPct: 5 }),
      T('m_clarity', 'Clarity', 1, 3, '+15% mana regeneration per rank.', { mpRegen: 15 }),
      T('m_blink', 'Improved Blink', 1, 3, 'Blink recharges 2s faster and reaches 1 tile further per rank.', { blink_cd: 2, blink_range: 1 }),
      T('m_weave', 'Spellweaving', 2, 5, 'All cooldowns are 3% shorter per rank.', { cdr: 3 }),
      T('m_surge', 'Arcane Surge', 3, 1, 'Learn Arcane Surge: free spells and +40% spell damage for 8 seconds.', { spell: 'arcanesurge' }),
    ] },
  ],
  crusader: [
    { name: 'Protection', talents: [
      T('c_armor', 'Blessed Armour', 0, 5, '+5% armour per rank.', { defPct: 5 }),
      T('c_grace', 'Light\'s Grace', 1, 3, 'Heal for 2% of all damage you deal per rank.', { lifesteal: 2 }),
      T('c_martyr', 'Martyr', 1, 3, 'Divine Shield recharges 8s faster per rank.', { divineshield_cd: 8 }),
      T('c_bastion', 'Bastion', 2, 5, '+3% maximum health per rank.', { hpPct: 3 }),
      T('c_angel', 'Guardian Angel', 3, 1, 'Once every 2 minutes, a killing blow instead leaves you at 30% health.', { cheatDeath: 30 }),
    ] },
    { name: 'Retribution', talents: [
      T('c_zeal', 'Zeal', 0, 5, '+3% melee damage per rank.', { meleePct: 3 }),
      T('c_judge', 'Judgement Day', 1, 3, 'Judgement deals 15% more damage and recharges 1s faster per rank.', { judgement_dmg: 15, judgement_cd: 1 }),
      T('c_hallow', 'Hallowed Ground', 1, 3, 'Consecrate deals 20% more damage per rank.', { consecrate_dmg: 20 }),
      T('c_fury', 'Righteous Fury', 2, 5, '+2% critical chance per rank.', { critPct: 2 }),
      T('c_wrath', 'Avenging Wrath', 3, 1, 'Learn Avenging Wrath: +40% damage and 8% life steal for 10 seconds.', { spell: 'wrath' }),
    ] },
    { name: 'Faith', talents: [
      T('c_devo', 'Devotion', 0, 5, '+5% maximum mana per rank.', { mpPct: 5 }),
      T('c_power', 'Holy Power', 1, 3, '+5% spell damage per rank.', { spellPct: 5 }),
      T('c_purity', 'Purity', 1, 3, '+10% healing per rank.', { healPct: 10 }),
      T('c_crusade', 'Crusade', 2, 5, '+2% damage per rank.', { dmgPct: 2 }),
      T('c_seal', 'Seal of Light', 3, 1, 'Your melee hits restore 2% of your maximum mana.', { manaOnHit: 2 }),
    ] },
  ],
  necromancer: [
    { name: 'Affliction', talents: [
      T('n_wither', 'Withering', 0, 5, 'Damage over time effects deal 6% more per rank.', { dotPct: 6 }),
      T('n_linger', 'Lingering Curse', 1, 3, 'Curse of Decay lasts 1s longer per rank.', { curse_dur: 1 }),
      T('n_contagion', 'Contagion', 1, 3, 'Curse of Decay costs 10% less mana per rank.', { curse_cost: 10 }),
      T('n_agony', 'Agony', 2, 5, '+3% spell damage per rank.', { spellPct: 3 }),
      T('n_plague', 'Plague', 3, 1, 'Learn Plague: infect every enemy within 3 tiles.', { spell: 'plague' }),
    ] },
    { name: 'Death', talents: [
      T('n_bone', 'Bone Armour', 0, 5, '+5% armour per rank.', { defPct: 5 }),
      T('n_pact', 'Grave Pact', 1, 3, 'Your skeletons deal 15% more damage per rank.', { petPct: 15 }),
      T('n_legion', 'Unholy Legion', 1, 3, 'Raise Skeleton lasts 10s longer and recharges 4s faster per rank.', { raise_dur: 10, raise_cd: 4 }),
      T('n_command', 'Dark Command', 2, 5, 'Your skeletons deal 6% more damage and have 8% more health per rank.', { petPct: 6, petHp: 8 }),
      T('n_army', 'Army of the Dead', 3, 1, 'Learn Army of the Dead: raise three skeletons at once.', { spell: 'army' }),
    ] },
    { name: 'Blood', talents: [
      T('n_vamp', 'Vampirism', 0, 5, 'Heal for 1% of all damage you deal per rank.', { lifesteal: 1 }),
      T('n_drain', 'Drain Mastery', 1, 3, 'Drain Life deals 15% more damage per rank.', { drainlife_dmg: 15 }),
      T('n_harvest', 'Soul Harvest', 1, 3, 'Killing an enemy restores 5% mana per rank.', { manaOnKill: 5 }),
      T('n_bpact', 'Blood Pact', 2, 5, '+4% maximum health per rank.', { hpPct: 4 }),
      T('n_lich', 'Lich Form', 3, 1, '+15% spell damage and +10% maximum mana.', { spellPct: 15, mpPct: 10 }),
    ] },
  ],
  rogue: [
    { name: 'Assassination', talents: [
      T('r_lethal', 'Lethality', 0, 5, 'Critical hits deal 6% more damage per rank.', { critDmg: 6 }),
      T('r_envenom', 'Envenom', 1, 3, 'Poison Blade deals 20% more damage per rank.', { poisonblade_dmg: 20 }),
      T('r_venom', 'Venomous Wounds', 1, 3, 'Your attacks have a 10% chance per rank to poison the target.', { poisonChance: 10 }),
      T('r_ruthless', 'Ruthlessness', 2, 5, '+2% critical chance per rank.', { critPct: 2 }),
      T('r_mark', 'Death Mark', 3, 1, 'Learn Death Mark: the target takes 40% more damage for 8 seconds.', { spell: 'deathmark' }),
    ] },
    { name: 'Combat', talents: [
      T('r_precision', 'Precision', 0, 5, '+3% melee damage per rank.', { meleePct: 3 }),
      T('r_recover', 'Quick Recovery', 1, 3, '+10% energy regeneration per rank.', { enRegen: 10 }),
      T('r_opport', 'Opportunist', 1, 3, 'Backstab deals 15% more damage per rank.', { backstab_dmg: 15 }),
      T('r_exec', 'Cold Blood', 2, 5, '+6% damage against enemies below 30% health per rank.', { execute: 6 }),
      T('r_flurry', 'Blade Flurry', 3, 1, 'Your attacks also strike a second nearby enemy for 50% damage.', { cleaveHit: 50 }),
    ] },
    { name: 'Subtlety', talents: [
      T('r_elusive', 'Elusiveness', 0, 5, '+2% dodge chance per rank.', { dodge: 2 }),
      T('r_dance', 'Shadow Dance', 1, 3, 'Shadowstep recharges 2s faster per rank.', { shadowstep_cd: 2 }),
      T('r_evade', 'Slippery', 1, 3, 'Evasion lasts 1s longer per rank.', { evasion_dur: 1 }),
      T('r_nimble', 'Nimble', 2, 5, '+3% maximum health and +3 dexterity per rank.', { hpPct: 3, dex: 3 }),
      T('r_master', 'Master of Shadows', 3, 1, '+8% dodge and +5% critical chance.', { dodge: 8, critPct: 5 }),
    ] },
  ],
  cleric: [
    { name: 'Discipline', talents: [
      T('l_fort', 'Inner Fortitude', 0, 5, '+4% maximum health per rank.', { hpPct: 4 }),
      T('l_spirit', 'Spirit', 1, 3, '+15% mana regeneration per rank.', { mpRegen: 15 }),
      T('l_ward', 'Holy Ward', 1, 3, '+6% armour per rank.', { defPct: 6 }),
      T('l_seren', 'Serenity', 2, 5, 'All cooldowns are 3% shorter per rank.', { cdr: 3 }),
      T('l_guard', 'Guardian Spirit', 3, 1, 'Once every 2 minutes, a killing blow instead leaves you at 30% health.', { cheatDeath: 30 }),
    ] },
    { name: 'Holy', talents: [
      T('l_light', 'Healing Light', 0, 5, '+5% healing per rank.', { healPct: 5 }),
      T('l_renew', 'Swift Renewal', 1, 3, 'Renew lasts 1s longer per rank.', { renew_dur: 1 }),
      T('l_empower', 'Empowered Heal', 1, 3, 'Heal costs 10% less mana per rank.', { heal_cost: 10 }),
      T('l_hands', 'Blessed Hands', 2, 5, '+3% healing and +2% critical chance per rank.', { healPct: 3, critPct: 2 }),
      T('l_hymn', 'Divine Hymn', 3, 1, 'Learn Divine Hymn: heal every ally within 6 tiles over 5 seconds.', { spell: 'hymn' }),
    ] },
    { name: 'Smite', talents: [
      T('l_fire', 'Holy Fire', 0, 5, '+4% spell damage per rank.', { spellPct: 4 }),
      T('l_sear', 'Searing Light', 1, 3, 'Smite deals 15% more damage per rank.', { smite_dmg: 15 }),
      T('l_nova', 'Radiance', 1, 3, 'Holy Nova recharges 2s faster per rank.', { holynova_cd: 2 }),
      T('l_wrath', 'Wrath of Heaven', 2, 5, '+2% critical chance per rank.', { critPct: 2 }),
      T('l_chast', 'Chastise', 3, 1, 'Smite stuns the target for 1 second.', { smite_stun: 1 }),
    ] },
  ],
};

export const TALENT_BY_ID = {};
for (const [cls, trees] of Object.entries(TALENTS)) trees.forEach((tree, ti) => tree.talents.forEach((t) => { TALENT_BY_ID[t.id] = { ...t, cls, tree: ti }; }));

// First talent point at level 2, one per level after that
export const talentPoints = (level) => Math.max(0, level - 1);
export const MAX_LEVEL = 50;
