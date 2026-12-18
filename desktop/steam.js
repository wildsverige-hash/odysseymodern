// Optional Steamworks integration.
// 1. Get your App ID from Steamworks (after paying the Steam Direct fee).
// 2. Run: npm install steamworks.js
// 3. Put your App ID below (480 is Valve's public test app "Spacewar").
// Without steamworks.js installed the game runs normally without Steam.
import { createRequire } from 'node:module';

export const STEAM_APP_ID = 480;

export function initSteam() {
  try {
    const require = createRequire(import.meta.url);
    const steamworks = require('steamworks.js');
    const client = steamworks.init(STEAM_APP_ID);
    steamworks.electronEnableSteamOverlay?.();
    return { client, name: client.localplayer.getName() };
  } catch {
    return null;
  }
}
