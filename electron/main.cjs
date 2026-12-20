'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

const APP_NAME = 'FnB Coffee BOS';
const LOCAL_HOST = '127.0.0.1';
const HEALTH_TIMEOUT_MS = 30000;
const HEALTH_POLL_INTERVAL_MS = 300;

let mainWindow = null;
let serverProcess = null;
let appOrigin = null;
let isQuitting = false;

/**
 * Minimal, safe .env parser (no shell execution, does not overwrite OS env vars).
 */
function loadEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const raw = fs.readFileSync(filePath, 'utf8');
    const lines = raw.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
      if (Object.prototype.hasOwnProperty.call(process.env, key) && process.env[key] !== '') {
        continue;
      }
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
        (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
    return true;
  } catch {
    return false;
  }
}

function loadDesktopEnv() {
  const userDataEnv = path.join(app.getPath('userData'), '.env');
  const candidates = [userDataEnv];
  if (app.isPackaged) {
    candidates.push(path.join(path.dirname(process.execPath), '.env'));
  } else {
    candidates.push(path.join(app.getAppPath(), '.env'));
  }
  for (const envPath of candidates) {
    loadEnvFile(envPath);
  }
  return userDataEnv;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const tester = net.createServer();
    tester.unref();
    tester.on('error', reject);
    tester.listen(0, LOCAL_HOST, () => {
      const addr = tester.address();
      if (addr && typeof addr === 'object') {
        const port = addr.port;
        tester.close(() => resolve(port));
      } else {
        tester.close(() => reject(new Error('Gagal mendapatkan port lokal.')));
      }
    });
  });
}

function isServerHealthy(port) {
  return new Promise((resolve) => {
    const req = http.get(
      {
        hostname: LOCAL_HOST,
        port,
        path: '/api/health',
        timeout: 2000,
      },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForHealth(port, timeoutMs) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (serverProcess && serverProcess.exitCode !== null) {
      return false;
    }
    if (await isServerHealthy(port)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, HEALTH_POLL_INTERVAL_MS));
  }
  return false;
}

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isAllowedAppUrl(rawUrl) {
  if (!appOrigin) return false;
  try {
    return new URL(rawUrl).origin === appOrigin;
  } catch {
    return false;
  }
}

function isTrustedIpcEvent(event) {
  const senderUrl = event && event.senderFrame ? event.senderFrame.url : '';
  return isAllowedAppUrl(senderUrl);
}

function stopBackendServer() {
  if (!serverProcess) return;
  const proc = serverProcess;
  serverProcess = null;
  if (proc.exitCode !== null || proc.killed) return;
  try {
    proc.kill('SIGTERM');
    setTimeout(() => {
      if (proc.exitCode === null && !proc.killed) {
        try {
          proc.kill('SIGKILL');
        } catch {
          // Process already exited.
        }
      }
    }, 2500).unref();
  } catch {
    // Ignore cleanup errors during exit.
  }
}

function startBackendServer(port) {
  const appRoot = app.getAppPath();
  const serverEntry = path.join(appRoot, 'dist-server', 'server.cjs');
  const distDir = path.join(appRoot, 'dist');

  if (!fs.existsSync(serverEntry)) {
    throw new Error(
      `Berkas server desktop tidak ditemukan (${serverEntry}). Jalankan "npm run desktop:build" terlebih dahulu.`
    );
  }

  const childEnv = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
    NODE_ENV: 'production',
    HOST: LOCAL_HOST,
    PORT: String(port),
    APP_DIST_DIR: distDir,
  };

  const stderrChunks = [];
  const child = spawn(process.execPath, [serverEntry], {
    cwd: appRoot,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  child.stderr.on('data', (chunk) => {
    if (stderrChunks.length < 12) {
      stderrChunks.push(chunk.toString('utf8'));
    }
  });

  child.on('exit', (code) => {
    if (!isQuitting && serverProcess === child && code !== 0) {
      const detail = stderrChunks.join('').trim().slice(0, 400);
      dialog.showErrorBox(
        APP_NAME,
        `Layanan lokal aplikasi berhenti tidak terduga (kode ${code}).${detail ? `\n\nDetail: ${detail}` : ''}`
      );
    }
  });

  serverProcess = child;
}

function buildAppMenu() {
  const template = [
    {
      label: 'Berkas',
      submenu: [
        {
          label: 'Cetak Halaman / Struk',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.print({ silent: false, printBackground: true });
            }
          },
        },
        {
          label: 'Buka Folder Konfigurasi (.env)',
          click: () => {
            void shell.openPath(app.getPath('userData'));
          },
        },
        { type: 'separator' },
        {
          label: 'Keluar',
          accelerator: 'Alt+F4',
          click: () => app.quit(),
        },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Urungkan', role: 'undo' },
        { label: 'Ulangi', role: 'redo' },
        { type: 'separator' },
        { label: 'Potong', role: 'cut' },
        { label: 'Salin', role: 'copy' },
        { label: 'Tempel', role: 'paste' },
        { label: 'Pilih Semua', role: 'selectAll' },
      ],
    },
    {
      label: 'Tampilan',
      submenu: [
        { label: 'Muat Ulang', role: 'reload' },
        { type: 'separator' },
        { label: 'Perbesar', role: 'zoomIn' },
        { label: 'Perkecil', role: 'zoomOut' },
        { label: 'Ukuran Normal', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Layar Penuh', role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Bantuan',
      submenu: [
        {
          label: `Tentang ${APP_NAME}`,
          click: () => {
            dialog.showMessageBox({
              type: 'info',
              title: `Tentang ${APP_NAME}`,
              message: `${APP_NAME} Desktop`,
              detail: `Versi: ${app.getVersion()}\nFolder Data Pengguna:\n${app.getPath('userData')}`,
              buttons: ['Tutup'],
            });
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpcHandlers() {
  ipcMain.handle('desktop:print', async (event) => {
    if (!isTrustedIpcEvent(event) || !mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, error: 'Akses cetak ditolak.' };
    }
    return new Promise((resolve) => {
      mainWindow.webContents.print({ silent: false, printBackground: true }, (success, reason) => {
        if (success) {
          resolve({ ok: true });
        } else {
          resolve({ ok: false, error: reason || 'Pencetakan dibatalkan atau gagal.' });
        }
      });
    });
  });

  ipcMain.handle('desktop:get-info', (event) => {
    if (!isTrustedIpcEvent(event)) {
      return null;
    }
    return {
      appName: APP_NAME,
      version: app.getVersion(),
      platform: process.platform,
    };
  });
}

function createMainWindow(url) {
  const iconPath = path.join(__dirname, 'icon.ico');
  const winOptions = {
    title: APP_NAME,
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#120d0a',
    autoHideMenuBar: false,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  };

  if (fs.existsSync(iconPath)) {
    winOptions.icon = iconPath;
  }

  mainWindow = new BrowserWindow(winOptions);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.maximize();
      mainWindow.show();
    }
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedAppUrl(targetUrl)) {
      event.preventDefault();
      if (isSafeExternalUrl(targetUrl)) {
        void shell.openExternal(targetUrl);
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (isAllowedAppUrl(targetUrl)) {
      return { action: 'allow' };
    }
    if (isSafeExternalUrl(targetUrl)) {
      void shell.openExternal(targetUrl);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(url);
}

const singleInstanceLock = app.requestSingleInstanceLock();
if (!singleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    stopBackendServer();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.whenReady().then(async () => {
    const userDataEnvPath = loadDesktopEnv();

    // Deny sensitive device permissions by default in desktop wrapper.
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
      callback(false);
    });

    buildAppMenu();
    registerIpcHandlers();

    try {
      const port = await getFreePort();
      appOrigin = `http://${LOCAL_HOST}:${port}`;
      startBackendServer(port);

      const ready = await waitForHealth(port, HEALTH_TIMEOUT_MS);
      if (!ready) {
        stopBackendServer();
        dialog.showErrorBox(
          APP_NAME,
          `Aplikasi gagal terhubung ke layanan internal.\n\nPastikan file konfigurasi database (.env) sudah tersedia di:\n${userDataEnvPath}`
        );
        app.quit();
        return;
      }

      createMainWindow(appOrigin);
    } catch (err) {
      stopBackendServer();
      const message = err instanceof Error ? err.message : String(err);
      dialog.showErrorBox(APP_NAME, `Gagal menjalankan ${APP_NAME}:\n\n${message}`);
      app.quit();
    }
  });
}
