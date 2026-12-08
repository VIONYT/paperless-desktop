/* Entry point of the main process of Paperless Desktop. */
const { app, BrowserWindow } = require("electron");
const locales = require("./locales");
const { registerIpc } = require("./main/ipc");
const { initMenu } = require("./main/menu");
const { setupSession } = require("./main/session");
const windows = require("./main/windows");
const { updateTray } = require("./main/tray");
const { startWatcher } = require("./main/watcher");
const { checkForUpdates } = require("./main/updates");

const start = () => {
	setupSession();
	registerIpc();
	startWatcher();
	updateTray(locales.resolve("system", app.getLocale()));
	initMenu(windows.sendToMainWindow);
	windows.createMainWindow();
	if (app.isPackaged) checkForUpdates(locales.resolve("system", app.getLocale()), false);
};

app.on("ready", start);

// on macOS the app stays open until it is quit explicitly
app.on("window-all-closed", () => {
	if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
	if (BrowserWindow.getAllWindows().length === 0) windows.createMainWindow();
});
