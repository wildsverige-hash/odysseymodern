// Desktop (Steam) build: an Electron window that hosts a local game server
// for offline play and can also connect to online servers.
import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../server/server.js';
import { initSteam } from './steam.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let local = null;
let win = null;
const steam = initSteam();

async function createWindow() {
  local = await startServer({
    port: 0,                       // any free port
    host: '127.0.0.1',             // local only: no firewall prompt
    dataDir: path.join(app.getPath('userData'), 'saves'),
  });

  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    title: 'Wildmark Online', backgroundColor: '#0b0a08', show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, devTools: !app.isPackaged },
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  // Never navigate away from the game; open real links in the system browser
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`http://127.0.0.1:${local.port}`)) e.preventDefault(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && (input.key === 'F11' || (input.key === 'Enter' && input.alt))) {
      win.setFullScreen(!win.isFullScreen()); e.preventDefault();
    }
  });
  await win.loadURL(`http://127.0.0.1:${local.port}/?desktop=1`);
}

ipcMain.handle('wildmark:info', () => ({
  version: app.getVersion(),
  steamName: steam?.name || null,
}));
ipcMain.on('wildmark:fullscreen', () => win && win.setFullScreen(!win.isFullScreen()));
ipcMain.on('wildmark:quit', () => app.quit());

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { if (local) { local.stop(); local = null; } });
