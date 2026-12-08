/* A document as a file on this computer, for Quick Look, the share menu and the default app
 * (where it can be printed). The file is downloaded from the active server to a temporary folder. */
const { BrowserWindow, ShareMenu, app, net, shell } = require("electron");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { getAuth } = require("./auth");
const { isDocumentId } = require("./validate");

// only these are opened by the default app, a program or script is never started from here
const SAFE_TYPES =
	/\.(pdf|png|jpe?g|gif|tiff?|webp|bmp|txt|csv|rtf|docx?|odt|xlsx?|ods|pptx?|odp)$/i;

const FOLDER = path.join(os.tmpdir(), "paperless-desktop");

// the documents are private: they are removed when the app quits (and what a crash left behind)
const removeFiles = () => fs.rmSync(FOLDER, { recursive: true, force: true });
removeFiles();
app.on("will-quit", removeFiles);

// the name of the file the server suggests, without any folders
const fileName = (id, response) => {
	const match = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(
		response.headers.get("content-disposition") || ""
	);

	let name = id + ".pdf";
	try {
		if (match) name = path.basename(decodeURIComponent(match[1]));
	} catch {
		// a broken name (e.g. a lone "%") keeps the default
	}

	return name === "." || name === ".." || name === "" ? id + ".pdf" : name;
};

// downloads the document, resolves to the path of the file or null
const download = async (id) => {
	const auth = getAuth();
	if (!auth || !isDocumentId(id)) return null;

	const response = await net.fetch(auth.host + "/api/documents/" + id + "/download/", {
		headers: { Authorization: "Token " + auth.token }
	});
	if (!response.ok) return null;

	// one folder per document, so documents with the same file name do not collide
	const folder = path.join(FOLDER, String(id));
	fs.mkdirSync(folder, { recursive: true });
	const file = path.join(folder, fileName(id, response));
	fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));

	return file;
};

// `action`: "quicklook" (macOS), "share" (macOS) or "open" (the default app)
const showDocument = async (event, args) => {
	if (!args || !["quicklook", "share", "open"].includes(args.action)) return false;

	const file = await download(args.id);
	if (!file) return false;

	const window = BrowserWindow.fromWebContents(event.sender);
	if (args.action === "quicklook" && process.platform === "darwin") window.previewFile(file);
	else if (args.action === "share" && process.platform === "darwin")
		new ShareMenu({ filePaths: [file] }).popup();
	else if (args.action === "open" && SAFE_TYPES.test(file))
		return (await shell.openPath(file)) === "";
	else if (args.action === "open") return false;

	return true;
};

module.exports = { showDocument };
