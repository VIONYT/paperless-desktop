import native from "./native";
import { setContext } from "./context";
import { fetchToken, getHost, getToken, normalizeHost } from "./api";
import { confirmInsecure } from "./dialogs";

const KEYS = ["settings.auth.username", "settings.auth.token", "settings.host"];

// IS SIGNED IN
export const isSignedIn = () => !!getToken() && getHost().length > 0;

// TELL MAIN: the main process attaches the token to the requests to the server
const tellMain = (host, token) => {
	native.send("login", { host: host, token: token });
	setContext({ signedIn: true });
};

const storeSignIn = (normalized, username, token) => {
	localStorage.setItem("settings.auth.username", username);
	localStorage.setItem("settings.auth.token", token);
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

// RESTORE SIGN IN: after the start of the app the main process does not know the token yet
export const restoreSignIn = () => {
	if (isSignedIn()) tellMain(getHost(), getToken());
};

// SIGN OUT
export const signOut = () => {
	KEYS.forEach((key) => localStorage.removeItem(key));
	native.send("login", null);
	setContext({ signedIn: false, document: false, tabs: false });
};
