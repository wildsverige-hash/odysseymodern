# Vildmark Online

Ett eget 2D-MMORPG i fågelperspektiv som spelas i webbläsaren, i samma anda som de klassiska rutnätsbaserade onlinerollspelen från 2000-talet. All kod och grafik är skriven från grunden. Grafiken ritas med kod och spelet använder inga lånade bildfiler.

## Starta

```bash
npm install
npm start
```

Öppna sedan http://localhost:3000. Skriv ett namn och ett lösenord. Finns namnet inte redan skapas en ny karaktär. Öppna flera flikar för att se fler spelare samtidigt.

## Styrning

| Tangent | Funktion |
|---|---|
| Pilar / WASD | Gå |
| Space | Attackera rutan framför dig |
| E | Prata med NPC / öppna butik |
| Q | Drick läkedryck |
| Enter | Chatta |
| Klick i väskan | Använd eller utrusta föremål |
| Högerklick i väskan | Sälj (när en butik är öppen) |

Chattkommandon: `/hjälp`, `/vilka`, `/v <namn> <text>` (viska), `/global <text>`.

## Innehåll

- **Ängsby**: en trygg stad med handlare, smed, vakt, brunn och lägereld. Monster kommer inte in i staden.
- **Vildmarken**: skog, flod med bro, gröngeggor och gråvargar.
- **Benhålan**: en mörk grotta med fladdermöss, benranglar och bossen **Benkungen**, som alltid släpper en Runklinga.
- Nivåer, erfarenhet, guld, föremål som tappas, vapen och rustningar, död och återuppståndelse.
- Konton med saltade och hashade lösenord (scrypt) som sparas i `data/accounts.json`.

## Arkitektur

- `server/server.js`: auktoritativ Node.js-server (HTTP + WebSocket, 10 tick/s). Den sköter förflyttning, strid, AI, butiker, chatt och sparning.
- `server/world.js`: kartgenerering. Överjorden är handbyggd och slumpad med fast frö. Grottan skapas med en cellulär automat.
- `server/data.js`: monster, föremål och butiker. Lägg till nytt innehåll här.
- `client/`: HTML/Canvas-klient med klientförutsägelse för förflyttning, mjuk interpolering och y-sortering.

Miljövariabler: `PORT` (standard 3000) och `DATA_DIR` (standard `./data`).
