# Wildmark Online

An original top-down 2D MMORPG, in the spirit of the classic tile-based online RPGs of the early 2000s. All code and art is written from scratch: every sprite and tile is drawn with code, no external image files.

Wildmark is a **desktop game** (Windows, macOS, Linux) built with Electron, made to be released on Steam. The same code also runs as a dedicated online server.

## Run the game (development)

1. Install **Node.js** (LTS) from https://nodejs.org
2. In the project folder:

```bash
npm install
npm start
```

The game window opens. Choose **Play offline** to play on your own computer: the game hosts its own local server and saves to your user folder. Press **F11** or **Alt+Enter** for fullscreen and **Esc** for the menu.

## Build the game for Steam

```bash
npm run dist:win
```

This creates `dist/win-unpacked/` with `Wildmark Online.exe`. That folder is what you upload to Steam as a depot. Use `npm run dist:mac` and `npm run dist:linux` for the other platforms. Each platform must be built on that operating system.

**Steamworks (achievements, overlay, Steam name):** run `npm install steamworks.js`, then put your App ID in `desktop/steam.js`. Without it the game runs fine, just without Steam features.

## Online multiplayer

To let Steam players play together, run the dedicated server on a VPS (any Linux server with Node.js):

```bash
npm install --omit=dev
PORT=3000 npm run server
```

Players choose **Join online server** and enter the address. Put the server behind HTTPS/WSS (e.g. Caddy or nginx) for a public release.

## Controls

| Key | Action |
|---|---|
| Arrows / WASD | Move |
| Space | Basic attack on the tile in front of you |
| 1–6 | Cast your class spells |
| Tab / click a monster | Select a target (ranged spells use it) |
| Q / R | Drink a healing / mana potion |
| E | Talk to an NPC, open your storage chest at home, accept or hand in a quest, open a chest, read a sign, gather (tree, rock, water, campfire) |
| Right-click a player | Ask to trade |
| B / I | Inventory and equipment |
| C | Character sheet: stats, kills, deaths, repair |
| T | Talents |
| P | Spellbook |
| K | Skills (woodcutting, mining, fishing, cooking) |
| M | World map: towns, bosses, dungeons, region levels and where you are |
| Esc | Close window / menu (volume, fullscreen, quit) |
| Enter | Chat |

In the bag: click to use or equip, right-click to sell while a shop is open, shift-click to drop, drag to rearrange. Click an equipped item to take it off.

Chat is global by default. Commands: `/s <text>` (say, nearby only), `/w <name> <text>` (whisper), `/who`, `/trade <name>`, `/skills`, `/help`.

## Classes

Pick one of six classes when you create a character. Each has its own spells, resource, gear and three talent trees.

| Class | Role | Resource | Gear |
|---|---|---|---|
| Knight | Tank, melee | Energy | Sword/axe/mace, shield, plate |
| Mage | Ranged burst | Mana | Staff, orb, cloth |
| Crusader | Melee, self-healing | Mana | Mace/sword, shield/tome, plate |
| Necromancer | Damage over time, minions | Mana | Scythe/staff, tome/orb, cloth |
| Rogue | Melee burst, crits | Energy | Dagger/sword, parrying dagger, leather |
| Cleric | Healer, support | Mana | Mace/staff, tome/shield, cloth |

- **Spells**: four class spells unlock at levels 1, 3, 6 and 10. Ultimate spells are learned from tier-4 talents.
- **Talents**: one point per level. Three trees per class with four tiers (tiers unlock after 3, 6 and 10 points in the tree). They change spells, add procs (burn, poison, freeze, bleed, thorns, cheat death) and unlock ultimates. Reset them for gold.
- **H/E/M/L bars**: Health, Energy, Mana and Level progress.

## Items and loot

- 20 bag slots and 5 equipment slots: weapon, off-hand, head, chest and ring. Equipped gear is drawn on your character.
- Seven item tiers (required levels 1–35) and five rarities: common, uncommon, rare, epic and legendary. Higher rarities roll extra random stats, so no two drops are the same.
- 15 legendary items with unique effects, dropped rarely by bosses (and extremely rarely by elite monsters). Legendary drops are announced to the whole server.
- **Boss loot is random every time**: 1–3 pieces in different slots, mostly uncommon and rare, with the odd epic and a 6% chance of a piece one tier higher. Each boss favours its own slots (King Gloop rings and off-hands, Morvath weapons and helmets, and so on) and can drop its own **boss trophy**, which sells for a lot.
- **Legendary luck**: the chance starts at 2% and grows a little every time you kill that boss without getting one, then resets when you do. On average a legendary drops about every 14 kills, and you are more likely to get one you don't already own.
- Epic and legendary drops shine with a pillar of light. Tooltips compare an item with what you wear.
- Gear loses durability when you fight and die. Broken gear gives no stats. Repair at the smith or from the character sheet.

## Skills and trading

- **Woodcutting, Mining, Fishing and Cooking** each level from 1 to 50. Face a tree, rock or water and press E; a progress bar shows each attempt. Moving stops you.
- Better resources need higher levels: oak, old, palm, bog and frost logs; copper, iron, silver, gold and mithril ore (plus rare gems); trout, mackerel, eel and icefish. The kind depends on the region.
- Felled trees leave a stump and grow back after 2 minutes. Mined-out rocks turn to rubble and refill after 2 minutes.
- Cook raw fish at a campfire. Cooked fish heals a lot (Q eats it when you are out of potions), but low skill can burn it.
- Sell logs, ore, gems and fish to any merchant.
- **Player trade**: right-click a player or type `/trade <name>`. Both sides put in items and gold, then both press Ready. Changing the offer resets Ready.

## Monster spells

Many monsters, and every boss, cast spells. Before a spell lands, its area glows red on the ground and the spell name shows above the caster. Step out of the area before it fills up to dodge it. Spells can stun, slow or poison. Bosses cast more often, summon helpers and become enraged below 35% health.

## Content

The overworld is 160×128 tiles, split into regions that each have their own look, monsters, weather and level range. The level range shows on the title card when you enter a region and next to the region name under the minimap.

| Region | Levels | Safe town | Boss |
|---|---|---|---|
| The Meadows | 1–8 | Meadowby | **King Gloop** (Lv 8), Gloop's Hollow |
| Whispering Woods | 4–15 | Thornwood Lodge | **The Bone King** (Lv 15), Bone Hollow cave |
| The Eastern Shore | 7–14 | Saltmere | **Old Pincer** (Lv 14), Pincer's Sandbar |
| The Old Ruins | 9–18 | Ashford Outpost | **Morvath the Lich** (Lv 18), the Old Chapel |
| The Mirelands | 12–25 | Mirewatch | **The Drowned Lord** (Lv 25), the Sunken Crypt |
| Frostpeak | 20–32 | Frostpeak Camp | **Frostjaw** (Lv 32) |

- **Towns**: every region has a safe town where monsters can't enter, with shops, quest givers and a respawn point. You wake up in the nearest one when you fall.
- **Buildings you can enter**: walk through a door to go inside. There are 20 interiors: inns with innkeepers, general stores and trading posts where the keeper sells goods, a smithy, a chapel, a lodge, barracks and homes. Inside, the light is warm and there is no weather.
- **Monsters**: 22 kinds, including boars, thicket spiders, wraiths, Wrecker Pirates at Wreckers' Cove, bog wisps, wolves, skeletons, yetis and ghouls. Every boss has its own spells, summons helpers and drops legendaries.
- **Quests**: 19 quests from 12 NPCs, including quest chains and one for every boss. A **!** above an NPC means a new quest, and **?** means a quest is ready to hand in. Active quests show under the minimap.
- **Treasure chests**: 34 chests in 4 tiers, each refilling 10 minutes after you open it. **Mining outcrops** and **signposts** are spread across the world.
- Levels (max 50), experience, gold, death and respawn (you lose 10% gold and some durability).
- Accounts with salted scrypt password hashes, saved in `data/accounts.json`.

## Housing

North-east of Meadowby, a gatehouse leads to **Hearthside**, the housing district. Talk to **Steward Edda** and buy a home for 500 gold. After that, every house door in Hearthside leads to your own private home. Each home has a bed, a fireplace and a **storage chest with 40 slots**: press E next to it, click a bag item to put it in, and click a stored item to take it out. Materials stack up to 99. Walk out the door to return.

## Architecture

- `server/server.js`: authoritative Node.js server (HTTP + WebSocket, 10 ticks/s). It handles movement, combat, AI, shops, chat and saving.
- `server/world.js`: map generation. The overworld combines noise-based biomes with hand-placed towns, roads, chests and signs. The dungeons use a cellular automaton.
- `server/data.js`: monsters, shops and quests. Add new content here.
- `server/classes.js`: classes, spells and talent trees.
- `server/items.js`: item types, tiers, rarities, random stats and legendaries.
- `client/art.js`: all tiles, buildings, characters and monsters, drawn procedurally.
- `client/game.js`: rendering, camera, client-side prediction, interpolation, y-sorting and HUD.
- `client/light.js`, `client/fx.js`, `client/audio.js`: lighting, particles and procedural audio.
- `client/fonts/`: Pixelify Sans (SIL Open Font License, see `OFL.txt`).
- `desktop/`: the Electron app (window, local server, optional Steamworks).
- `server/main.js`: dedicated server entry point.

Environment variables: `PORT` (default 3000) and `DATA_DIR` (default `./data`).
