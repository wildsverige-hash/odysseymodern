# Wildmark Online

An original top-down 2D MMORPG that runs in the browser, in the spirit of the classic tile-based online RPGs of the early 2000s. All code and art is written from scratch: every sprite and tile is drawn with code, no external image files.

## Quick start

1. Install **Node.js** (LTS) from https://nodejs.org
2. Download this repository (green **Code** button → *Download ZIP*, or `git clone`) and unzip it.
3. **Windows:** double-click `start.bat`. **Mac/Linux:** run `./start.sh`.
4. Your browser opens http://localhost:3000. Enter a name and a password. A new name creates a new character.

Or manually:

```bash
npm install
npm start
```

Open several browser tabs to see multiple players at once. Friends on the same network can join via `http://<your-ip>:3000`.

## Controls

| Key | Action |
|---|---|
| Arrows / WASD | Move |
| Space | Attack the tile in front of you |
| E | Talk to an NPC / open a shop |
| Q | Drink a potion |
| Enter | Chat |
| Click item in bag | Use or equip |
| Right-click item in bag | Sell (while a shop is open) |

Chat commands: `/help`, `/who`, `/w <name> <text>` (whisper), `/g <text>` (global).

## Content

- **Meadowby**: a safe town with a merchant, a smith, a guard, a well and a campfire. Monsters can't enter.
- **Wildmark**: forests, a river with a bridge, slimes and wolves.
- **Bone Hollow**: a dark cave with bats, skeletons and the boss **The Bone King**, who always drops a Runeblade.
- Levels, experience, gold, loot drops, weapons and armour, death and respawn.
- Accounts with salted scrypt password hashes, saved in `data/accounts.json`.

## Architecture

- `server/server.js`: authoritative Node.js server (HTTP + WebSocket, 10 ticks/s). It handles movement, combat, AI, shops, chat and saving.
- `server/world.js`: map generation. The overworld is hand-laid with seeded randomness. The cave uses a cellular automaton.
- `server/data.js`: monsters, items and shops. Add new content here.
- `client/art.js`: all tiles, buildings, characters and monsters, drawn procedurally.
- `client/game.js`: rendering, client-side prediction, interpolation, y-sorting and UI.

Environment variables: `PORT` (default 3000) and `DATA_DIR` (default `./data`).
