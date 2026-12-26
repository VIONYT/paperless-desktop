/* The windows of the app. */
const { app, BrowserWindow, dialog } = require("electron");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const Store = require("../store");
const { translate } = require("./menu");

// Debug builds open the DevTools. They are enabled by the environment variable PAPERLESS_DEBUG=1,
// the command line flag --debug or a "debug.flag" file in the app (see `npm run package:debug`).
const DEBUG =
	process.env.PAPERLESS_DEBUG === "1" ||
	process.argv.includes("--debug") ||
	fs.existsSync(path.join(__dirname, "..", "debug.flag"));

const APP_URL = pathToFileURL(path.join(__dirname, "..", "index.html")).href;

// The toolbar of the signed in app (navigation and the buttons of a document) needs this width,
// narrower it would be cut off. The login is a small window.
const APP_MIN_WIDTH = 840;
const LOGIN_MIN_WIDTH = 400;

let mainWindow = null;
let modalWindow = null;

// The renderer is isolated: no access to Node.js or Electron, only the functions of preload.js.
const webPreferences = () => ({
	preload: path.join(__dirname, "..", "preload.js"),
	sandbox: true,
	contextIsolation: true,
	nodeIntegration: false,
	webSecurity: true
});

// the app never opens other windows and never leaves its own page
const lockNavigation = (webContents) => {
	webContents.setWindowOpenHandler(() => ({ action: "deny" }));
	webContents.on("will-navigate", (event, url) => {
		if (!url.startsWith(APP_URL)) event.preventDefault();
	});
};

// On a Mac the sidebar is translucent: the system material for sidebars shows the desktop behind the
// window (materials.md: "Choose materials ... based on semantic meaning"). The material is only
// visible where the page is transparent, see "vibrancy" in css/main.css.
const vibrancy = () =>
	process.platform === "darwin"
		? { vibrancy: "sidebar", visualEffectState: "followWindow", backgroundColor: "#00000000" }
		: {};

const getMainWindow = () => mainWindow;

const sendToMainWindow = (channel, data) => {
	if (mainWindow) mainWindow.webContents.send(channel, data);
};

const store = () =>
	new Store({
		configName: "user-preferences",
		defaults: { windowBounds: { width: 500, height: 520 } }
	});

// the app has something that is not saved and would be closed (or loaded again): the user decides
const askBeforeUnload = (event) => {
	const answer = dialog.showMessageBoxSync(mainWindow, {
		type: "question",
		message: translate("document.discardTitle"),
		buttons: [translate("document.discard"), translate("common.cancel")],
		// Cancel is the default and the way out (Escape)
		defaultId: 1,
		cancelId: 1
	});
	// here this means: do not listen to the page, close it
	if (answer === 0) event.preventDefault();
};

const createMainWindow = () => {
	const preferences = store();
	const { width, height } = preferences.get("windowBounds");

	mainWindow = new BrowserWindow({
		width: width,
		height: height,
		minWidth: LOGIN_MIN_WIDTH,
		minHeight: 200,
		center: true,
		titleBarStyle: "hidden",
		// vertically centers the window buttons in the toolbar of the title bar
		trafficLightPosition: { x: 16, y: 20 },
		...vibrancy(),
		webPreferences: webPreferences()
	});

	mainWindow.webContents.on("will-prevent-unload", askBeforeUnload);
	mainWindow.loadURL(APP_URL);
	if (DEBUG) mainWindow.webContents.openDevTools();

	mainWindow.on("close", () => preferences.set("windowBounds", mainWindow.getBounds()));
	mainWindow.on("closed", () => {
		mainWindow = null;
	});

	return mainWindow;
};

const openModal = (route, width, height) => {
	// a dialog that is still open would lose its reference and could not be closed anymore
	closeModal();
	modalWindow = new BrowserWindow({
		parent: mainWindow,
		modal: true,
		width: width,
		height: height,
		webPreferences: webPreferences()
	});

	modalWindow.loadURL(APP_URL + "#" + route);
	if (DEBUG) modalWindow.webContents.openDevTools();
};

const closeModal = () => {
	if (modalWindow) modalWindow.destroy();
	modalWindow = null;
};

const resizeMainWindow = (width, height) => {
	if (!mainWindow) return;

	// the minimum first, so the new size is never below it
	mainWindow.setMinimumSize(width >= APP_MIN_WIDTH ? APP_MIN_WIDTH : LOGIN_MIN_WIDTH, 200);
	mainWindow.setSize(width, height, false);
	mainWindow.center();
};

// shows the window, a closed one is created again (the app stays open on a Mac)
const showMainWindow = () => {
	if (mainWindow) mainWindow.show();
	else createMainWindow();
};

// every window that is created is locked, e.g. also the ones of the DevTools
app.on("web-contents-created", (event, webContents) => lockNavigation(webContents));

module.exports = {
	createMainWindow,
	getMainWindow,
	sendToMainWindow,
	openModal,
	closeModal,
	resizeMainWindow,
	showMainWindow
};
