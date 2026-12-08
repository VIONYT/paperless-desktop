/* Single sign-on: the user signs in on the web page of paperless-ngx (it offers the OpenID Connect /
 * OAuth providers of the server), then an API token is created with that web session. The window
 * has its own temporary session, nothing of it is kept. */
const { BrowserWindow, session } = require("electron");

const WAIT_MS = 10 * 60 * 1000;

// creates the token with the cookies of the web session, null while the user is not signed in yet
const createToken = async (ses, host) => {
	const [csrf] = await ses.cookies.get({ url: host, name: "csrftoken" });
	if (!csrf) return null;

	const response = await ses.fetch(host + "/api/profile/generate_auth_token/", {
		method: "POST",
		headers: { "X-CSRFToken": csrf.value, Referer: host + "/" },
		credentials: "include"
	});
	if (!response.ok) return null;

	const token = await response.json();
	return typeof token === "string" ? token : token.token || null;
};

// resolves to the API token, or to null if the window is closed
const oauthLogin = (host) =>
	new Promise((resolve, reject) => {
		const ses = session.fromPartition("oauth-" + Date.now());
		const win = new BrowserWindow({
			width: 520,
			height: 720,
			webPreferences: { session: ses, sandbox: true, contextIsolation: true }
		});
		let done = false;
		const finish = (fn, value) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			if (!win.isDestroyed()) win.destroy();
			fn(value);
		};
		const timer = setTimeout(() => finish(resolve, null), WAIT_MS);

		// the sign in is done as soon as the page of the server is not an /accounts/ page anymore
		// a token replaces the one before it, so only one call may run at a time (the page fires several
		// navigation events after the login)
		let checking = false;
		const check = async (event, url) => {
			if (checking || !url.startsWith(host + "/") || url.startsWith(host + "/accounts/"))
				return;
			checking = true;
			try {
				const token = await createToken(ses, host);
				if (token) finish(resolve, token);
			} catch (err) {
				finish(reject, err);
			} finally {
				checking = false;
			}
		};
		win.webContents.on("did-navigate", check);
		win.webContents.on("did-navigate-in-page", check);
		win.on("closed", () => finish(resolve, null));
		win.loadURL(host + "/accounts/login/").catch((err) => finish(reject, err));
	});

module.exports = { oauthLogin };
