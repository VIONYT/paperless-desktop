/* Tests of the main process with a fake `electron`: the keychain (safeStorage) and the watched folder. */
const { test, mock } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const userData = fs.mkdtempSync(path.join(os.tmpdir(), "paperless-test-"));
const handlers = {};
const sent = [];
let signedIn = true;
let keychain = true;

// fake modules: the real ones need a running Electron
const fake = (name, exports) => {
	const file = require.resolve(name);
	require.cache[file] = { id: file, filename: file, loaded: true, exports };
};
fake("electron", {
	app: { getPath: () => userData },
	safeStorage: {
		isEncryptionAvailable: () => keychain,
		encryptString: (text) => Buffer.from(text).reverse(),
		decryptString: (buffer) => Buffer.from(buffer).reverse().toString()
	},
	ipcMain: {
		handle: (name, fn) => (handlers[name] = fn),
		on: (name, fn) => (handlers[name] = fn)
	},
	dialog: {},
	BrowserWindow: {}
});
fake("../main/windows", {
	getMainWindow: () => ({ webContents: { isLoading: () => false } }),
	sendToMainWindow: (channel, data) => sent.push({ channel, data })
});
const auth = require("../main/auth");
const authFile = require.resolve("../main/auth");

test("forgetting the active server keeps the others and survives a restart", () => {
	auth.setAuth({ host: "https://a.example", token: "token-a" });
	auth.setAuth({ host: "https://b.example", token: "token-b" });
	assert.strictEqual(auth.getAuth().host, "https://b.example");

	auth.forgetAccount("https://b.example");
	assert.strictEqual(auth.getAuth(), null);
	assert.deepStrictEqual(auth.listAccounts().hosts, ["https://a.example"]);

	assert.strictEqual(auth.useAccount("https://a.example"), "https://a.example");
	assert.strictEqual(auth.getAuth().token, "token-a");

	// a new start reads the encrypted file again
	delete require.cache[authFile];
	const restarted = require("../main/auth");
	restarted.loadAuth();
	assert.strictEqual(restarted.getAuth().token, "token-a");
	assert.ok(
		!fs.readFileSync(path.join(userData, "credentials.json"), "utf8").includes("token-a")
	);

	// the watcher below gets the version with the switch for "signed in"
	fake("../main/auth", { ...restarted, getAuth: () => (signedIn ? restarted.getAuth() : null) });
});

test("without a keychain the sign in is still kept, in a file only the user can read", () => {
	keychain = false;
	delete require.cache[authFile];
	const first = require("../main/auth");
	first.setAuth({ host: "https://c.example", token: "token-c" });

	delete require.cache[authFile];
	const restarted = require("../main/auth");
	restarted.loadAuth();
	assert.strictEqual(restarted.getAuth().token, "token-c");
	assert.strictEqual(fs.statSync(path.join(userData, "credentials.json")).mode & 0o777, 0o600);

	keychain = true;
	// the watcher below gets the version with the switch for "signed in"
	fake("../main/auth", { ...restarted, getAuth: () => (signedIn ? restarted.getAuth() : null) });
});

test("the watched folder uploads a file once and moves it only after a success", async () => {
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), "paperless-watch-"));
	const file = path.join(folder, "scan.pdf");
	fs.writeFileSync(file, "data");
	fs.utimesSync(file, new Date(2000, 0, 1), new Date(2000, 0, 1));
	fs.writeFileSync(path.join(userData, "watch.json"), JSON.stringify({ folder }));

	mock.timers.enable({ apis: ["setInterval"] });
	const watcher = require("../main/watcher");
	watcher.startWatcher();
	mock.timers.reset();

	await watcher.scan();
	await watcher.scan();
	assert.strictEqual(sent.length, 1, "sent once, not twice");

	handlers.watchedResult({}, { ok: false, path: file });
	assert.ok(fs.existsSync(file), "a failed upload leaves the file");

	handlers.watchedResult({}, { ok: true, path: path.join(folder, "other.pdf") });
	assert.ok(fs.existsSync(file), "paths that were not sent are ignored");

	handlers.watchedResult({}, { ok: true, path: file });
	assert.ok(!fs.existsSync(file));
	assert.ok(fs.existsSync(path.join(folder, "Uploaded", "scan.pdf")));
});

test("nothing is sent when nobody is signed in", async () => {
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), "paperless-watch-"));
	const file = path.join(folder, "late.pdf");
	fs.writeFileSync(file, "data");
	fs.utimesSync(file, new Date(2000, 0, 1), new Date(2000, 0, 1));
	fs.writeFileSync(path.join(userData, "watch.json"), JSON.stringify({ folder }));
	signedIn = false;
	const before = sent.length;

	await require("../main/watcher").scan();
	assert.strictEqual(sent.length, before);
});
