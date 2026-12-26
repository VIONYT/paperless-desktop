/* Takes the screenshots of the README into docs/screenshots with made-up documents:
 *
 *   npm run screenshots     (needs a display; on Linux use `xvfb-run -a npm run screenshots`)
 *
 * The app is built first. The pictures show the content of the window, the frame of the window
 * and the translucent sidebar depend on the system.
 */
const { _electron } = require("playwright-core");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startDemoServer } = require("./demoServer");

const OUT = path.join(__dirname, "..", "docs", "screenshots");

const main = async () => {
	const server = await startDemoServer();
	// an own folder: the sign in of the last time would skip the login
	const userData = fs.mkdtempSync(path.join(os.tmpdir(), "paperless-screenshots-"));
	const app = await _electron.launch({
		executablePath: require("electron"),
		args: [
			".",
			"--no-sandbox",
			"--use-mock-keychain",
			"--force-device-scale-factor=2",
			"--user-data-dir=" + userData
		]
	});

	try {
		const win = await app.firstWindow();
		const shot = (name) => win.screenshot({ path: path.join(OUT, name + ".png") });
		const resize = (width, height) =>
			app.evaluate(
				({ BrowserWindow }, size) => {
					const [window] = BrowserWindow.getAllWindows();
					window.setSize(size[0], size[1]);
				},
				[width, height]
			);
		const go = (hash) => win.evaluate((value) => (window.location.hash = value), hash);

		await win.waitForSelector("input[name=host]");
		await win.fill("input[name=host]", "https://paperless.example.com");
		await win.fill("input[name=username]", "jane");
		await win.fill("input[name=password]", "password");
		await shot("login");
		await win.fill("input[name=host]", "http://localhost:" + server.port);

		await win.click("button[type=submit]");
		await win.waitForSelector(".document-item");
		// the introduction of the first start
		await win.click(".tour-bubble .btn-default");
		await resize(1100, 720);
		await win.waitForTimeout(1500);
		await shot("documents");

		await go("#/document/1");
		await win.waitForSelector(".pdf-pages canvas", { timeout: 10000 });
		await win.waitForTimeout(800);
		await shot("document");

		await win.evaluate(() => document.documentElement.classList.add("dark"));
		await go("#/documents");
		await win.waitForSelector(".document-item");
		await win.waitForTimeout(1500);
		await shot("documents-dark");
	} finally {
		await app.close();
		server.close();
	}
};

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
