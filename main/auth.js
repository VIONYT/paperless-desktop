/* The credentials of the paperless server. They are sent by the renderer after the login and
 * are attached to the requests to the server here, in the main process. The token is kept
 * encrypted with the keychain of the system (safeStorage), the renderer never stores it. */
const { safeStorage } = require("electron");
const Store = require("../store");
const { parseAuth } = require("./validate");

let auth = null;

const store = () => new Store({ configName: "credentials", defaults: {} });

// writes the credentials encrypted, or removes them; without a keychain nothing is kept
const save = (value) => {
	if (value && !safeStorage.isEncryptionAvailable()) return;

	const saved = value && {
		host: value.host,
		token: safeStorage.encryptString(value.token).toString("base64")
	};
	store().set("auth", saved);
};

const setAuth = (arg) => {
	auth = parseAuth(arg);
	save(auth);
};

// the credentials of the last sign in, once after the start
const loadAuth = () => {
	const saved = store().get("auth");
	if (!saved || !safeStorage.isEncryptionAvailable()) return;

	try {
		auth = parseAuth({
			host: saved.host,
			token: safeStorage.decryptString(Buffer.from(saved.token, "base64"))
		});
	} catch {
		auth = null;
	}
};

const getAuth = () => auth;

module.exports = { setAuth, getAuth, loadAuth };
