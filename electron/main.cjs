const { app, BrowserWindow, ipcMain, shell, dialog } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");

const isDev = !app.isPackaged;
const DEV_URL = process.env.ELECTRON_DEV_URL || "http://127.0.0.1:3000";

let mainWindow = null;
let serverProcess = null;
let serverLogs = [];

function recordLog(line) {
  if (!line) return;
  serverLogs.push(line);
  if (serverLogs.length > 30) serverLogs.shift();
}

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) vars[key] = value;
  }
  return vars;
}

function loadRuntimeEnv() {
  const envVars = {};
  const candidates = [
    // Bundled fallback inside resources/
    path.join(process.resourcesPath, ".env"),
    path.join(process.resourcesPath, ".env.local"),
    // User-editable persistent config in AppData
    path.join(app.getPath("userData"), ".env"),
    path.join(app.getPath("userData"), ".env.local"),
    // Side-by-side next to FinTrack.exe (highest priority)
    path.join(path.dirname(process.execPath), ".env"),
    path.join(path.dirname(process.execPath), ".env.local"),
  ];

  for (const file of candidates) {
    Object.assign(envVars, parseEnvFile(file));
  }
  return envVars;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 3000;
      server.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() > deadline) {
          reject(new Error(`Timed out waiting for Next.js server at ${url}`));
          return;
        }
        setTimeout(attempt, 250);
      });
      req.setTimeout(1500, () => {
        req.destroy();
      });
    };
    attempt();
  });
}

function getSplashHtml() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      * {
        box-sizing: border-box;
      }
      html,
      body {
        margin: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #f2f1ed;
        color: #111827;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI Variable", "Segoe UI", system-ui, sans-serif;
        -webkit-font-smoothing: antialiased;
        text-rendering: optimizeLegibility;
        user-select: none;
      }
      .canvas {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        -webkit-app-region: drag;
        background:
          radial-gradient(640px circle at 50% 42%, rgba(255, 255, 255, 0.72) 0%, rgba(242, 241, 237, 0) 68%),
          #eeede9;
      }
      .stack {
        display: flex;
        flex-direction: column;
        align-items: center;
        animation: settleIn 620ms cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .icon {
        width: 68px;
        height: 68px;
        border-radius: 17px;
        background: linear-gradient(180deg, #1f2937 0%, #0f172a 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow:
          0 1px 0 rgba(255, 255, 255, 0.14) inset,
          0 14px 32px rgba(17, 24, 39, 0.12),
          0 2px 6px rgba(17, 24, 39, 0.08);
        animation: breathe 3.4s cubic-bezier(0.37, 0, 0.63, 1) infinite;
      }
      .name {
        margin-top: 22px;
        font-size: 22px;
        font-weight: 500;
        color: #111827;
        line-height: 1.2;
      }
      .caption {
        margin-top: 6px;
        font-size: 13px;
        font-weight: 400;
        color: #6b7280;
        line-height: 1.3;
        min-height: 17px;
        transition: opacity 280ms ease;
      }
      .track {
        margin-top: 28px;
        width: 156px;
        height: 3px;
        border-radius: 999px;
        background: rgba(17, 24, 39, 0.08);
        overflow: hidden;
        position: relative;
      }
      .thumb {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 0;
        width: 44%;
        border-radius: 999px;
        background: linear-gradient(90deg, rgba(17, 24, 39, 0.25) 0%, #111827 50%, rgba(17, 24, 39, 0.25) 100%);
        animation: sweep 1.55s cubic-bezier(0.65, 0, 0.35, 1) infinite;
      }
      @keyframes settleIn {
        from {
          opacity: 0;
          transform: translateY(8px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }
      @keyframes breathe {
        0%, 100% {
          transform: scale(1);
        }
        50% {
          transform: scale(1.028);
        }
      }
      @keyframes sweep {
        0% {
          transform: translateX(-115%);
        }
        100% {
          transform: translateX(245%);
        }
      }
    </style>
  </head>
  <body>
    <main class="canvas">
      <div class="stack">
        <div class="icon" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="7" y="6.5" width="17" height="3.3" rx="1.65" fill="#FFFFFF" />
            <rect x="7" y="13.9" width="12" height="3.3" rx="1.65" fill="#FFFFFF" fill-opacity="0.88" />
            <rect x="7" y="6.5" width="3.3" height="19" rx="1.65" fill="#FFFFFF" />
            <circle cx="22.5" cy="23.5" r="2.2" fill="#4ade80" />
          </svg>
        </div>
        <div class="name">FinTrack</div>
        <div class="caption" id="caption">Starting workspace</div>
        <div class="track" role="progressbar" aria-label="Loading FinTrack">
          <div class="thumb"></div>
        </div>
      </div>
    </main>

    <script>
      const steps = ["Starting workspace", "Syncing your accounts", "Almost ready"];
      let idx = 0;
      const caption = document.getElementById("caption");
      const timer = setInterval(() => {
        idx += 1;
        if (idx >= steps.length) {
          clearInterval(timer);
          return;
        }
        caption.style.opacity = "0";
        setTimeout(() => {
          caption.textContent = steps[idx];
          caption.style.opacity = "1";
        }, 220);
      }, 1500);
    </script>
  </body>
</html>`;
}

function startStandaloneServer(port) {
  const standaloneDir = path.join(process.resourcesPath, "standalone");
  const serverEntry = path.join(standaloneDir, "server.js");

  if (!fs.existsSync(serverEntry)) {
    throw new Error(`Bundled server not found at ${serverEntry}`);
  }

  const runtimeEnv = loadRuntimeEnv();
  const child = spawn(process.execPath, [serverEntry], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ...runtimeEnv,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  child.stdout?.on("data", (chunk) => {
    const text = String(chunk).trim();
    console.log(`[next] ${text}`);
    recordLog(text);
  });
  child.stderr?.on("data", (chunk) => {
    const text = String(chunk).trim();
    console.error(`[next:err] ${text}`);
    recordLog(`[err] ${text}`);
  });
  child.on("exit", (code, signal) => {
    if (serverProcess === child) serverProcess = null;
    if (code !== null && code !== 0 && !app.isQuitting) {
      const msg = `Next.js server exited with code=${code} signal=${signal}`;
      console.error(msg);
      recordLog(msg);
    }
  });

  return child;
}

function stopServer() {
  if (!serverProcess) return;
  try {
    serverProcess.kill();
  } catch {
    // Ignore errors during teardown
  }
  serverProcess = null;
}

async function createWindow() {
  const iconCandidates = [
    path.join(__dirname, "..", "build", "icon.ico"),
    path.join(__dirname, "..", "app", "favicon.ico"),
  ];
  const iconPath = iconCandidates.find((p) => fs.existsSync(p));
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: "FinTrack",
    backgroundColor: "#eeede9",
    autoHideMenuBar: true,
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#eeede9",
      symbolColor: "#111827",
      height: 36,
    },
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Keep native window controls synced with live Light/Dark theme and clear of drawers
  mainWindow.webContents.on("did-finish-load", async () => {
    if (!mainWindow) return;
    try {
      const currentUrl = mainWindow.webContents.getURL();
      if (currentUrl.startsWith("data:")) return;

      await mainWindow.webContents.insertCSS(`
        header {
          -webkit-app-region: drag;
          padding-right: 160px !important;
        }
        header button,
        header a,
        header input,
        header select,
        header [role="button"],
        header [role="combobox"],
        header [data-no-drag] {
          -webkit-app-region: no-drag;
        }
        /* Keep right-hand slide-over drawers (e.g. RhsSidebar) clear of window controls */
        aside.fixed.right-0.top-0 {
          padding-top: 44px !important;
        }
      `);

      await mainWindow.webContents.executeJavaScript(`(() => {
        if (window.__ftThemeWatcher) return;
        window.__ftThemeWatcher = true;
        const sync = () => {
          const isLight = document.documentElement.getAttribute("data-theme") === "light";
          if (window.electronApp && typeof window.electronApp.setTitleBarTheme === "function") {
            window.electronApp.setTitleBarTheme(!isLight);
          }
        };
        sync();
        new MutationObserver(sync).observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["data-theme"],
        });
      })()`);
    } catch {
      // Non-fatal styling enhancement
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith("http://127.0.0.1") && !url.startsWith("http://localhost")) {
      shell.openExternal(url);
      return { action: "deny" };
    }
    return { action: "allow" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  if (isDev) {
    await mainWindow.loadURL(DEV_URL);
    return;
  }

  await mainWindow.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(getSplashHtml())}`
  );

  try {
    const port = await getFreePort();
    const appUrl = `http://127.0.0.1:${port}`;
    serverProcess = startStandaloneServer(port);
    await waitForServer(appUrl);
    if (mainWindow) {
      await mainWindow.loadURL(appUrl);
    }
  } catch (err) {
    const tail = serverLogs.length > 0 ? `\n\nServer output:\n${serverLogs.slice(-8).join("\n")}` : "";
    dialog.showErrorBox(
      "FinTrack failed to start",
      `${err?.message || err}${tail}\n\nIf your database settings are missing, place your .env.local file next to FinTrack.exe or in:\n${app.getPath("userData")}`
    );
    app.quit();
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    ipcMain.on("titlebar-theme", (_event, isDark) => {
      if (!mainWindow || typeof mainWindow.setTitleBarOverlay !== "function") return;
      try {
        mainWindow.setTitleBarOverlay({
          color: isDark ? "#0e0e10" : "#f2f1ed",
          symbolColor: isDark ? "#d4d4d8" : "#1f2937",
          height: 36,
        });
      } catch {
        // Ignore on unsupported platforms
      }
    });
    createWindow();
  });

  app.on("before-quit", () => {
    app.isQuitting = true;
    stopServer();
  });

  app.on("window-all-closed", () => {
    stopServer();
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}
