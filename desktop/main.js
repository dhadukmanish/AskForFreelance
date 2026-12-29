// AskForFreelance desktop app: the live app in its own window (no browser bars).
// Animated splash, soft fade in / out, remembers size and place, keeps running in the tray.
const { app, BrowserWindow, Menu, Tray, nativeImage, screen, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const APP_URL = 'https://booking.kriviai.in';
const APP_HOST = new URL(APP_URL).host;
const ICON = path.join(__dirname, 'icon.png');
const STATE = path.join(app.getPath('userData'), 'window-state.json');
let win = null;
let splash = null;
let tray = null;
let quitting = false;

const readState = () => {
  try {
    return JSON.parse(fs.readFileSync(STATE, 'utf8'));
  } catch {
    return {};
  }
};
let state = { width: 1320, height: 860, maximized: true, tray: true, trayTipShown: false, ...readState() };
const saveState = () => {
  try {
    fs.writeFileSync(STATE, JSON.stringify(state));
  } catch {
    /* ignore */
  }
};

/** fade a window's opacity from → to (Windows / macOS) */
function fade(w, from, to, ms = 220) {
  return new Promise((res) => {
    if (!w || w.isDestroyed()) return res();
    const steps = 12;
    let i = 0;
    w.setOpacity(from);
    const t = setInterval(() => {
      i++;
      if (w.isDestroyed()) return clearInterval(t), res();
      w.setOpacity(from + ((to - from) * i) / steps);
      if (i >= steps) clearInterval(t), res();
    }, ms / steps);
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => showMain());

async function showMain() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  if (!win.isVisible()) {
    win.setOpacity(0);
    win.show();
    await fade(win, 0, 1, 200);
  }
  win.focus();
}

/** bounds are used only if they still fit on a connected screen */
function savedBounds() {
  const { x, y, width, height } = state;
  if (x === undefined || y === undefined) return { width, height };
  const fits = screen.getAllDisplays().some((d) => {
    const a = d.workArea;
    return x >= a.x - 50 && y >= a.y - 50 && x + 200 <= a.x + a.width && y + 100 <= a.y + a.height;
  });
  return fits ? { x, y, width, height } : { width, height };
}

function createSplash() {
  splash = new BrowserWindow({ width: 440, height: 320, frame: false, transparent: true, resizable: false, movable: true, alwaysOnTop: true, skipTaskbar: true, show: false, icon: ICON, webPreferences: { contextIsolation: true } });
  splash.loadFile(path.join(__dirname, 'splash.html'));
  splash.once('ready-to-show', () => splash && splash.show());
}

function createMain() {
  const started = Date.now();
  win = new BrowserWindow({
    ...savedBounds(),
    minWidth: 380,
    minHeight: 600,
    show: false,
    backgroundColor: '#F1F5F9',
    icon: ICON,
    title: 'AskForFreelance',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);

  // splash shows at least ~1.2 s, then fades away while the app fades in
  let shown = false;
  const reveal = async () => {
    if (shown || !win) return;
    shown = true;
    await new Promise((r) => setTimeout(r, Math.max(0, 1200 - (Date.now() - started))));
    win.setOpacity(0);
    if (state.maximized) win.maximize();
    win.show();
    await Promise.all([fade(win, 0, 1, 260), fade(splash, 1, 0, 200)]);
    if (splash && !splash.isDestroyed()) splash.destroy();
    splash = null;
  };
  win.webContents.once('did-finish-load', reveal);
  setTimeout(reveal, 12000); // never keep the splash forever

  // links to other sites (WhatsApp, maps, tel:) open outside the app
  const outside = (url) => {
    try {
      return new URL(url).host !== APP_HOST;
    } catch {
      return true;
    }
  };
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (outside(url)) shell.openExternal(url);
    else win.loadURL(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file:')) return;
    if (outside(url)) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => {
    if (isMain && code !== -3 && !String(url).startsWith('file:')) win.loadFile(path.join(__dirname, 'offline.html'));
  });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    const k = i.key.toLowerCase();
    if (k === 'f5' || (i.control && k === 'r')) win.webContents.reload();
    else if (k === 'f11') win.setFullScreen(!win.isFullScreen());
    else if (i.control && (k === '=' || k === '+')) win.webContents.setZoomLevel(win.webContents.getZoomLevel() + 0.5);
    else if (i.control && k === '-') win.webContents.setZoomLevel(win.webContents.getZoomLevel() - 0.5);
    else if (i.control && k === '0') win.webContents.setZoomLevel(0);
    else return;
    e.preventDefault();
  });

  // remember size / place
  const remember = () => {
    if (!win || win.isDestroyed()) return;
    state.maximized = win.isMaximized();
    if (!state.maximized && !win.isMinimized() && !win.isFullScreen()) Object.assign(state, win.getBounds());
    saveState();
  };
  win.on('resize', remember);
  win.on('move', remember);
  win.on('maximize', remember);
  win.on('unmaximize', remember);

  // ✕: fade out, then hide to the tray (or quit when tray mode is off)
  win.on('close', async (e) => {
    if (quitting) return;
    e.preventDefault();
    remember();
    await fade(win, 1, 0, 180);
    if (state.tray) {
      win.hide();
      win.setOpacity(1);
      if (!state.trayTipShown && tray && process.platform === 'win32') {
        tray.displayBalloon({ title: 'AskForFreelance', content: 'Still running here. Right-click the icon → Quit to close fully.', iconType: 'info' });
        state.trayTipShown = true;
        saveState();
      }
    } else {
      quitting = true;
      app.quit();
    }
  });

  win.loadURL(APP_URL);
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip('AskForFreelance');
  const menu = () =>
    Menu.buildFromTemplate([
      { label: 'Open AskForFreelance', click: showMain },
      { label: 'New Booking', click: async () => { await showMain(); win.loadURL(`${APP_URL}/bookings/new`); } },
      { type: 'separator' },
      { label: 'Keep running in tray when closed', type: 'checkbox', checked: state.tray, click: (m) => { state.tray = m.checked; saveState(); } },
      { type: 'separator' },
      { label: 'Quit', click: () => { quitting = true; app.quit(); } },
    ]);
  tray.setContextMenu(menu());
  tray.on('click', showMain);
}

app.setAppUserModelId('in.kriviai.askforfreelance');
app.whenReady().then(() => {
  createSplash();
  createMain();
  createTray();
});
app.on('before-quit', () => (quitting = true));
app.on('window-all-closed', () => {
  if (!state.tray) app.quit();
});
app.on('activate', () => showMain());
