/* The watched folder: documents that are put into it (e.g. by a scanner) are uploaded to paperless
 * and moved to the subfolder "Uploaded" afterwards. The renderer does the upload, so the progress
 * widget and the errors work as always. */
const { BrowserWindow, dialog, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");
const Store = require("../store");
const { getAuth } = require("./auth");
const windows = require("./windows");

const INTERVAL = 5000;
// a file that was changed a moment ago may still be written by the scanner
const SETTLE_MS = 3000;
const MAX_BYTES = 100 * 1024 * 1024;
const DONE_FOLDER = "Uploaded";
const TYPES = /\.(pdf|png|jpe?g|gif|tiff?|webp|txt|csv|docx?|odt|xlsx?|ods|pptx?|odp)$/i;

const store = () => new Store({ configName: "watch", defaults: {} });

// the files that were sent to the app (name -> path), they are not sent again until the next start
const handled = new Map();

const isReady = (file) => {
	const stat = fs.statSync(file, { throwIfNoEntry: false });

	return (
		!!stat && stat.isFile() && stat.size <= MAX_BYTES && Date.now() - stat.mtimeMs > SETTLE_MS
	);
};

const scan = () => {
	const folder = store().get("folder");
	if (!folder || !getAuth()) return;

	let names;
	try {
		names = fs.readdirSync(folder);
	} catch {
		return;
	}

	names
		.filter((name) => !name.startsWith(".") && TYPES.test(name))
		.map((name) => [name, path.join(folder, name)])
		.filter(([, file]) => !handled.has(file) && isReady(file))
		.forEach(([name, file]) => {
			handled.set(file, name);
			windows.sendToMainWindow("watchedFile", {
				name,
				path: file,
				data: fs.readFileSync(file)
			});
		});
};

// the file is uploaded: it moves out of the folder so nothing is uploaded twice
const archive = (file) => {
	const target = path.join(path.dirname(file), DONE_FOLDER);
	fs.mkdirSync(target, { recursive: true });

	const taken = fs.existsSync(path.join(target, path.basename(file)));
	const name = taken ? Date.now() + "-" + path.basename(file) : path.basename(file);
	fs.renameSync(file, path.join(target, name));
};

// the folder of the settings: "get", "choose" (a dialog) or "clear"; resolves to the folder or null
const watchFolder = async (event, action) => {
	const data = store();
	if (action === "clear") data.set("folder", null);
	if (action === "choose") {
		const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
			properties: ["openDirectory", "createDirectory"]
		});
		if (!result.canceled) data.set("folder", result.filePaths[0]);
	}

	return data.get("folder") || null;
};

const startWatcher = () => {
	ipcMain.handle("watchFolder", watchFolder);
	// only files that were handed to the app are archived, the renderer can not name other paths
	ipcMain.on("watchedResult", (event, args) => {
		if (args && args.ok === true && handled.has(args.path)) archive(args.path);
	});
	setInterval(scan, INTERVAL);
};

// a file that was dropped on the icon in the menu bar: uploaded, but not moved
const sendDropped = (file) => {
	const stat = fs.statSync(file, { throwIfNoEntry: false });
	if (!getAuth() || !stat || !stat.isFile() || stat.size > MAX_BYTES || !TYPES.test(file)) return;

	windows.sendToMainWindow("watchedFile", {
		name: path.basename(file),
		path: file,
		data: fs.readFileSync(file)
	});
};

module.exports = { startWatcher, sendDropped };
