/* Network settings of the app: authentication, cross origin requests and permissions. */
const { session } = require("electron");
const { getAuth } = require("./auth");
const { isServerUrl } = require("./validate");

const CORS_HEADERS = {
	"access-control-allow-origin": ["*"],
	"access-control-allow-headers": ["content-type, accept, authorization"],
	// the version of the server
	"access-control-expose-headers": ["x-version"],
	"access-control-allow-methods": ["GET, POST, PUT, PATCH, DELETE, OPTIONS"]
};

// is the request meant for the paperless server?
const isServerRequest = (url) => {
	const auth = getAuth();
	return auth !== null && isServerUrl(url, auth.host);
};

// removes headers of the server that would collide with ours (names are case insensitive)
const withoutHeaders = (headers, names) =>
	Object.keys(headers)
		.filter((name) => !names.includes(name.toLowerCase()))
		.reduce((result, name) => ({ ...result, [name]: headers[name] }), {});

// Images and PDFs are loaded by the browser itself, so the API token is attached here. It is
// only sent to the configured paperless server, never to any other host.
const addToken = (details, callback) => {
	const headers = { ...details.requestHeaders };
	if (isServerRequest(details.url)) headers.Authorization = "Token " + getAuth().token;

	callback({ requestHeaders: headers });
};

const isThumbnail = (details) =>
	details.method === "GET" && details.statusCode === 200 && details.url.includes("/thumb/");

// The app is loaded from a file, so the paperless server is a foreign origin. The server does not
// know our app, so the answers are allowed here instead of switching off the web security.
const allowServerAnswers = (details, callback) => {
	if (!isServerRequest(details.url)) return callback({});

	const names = Object.keys(CORS_HEADERS).concat(isThumbnail(details) ? ["cache-control"] : []);
	const headers = withoutHeaders(details.responseHeaders, names);
	// thumbnails rarely change: they are kept for a week, so the list also shows them offline
	const cache = isThumbnail(details) ? { "cache-control": ["private, max-age=604800"] } : {};
	callback({ responseHeaders: { ...headers, ...CORS_HEADERS, ...cache } });
};

// the app only needs notifications (reminders) and to copy share links, nothing else is granted
const ALLOWED = ["notifications", "clipboard-sanitized-write"];

const allowNeededOnly = (webContents, permission, callback) => {
	callback(ALLOWED.includes(permission));
};

const setupSession = () => {
	const { webRequest } = session.defaultSession;

	webRequest.onBeforeSendHeaders(addToken);
	webRequest.onHeadersReceived(allowServerAnswers);
	session.defaultSession.setPermissionRequestHandler(allowNeededOnly);
};

module.exports = { setupSession };
