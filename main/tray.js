/* The icon in the menu bar of macOS: show the app, upload, search, and files can be dropped on it. */
const { Menu, Tray, app, nativeImage } = require("electron");
const path = require("path");
const locales = require("../locales");
const windows = require("./windows");
const { sendDropped } = require("./watcher");

let tray = null;

// the app shows its window, then runs the command of the menu bar ("upload" or "find")
const run = (command) => {
	windows.showMainWindow();
	windows.sendToMainWindow("command", command);
};

const buildMenu = (language) => {
	const t = (key) => locales.translate(language, key);

	return Menu.buildFromTemplate([
		{ label: t("tray.show"), click: () => windows.showMainWindow() },
		{ label: t("menu.upload"), click: () => run("upload") },
		{ label: t("menu.find"), click: () => run("find") },
		{ type: "separator" },
		{ label: t("menu.quit"), role: "quit" }
	]);
};

// creates the icon (on a Mac only) or translates its menu after a change of the language
const updateTray = (language) => {
	if (process.platform !== "darwin") return;

	if (!tray) {
		const image = nativeImage.createFromPath(path.join(__dirname, "..", "icon.png"));
		tray = new Tray(image.resize({ width: 18, height: 18 }));
		tray.setToolTip(app.name);
		tray.on("drop-files", (event, files) => {
			windows.showMainWindow();
			files.forEach(sendDropped);
		});
	}

	tray.setContextMenu(buildMenu(language));
};

module.exports = { updateTray };
