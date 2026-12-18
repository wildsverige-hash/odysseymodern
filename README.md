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
| Space | Attack the tile in front of you |
| E | Talk to an NPC, accept or hand in a quest, open a chest, read a sign |
| Q | Drink a potion |
| 1–6 | Use hotbar item |
| B / I | Character and bag |
| Esc | Menu (volume, fullscreen, quit) |
| Enter | Chat |
| Click item in bag | Use or equip |
| Right-click item in bag | Sell (while a shop is open) |

Chat commands: `/help`, `/who`, `/w <name> <text>` (whisper), `/g <text>` (global).

## Features

- **Living world**: a day/night cycle shared by all players, dynamic lighting (campfires, street lanterns, lit windows, wall torches, your own light radius in caves), rain with lightning and thunder, trees swaying in the wind, falling leaves, butterflies, birds and fireflies.
- **Game feel**: screen shake, hit flashes, knockback, attack lunges, slash arcs, particle bursts, death animations and pop-up damage numbers.
- **Procedural audio**: all sound effects, ambience (birds, crickets, fire, rain, cave drips) and generative music (day, night and cave moods) are synthesised at runtime. No audio files.
- **Modern HUD**: full-window crisp pixel rendering, player frame, target frame, round minimap with clock, hotbar (keys 1–6), character/bag window (B), title cards, chat bubbles and volume settings.
- **Trailer mode**: start with `?phase=0.9` to lock the time of day and `?rain=1` to force rain, for screenshots and trailers.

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
- Levels, experience, gold, loot drops, weapons and armour, death and respawn.
- Accounts with salted scrypt password hashes, saved in `data/accounts.json`.

## Architecture

- `server/server.js`: authoritative Node.js server (HTTP + WebSocket, 10 ticks/s). It handles movement, combat, AI, shops, chat and saving.
- `server/world.js`: map generation. The overworld combines noise-based biomes with hand-placed towns, roads, chests and signs. The dungeons use a cellular automaton.
- `server/data.js`: monsters, items, shops and quests. Add new content here.
- `client/art.js`: all tiles, buildings, characters and monsters, drawn procedurally.
- `client/game.js`: rendering, camera, client-side prediction, interpolation, y-sorting and HUD.
- `client/light.js`, `client/fx.js`, `client/audio.js`: lighting, particles and procedural audio.
- `client/fonts/`: Pixelify Sans (SIL Open Font License, see `OFL.txt`).
- `desktop/`: the Electron app (window, local server, optional Steamworks).
- `server/main.js`: dedicated server entry point.

Environment variables: `PORT` (default 3000) and `DATA_DIR` (default `./data`).
