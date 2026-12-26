/* global window, document */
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
	// the number at the dock icon can not be read on Linux
	await app.evaluate(({ app: electron }) => {
		electron.setBadgeCount = (count) => (electron.badge = count);
	});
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

test("a search keeps its query on the next page, after coming back and until it is cleared", async () => {
	await win.fill(".search-bar input", "many");
	await win.press(".search-bar input", "Enter");
	await win.waitForSelector('.document-item:has-text("Second hit")');
	assert.strictEqual(await win.locator('.document-item:has-text("Not a hit")').count(), 0);

	await go("#/reminders");
	await win.waitForSelector(".search-bar", { state: "detached" });
	await go("#/documents");
	await win.waitForSelector('.document-item:has-text("Second hit")');
	assert.strictEqual(await win.inputValue(".search-bar input"), "many");

	await win.fill(".search-bar input", "");
	await win.press(".search-bar input", "Backspace");
	await win.waitForSelector('.document-item:has-text("Second hit")', { state: "detached" });
});

test("a bulk edit loads the documents again when the task of the server is finished", async () => {
	await win.hover(".document-item");
	await win.click(".document-item-check");
	const start = server.requests.length;
	await win.click('button:has-text("Rotate")');

	const requests = () => server.requests.slice(start);
	const reloaded = () => requests().findIndex((request) => request.includes("id__in="));
	for (let i = 0; i < 50 && reloaded() < 0; i += 1) await win.waitForTimeout(100);

	assert.ok(reloaded() > 0, "the documents were loaded again");
	const polls = requests()
		.slice(0, reloaded())
		.filter((request) => request.includes("task_id=bulk"));
	assert.strictEqual(polls.length, 3);
	await win.keyboard.press("Escape");
});

test("the inbox filters the list and shows its number", async () => {
	await win.waitForSelector('.sidebar-inbox:has-text("1")');
	assert.strictEqual(await app.evaluate(({ app: electron }) => electron.badge), 1);

	await win.click(".sidebar-inbox");
	await win.waitForSelector(".sidebar-inbox.active");
	assert.ok(
		server.requests.some((r) => r.includes("ordering") && r.includes("is_in_inbox=true"))
	);
	await win.click(".sidebar-inbox.active");
	await win.waitForSelector(".sidebar-inbox:not(.active)");
});

test("the list is filtered by a custom field", async () => {
	const asked = (query) =>
		win.waitForRequest(
			(r) => new URL(r.url()).searchParams.get("custom_field_query") === query
		);

	const byAmount = asked('[10,"gte","10"]');
	await win.selectOption('select[aria-label="All custom fields"]', { label: "Amount" });
	await win.fill('.list-filters input[aria-label="Amount"]', "10");
	await win.press('.list-filters input[aria-label="Amount"]', "Enter");
	await byAmount;

	const byState = asked('[12,"exact","a"]');
	await win.selectOption('select[aria-label="All custom fields"]', { label: "State" });
	await win.selectOption('select[aria-label="State"]', { label: "Open" });
	await byState;

	await win.click('.list-filters button:has-text("Reset")');
	await win.waitForSelector('select[aria-label="State"]', { state: "detached" });
});

test("a document is filed: suggestions, archive number, custom fields, out of the inbox", async () => {
	await go("#/document/1");
	// the suggestions are there from the start, because the document is in the inbox
	await win.click('.suggested button:has-text("ACME")');
	await win.click('.suggested button:has-text("Tax")');
	await win.click('button:has-text("Next Number")');
	await win.waitForFunction(
		() => document.querySelector("input[name=archive_serial_number]").value === "42"
	);
	assert.strictEqual(await win.locator('.custom-field:has-text("Reminder")').count(), 0);
	assert.strictEqual(await win.inputValue('.custom-field input[aria-label="Amount"]'), "12.30");
	await win.fill('.custom-field input[aria-label="Amount"]', "99.5");
	await win.selectOption('select[aria-label="Add field…"]', { label: "State" });
	await win.selectOption('.custom-field select[aria-label="State"]', { label: "Open" });
	await win.fill("input[name=title]", "Filed");
	await win.click('button:has-text("Done")');
	await win.waitForSelector('button:has-text("Done")', { state: "detached" });

	const doc = server.saved();
	assert.deepStrictEqual(
		[doc.title, doc.correspondent, doc.tags, doc.archive_serial_number],
		["Filed", 7, [6], 42]
	);
	assert.deepStrictEqual(doc.custom_fields, [
		{ field: 9, value: "2099-01-01" },
		{ field: 10, value: "EUR99.50" },
		{ field: 12, value: "a" }
	]);
	assert.strictEqual(await win.inputValue("input[name=title]"), "Filed", "the form shows it");
	await win.waitForFunction(() => document.querySelector(".tab-item.active"));
	for (let i = 0; i < 20 && (await app.evaluate(({ app: a }) => a.badge)) !== 0; i += 1)
		await win.waitForTimeout(100);
	assert.strictEqual(await app.evaluate(({ app: a }) => a.badge), 0);
});

test("a save that fails tells why and keeps what was typed", async () => {
	await app.evaluate(({ dialog }) => {
		dialog.showMessageBox = async (window, options) => {
			dialog.last = options;
			return { response: 0 };
		};
	});
	await win.fill("input[name=title]", "Not saved yet");
	await win.fill("input[name=archive_serial_number]", "7");
	await win.click(".toolbar-items .btn-primary");
	for (let i = 0; i < 20 && !(await app.evaluate(({ dialog }) => dialog.last)); i += 1)
		await win.waitForTimeout(100);

	assert.strictEqual((await app.evaluate(({ dialog }) => dialog.last)).detail, "taken");
	assert.strictEqual(await win.inputValue("input[name=title]"), "Not saved yet");
	await go("#/documents");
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

test("a share link has an end and can be deleted", async () => {
	const posted = win.waitForRequest(
		(request) => request.method() === "POST" && request.url().endsWith("/api/share_links/")
	);
	await win.click('.share-links button:has-text("Create Share Link")');
	const { expiration } = (await posted).postDataJSON();
	const days = (new Date(expiration) - Date.now()) / 86400000;
	assert.ok(days > 6.9 && days <= 7, "7 days: " + expiration);

	await win.waitForSelector('.share-link:has-text("/share/abc")');
	await win.waitForSelector('.share-link button:has-text("Copied")');
	const copied = await app.evaluate(({ clipboard }) => clipboard.readText());
	assert.match(copied, /\/share\/abc$/);
	// the message box was replaced in the test above, 0 is "Delete"
	await win.click('.share-link button[aria-label="Delete"]');
	await win.waitForSelector(".share-link", { state: "detached" });
	assert.ok(server.requests.includes("DELETE /api/share_links/1/"));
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

test("no errors in the console except the expected 400 and 403", () => {
	assert.deepStrictEqual(
		errors.filter((message) => !/40[03]/.test(message)),
		[]
	);
});
