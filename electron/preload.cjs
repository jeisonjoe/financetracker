const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronApp", {
  isElectron: true,
  platform: process.platform,
  setTitleBarTheme: (isDark) => ipcRenderer.send("titlebar-theme", Boolean(isDark)),
});
