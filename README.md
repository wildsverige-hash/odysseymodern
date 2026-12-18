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
| E | Talk to an NPC, accept or hand in a quest, open a chest, read a sign, gather (tree, rock, water, campfire) |
| Right-click a player | Ask to trade |
| B / I | Inventory and equipment |
| C | Character sheet: stats, kills, deaths, repair |
| T | Talents |
| P | Spellbook |
| K | Skills (woodcutting, mining, fishing, cooking) |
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
- 12 legendary items with unique effects, dropped very rarely by bosses (and extremely rarely by elite monsters). Legendary drops are announced to the whole server.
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

The overworld is 160×128 tiles, split into regions that each have their own look, monsters and weather:

- **Meadowby**: the starting town, with a merchant, a smith, a guard and villagers. Monsters can't enter.
- **The Meadows**: open fields with slimes and wolves.
- **Whispering Woods**: dense forest with wolves and bandits. Bone Hollow, a cave with bats, skeletons and the boss **The Bone King**, lies to the north.
- **The Old Ruins**: a crumbling village full of skeletons.
- **Frostpeak**: snowfields with falling snow, frozen lakes, frost wolves, yetis and the boss **Frostjaw**. Frostpeak Camp has a ranger and a fur trader.
- **The Mirelands**: a foggy swamp with toads, Witch Hilda's hut and **The Sunken Crypt**, a dungeon with ghouls and the boss **The Drowned Lord**.
- **Saltmere and the Eastern Shore**: a harbour town with a pier, palms, crabs and a trader who sells elixirs and cutlasses.
- **Quests**: 12 quests from 7 NPCs, including quest chains. A **!** above an NPC means a new quest, and **?** means a quest is ready to hand in. Active quests show under the minimap.
- **Treasure chests**: 22 chests in 4 tiers spread across the world, each refilling 10 minutes after you open it. **Signposts** point the way.
- Region title cards appear as you travel. Each town is a safe zone, and you wake up in the nearest one when you fall.
- Levels (max 50), experience, gold, death and respawn (you lose 10% gold and some durability).
- Accounts with salted scrypt password hashes, saved in `data/accounts.json`.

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
