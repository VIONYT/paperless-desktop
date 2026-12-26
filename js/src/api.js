import axios from "axios";
import { isAtLeast } from "./http.mjs";

export { isAuthError } from "./http.mjs";

// Helpers to talk to the REST API of paperless-ngx.
//
// The credentials are exchanged for an API token (POST /api/token/). The token is not added
// here: the main process attaches it to every request to the server (see main/session.js).

// a page size that is large enough to load all tags / correspondents at once
export const MAX_PAGE_SIZE = 100000;

// GET HOST: the URL of the server, without a trailing slash
export const getHost = () => (localStorage.getItem("settings.host") || "").replace(/\/+$/, "");

// NORMALIZE HOST: adds a scheme if missing and removes trailing slashes
export const normalizeHost = (value) => {
	const host = (value || "").trim();

	return (/^https?:\/\//i.test(host) || host.length === 0 ? host : "http://" + host).replace(
		/\/+$/,
		""
	);
};

// the server tells its version with every answer
let serverVersion = null;

// SERVER HAS: is the server at least this version? For filters that older servers ignore without a word.
export const serverHas = (version) => isAtLeast(serverVersion, version);

// A request that reads is tried again (twice) if the network or the server fails for a moment
axios.interceptors.response.use(
	(response) => {
		serverVersion = response.headers["x-version"] || serverVersion;
		return response;
	},
	async (err) => {
		const config = err.config;
		const transient = !err.response || [502, 503, 504].includes(err.response.status);
		const tries = (config && config.tries) || 0;
		if (!config || config.method !== "get" || !transient || tries >= 2) throw err;

		config.tries = tries + 1;
		await new Promise((resolve) => window.setTimeout(resolve, 600 * config.tries));

		return axios(config);
	}
);

// REQUEST: axios request to the server, `config.url` is the path of the API, e.g. "/api/documents/"
export const request = (config) =>
	axios({
		...config,
		url: getHost() + config.url,
		headers: { Accept: "application/json", ...config.headers }
	});

// FETCH TOKEN: exchanges user name and password for an API token
export const fetchToken = async (host, username, password) => {
	const result = await axios({
		method: "post",
		url: normalizeHost(host) + "/api/token/",
		headers: { Accept: "application/json" },
		data: { username: username, password: password }
	});

	if (!result.data || !result.data.token) throw new Error("No token received");

	return result.data.token;
};

// URLS of a document: the thumbnail, the preview (PDF or image) and the original file
// `version` (the date of the last change) makes a changed thumbnail, e.g. after rotating, load again
export const thumbnailUrl = (id, version = "") =>
	getHost() +
	"/api/documents/" +
	id +
	"/thumb/" +
	(version ? "?v=" + encodeURIComponent(version) : "");

// a query string for the options of a document URL, e.g. "?original=true&version=3"
const query = (options) => {
	const params = new URLSearchParams(Object.entries(options).filter(([, value]) => value));
	return params.size > 0 ? "?" + params : "";
};

// `version`: the id of a version of the document, the latest one if there is none
export const previewUrl = (id, version) =>
	getHost() + "/api/documents/" + id + "/preview/" + query({ version });

export const downloadUrl = (id, original, version) =>
	getHost() +
	"/api/documents/" +
	id +
	"/download/" +
	query({ original: original && "true", version });
