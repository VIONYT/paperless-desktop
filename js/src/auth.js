import native from "./native";
import { setContext } from "./context";
import { fetchToken, getHost, normalizeHost } from "./api";
import { confirmAction, confirmInsecure } from "./dialogs";
import { clearDrafts, hasDrafts } from "./drafts";

const KEYS = ["settings.auth.username", "settings.auth.token", "settings.host"];

let signedIn = false;

// IS SIGNED IN
export const isSignedIn = () => signedIn;

// TELL MAIN: the main process attaches the token to the requests to the server
const tellMain = (host, token) => {
	signedIn = true;
	native.send("login", { host: host, token: token });
	setContext({ signedIn: true });
};

const storeSignIn = (normalized, username, token) => {
	localStorage.setItem("settings.auth.username", username);
	localStorage.setItem("settings.host", normalized);
	tellMain(normalized, token);

	return normalized;
};

// SIGN IN: exchanges the credentials for an API token, only the token is stored (not the password).
// Resolves to the address of the server, or to null if the user does not want an unencrypted
// connection. Rejects if the credentials are wrong.
export const signIn = async (host, username, password) => {
	const normalized = normalizeHost(host);
	if (!(await confirmInsecure(normalized))) return null;

	return storeSignIn(normalized, username, await fetchToken(normalized, username, password));
};

// SIGN IN WITH SSO: the user signs in on the web page of the server (OpenID Connect / OAuth).
// Resolves like signIn, or to null if the window is closed.
export const signInWithSso = async (host) => {
	const normalized = normalizeHost(host);
	if (!(await confirmInsecure(normalized))) return null;

	const token = await native.oauthLogin(normalized);
	return token && storeSignIn(normalized, "", token);
};

// RESTORE SIGN IN: the main process keeps the token encrypted, the app only learns the server.
// A token that an older version stored in the app is handed over to the main process once.
export const restoreSignIn = async () => {
	const oldToken = localStorage.getItem("settings.auth.token");
	if (oldToken) {
		localStorage.removeItem("settings.auth.token");
		tellMain(localStorage.getItem("settings.host") || "", oldToken);
	}

	const host = await native.session();
	if (!host) return;

	localStorage.setItem("settings.host", host);
	signedIn = true;
	setContext({ signedIn: true });
};

// the window starts again: asks before something that is not saved is lost
const canLeave = async () => {
	if (hasDrafts() && !(await confirmAction("document.discardTitle", "document.discard")))
		return false;

	clearDrafts();
	return true;
};

// SWITCH ACCOUNT: to a saved server. The window starts again, so nothing of the other server is left.
export const switchAccount = async (host) => {
	if (!(await canLeave()) || !(await native.useAccount(host))) return;

	localStorage.setItem("settings.host", host);
	window.location.hash = "#/documents";
	window.location.reload();
};

// ADD SERVER: the active server stays saved, the login page opens
export const leaveAccount = async () => {
	if (!(await canLeave())) return;

	native.send("leaveAccount");
	localStorage.removeItem("settings.host");
	window.location.hash = "#/login";
	window.location.reload();
};

// SIGN OUT
export const signOut = () => {
	signedIn = false;
	// the list of the last time (for offline) is not kept after signing out
	localStorage.removeItem("cache.documents." + getHost());
	KEYS.forEach((key) => localStorage.removeItem(key));
	native.send("login", null);
	setContext({ signedIn: false, document: false, tabs: false });
};
