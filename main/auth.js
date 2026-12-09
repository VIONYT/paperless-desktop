/* The credentials of the paperless servers. They are sent by the renderer after the login and
 * are attached to the requests to the active server here, in the main process. All saved servers
 * are kept with their token encrypted by the keychain of the system (safeStorage), the renderer
 * never stores a token. If the keychain is not available (e.g. an unsigned app that may not use
 * it), the token is kept in a file that only the user can read, so the sign in survives a restart. */
const { safeStorage } = require("electron");
const Store = require("../store");
const { parseAuth } = require("./validate");

// the signed in server: { host, token }, null if there is none
let auth = null;
// the saved servers: { host: token encrypted, as base64 }, or "plain:" and the token as base64
let accounts = {};

const PLAIN = "plain:";

const store = () => new Store({ configName: "credentials", defaults: {} });

// writes the servers and the active one
const save = () => store().set("accounts", { list: accounts, active: auth && auth.host });

// shortcut: without a keychain the token is only protected by the rights of the file (0600), as
// in version 0.1.0; upgrade when a signed app can use the keychain everywhere
const encrypt = (token) => {
	if (safeStorage.isEncryptionAvailable())
		return safeStorage.encryptString(token).toString("base64");

	console.warn("The keychain is not available, the token is kept in a private file.");
	return PLAIN + Buffer.from(token).toString("base64");
};

const decryptToken = (saved) =>
	saved.startsWith(PLAIN)
		? Buffer.from(saved.slice(PLAIN.length), "base64").toString()
		: safeStorage.decryptString(Buffer.from(saved, "base64"));

const decrypt = (host) => {
	try {
		return parseAuth({ host, token: decryptToken(accounts[host]) });
	} catch (error) {
		console.warn("The saved token of " + host + " cannot be read:", error.message);
		return null;
	}
};

// the server of a sign in is saved and active; no argument signs out of the active server
const setAuth = (arg) => {
	const parsed = parseAuth(arg);

	if (parsed) accounts[parsed.host] = encrypt(parsed.token);
	else if (auth) delete accounts[auth.host];

	auth = parsed;
	save();
};

// the credentials that were saved, once after the start
const loadAuth = () => {
	const saved = store().get("accounts");
	if (!saved) return;

	accounts = saved.list || {};
	auth = saved.active && accounts[saved.active] ? decrypt(saved.active) : null;
};

// the active server is not used anymore (to sign in at another one), it stays saved
const leaveAuth = () => {
	auth = null;
	save();
};

// switches to a saved server, resolves to it or null
const useAccount = (host) => {
	auth = accounts[host] ? decrypt(host) : null;
	save();

	return auth && auth.host;
};

const forgetAccount = (host) => {
	delete accounts[host];
	if (auth && auth.host === host) auth = null;
	save();
};

const listAccounts = () => ({ active: auth && auth.host, hosts: Object.keys(accounts) });

const getAuth = () => auth;

module.exports = { setAuth, getAuth, loadAuth, leaveAuth, useAccount, forgetAccount, listAccounts };
