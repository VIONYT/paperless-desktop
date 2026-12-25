/* global window */
/* End-to-end test: starts the real app against a mock server. Run it with `npm run test:e2e`
 * (needs a display; on Linux use `xvfb-run -a npm run test:e2e`). */
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { _electron } = require("playwright-core");
const { startMockServer } = require("./mockServer");

let app = null;
let win = null;
let server = null;
const errors = [];
const fs = require("fs");
const os = require("os");
const path = require("path");
// the data of the app stays in this folder, so a second start finds the sign in again
const userData = fs.mkdtempSync(path.join(os.tmpdir(), "paperless-e2e-"));
const launch = () =>
	_electron.launch({
		executablePath: require("electron"),
		// no keychain prompts on a CI machine
		args: [".", "--no-sandbox", "--use-mock-keychain", "--user-data-dir=" + userData]
	});

before(async () => {
	server = await startMockServer();
	app = await launch();
	// what the app prints (errors of the main process) is shown in the log of a failed run
	app.process().stderr.on("data", (data) => process.stderr.write("[app] " + data));
	win = await app.firstWindow();
	win.on("pageerror", (error) => errors.push(String(error)));
	win.on("console", (message) => message.type() === "error" && errors.push(message.text()));
});

after(async () => {
	if (app) await app.close();
	if (server) server.close();
});

const go = async (hash) => {
	await win.evaluate((value) => (window.location.hash = value), hash);
};

test("signs in with the mock server", async () => {
	await win.waitForSelector("input[name=host]", { timeout: 15000 }).catch(async (error) => {
		throw new Error(
			error.message +
				"\nerrors: " +
				errors.join(" | ") +
				"\npage: " +
				(await win.content()).slice(0, 1500)
		);
	});
	await win.fill("input[name=host]", "http://localhost:" + server.port);
	await win.fill("input[name=username]", "user");
	await win.fill("input[name=password]", "password");
	await win.click("button[type=submit]");

	await win.waitForSelector(".list-filters");
	assert.strictEqual(await win.locator(".document-item").count(), 1);
});

test("sorts the list by the server", async () => {
	await win.selectOption(".list-filters select >> nth=0", "title");
	await win.waitForTimeout(500);

	assert.ok(server.requests.some((request) => request.includes("ordering=title")));
});

test("the management page shows the tasks of the new API and survives a 403", async () => {
	await go("#/manage");
	await win.click('button:has-text("Tasks")');
	await win.waitForSelector("tbody tr");
	assert.match(await win.locator("tbody tr").first().innerText(), /scan\.pdf\s+SUCCESS/);

	await win.click('button:has-text("Users")');
	await win.waitForTimeout(500);
	assert.ok(await win.locator(".banner").count(), "the user is told, not signed out");
	await win.click('button:has-text("Trash")');
	await win.waitForSelector("tbody tr");
});

test("a document shows the PDF, the versions and the notes", async () => {
	await go("#/document/1");
	await win.waitForSelector(".pdf-pages canvas", { timeout: 10000 });
	assert.strictEqual(await win.locator('button:has-text("Latest")').count(), 1);
	assert.strictEqual(await win.locator(".document-extras p").count(), 1);
});

test("a missing right (403) does not sign the user out", async () => {
	// the message box of the app is a native dialog, it is answered by the test
	await app.evaluate(({ dialog }) => {
		dialog.showMessageBox = async () => ({ response: 0 });
	});
	await win.fill(".document-extras textarea", "a note");
	await win.click('.document-extras button:has-text("Add Note")');
	await win.waitForTimeout(800);

	assert.strictEqual(await win.evaluate(() => window.location.hash), "#/document/1");
	assert.strictEqual(await win.locator(".pdf-pages canvas").count(), 1);
});

test("the toolbar stays in one row at the smallest window width", async () => {
	await go("#/document/1");
	await win.waitForSelector(".toolbar-items .btn");
	const width = await app.evaluate(({ BrowserWindow }) => {
		const [window] = BrowserWindow.getAllWindows();
		const [minimum] = window.getMinimumSize();
		window.setSize(minimum, 700);
		return minimum;
	});
	await win.waitForTimeout(300);

	assert.ok(width >= 800, "the signed in window has a minimum width for the toolbar");
	const tops = await win
		.locator(".toolbar-header .btn")
		.evaluateAll((buttons) =>
			buttons.map((button) => Math.round(button.getBoundingClientRect().top))
		);
	assert.strictEqual(new Set(tops).size, 1, "all buttons are in one row: " + tops);
});

test("the reminders come from the custom field", async () => {
	await go("#/reminders");
	await win.waitForSelector("tbody tr");
	assert.strictEqual(await win.locator("tbody tr").count(), 1);
});

test("the sign in is still there after quitting and starting the app again", async () => {
	await app.close();
	app = await launch();
	win = await app.firstWindow();

	await win.waitForSelector(".list-filters", { timeout: 15000 });
	assert.strictEqual(await win.locator("input[name=host]").count(), 0);
});

test("no errors in the console except the expected 403", () => {
	assert.deepStrictEqual(
		errors.filter((message) => !message.includes("403")),
		[]
	);
});
