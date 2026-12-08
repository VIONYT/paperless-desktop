/* Update check: asks GitHub for the latest release and offers the download page.
 * (A real auto-update of macOS needs a signed app, see "Releases" in the README.) */
const { app, dialog, net, shell } = require("electron");
const locales = require("../locales");
const Store = require("../store");

const LATEST = "https://api.github.com/repos/VIONYT/paperless-desktop/releases/latest";

// is version `a` ("0.2.0" or "v0.2.0") newer than `b`?
const isNewer = (a, b) => {
	const parts = (v) => String(v).replace(/^v/, "").split(".").map(Number);
	const [x, y] = [parts(a), parts(b)];

	for (let i = 0; i < 3; i++) {
		if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
	}

	return false;
};

// the latest release, or null if it can't be loaded
const fetchLatest = async () => {
	try {
		const response = await net.fetch(LATEST, {
			headers: { Accept: "application/vnd.github+json" }
		});
		const release = response.ok ? await response.json() : null;

		return release && /^https:\/\/github\.com\//.test(release.html_url) ? release : null;
	} catch {
		return null;
	}
};

// `manual`: the user asked for it, so "up to date" and errors are shown as well
const checkForUpdates = async (language, manual) => {
	const t = (key) => locales.translate(language, key);
	const release = await fetchLatest();
	const newer = release && isNewer(release.tag_name, app.getVersion());
	if (!newer && !manual) return;

	// "Later" in the check at the start: this version is not offered again, only by the menu
	const store = new Store({ configName: "updates", defaults: {} });
	if (newer && !manual && store.get("declined") === release.tag_name) return;

	const result = await dialog.showMessageBox({
		type: "info",
		message: t(newer ? "update.available" : release ? "update.upToDate" : "update.failed"),
		detail: newer ? release.tag_name : "",
		buttons: newer ? [t("update.download"), t("update.later")] : ["OK"],
		defaultId: 0,
		cancelId: newer ? 1 : 0
	});

	if (newer && result.response === 0) shell.openExternal(release.html_url);
	else if (newer) store.set("declined", release.tag_name);
};

module.exports = { checkForUpdates, isNewer };
