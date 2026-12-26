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
	win.setDefaultTimeout(15000);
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

test("the first start shows a tour, once", async () => {
	const title = (text) => win.waitForSelector(`.tour-bubble h4:text-is("${text}")`);
	const next = () => win.click('.tour-bubble button:has-text("Next")');
	await title("Welcome to Paperless");
	await next();
	await title("Inbox, correspondents and tags");
	await next();
	await title("Search");
	// it waits while another page is open
	await go("#/tags");
	await win.waitForSelector(".tour-bubble", { state: "detached" });
	await go("#/documents");
	await title("Search");
	await next();
	// here the user does it: a click on the real button leads on
	await title("Filter");
	await win.click('.list-filters button:text-is("Filter")');
	await win.waitForSelector(".filter-panel");
	await title("Pictures or list");
	await win.click('.list-filters button:text-is("Filter")');
	await win.keyboard.press("Escape");
	await win.focus(".tour-bubble button");
	await win.keyboard.press("Escape");
	await win.waitForSelector(".tour-bubble", { state: "detached" });
	await win.reload();
	await win.waitForSelector(".document-item");
	assert.strictEqual(await win.locator(".tour-bubble").count(), 0);

	await go("#/settings");
	await win.click('button:has-text("Show Introduction")');
	await title("Welcome to Paperless");
	await win.click('.tour-bubble button:has-text("Skip")');
});

test("sorts the list by the server", async () => {
	await win.selectOption(".list-filters select >> nth=0", "title");
	await win.waitForTimeout(500);

	assert.ok(server.requests.some((request) => request.includes("ordering=title")));
});

test("a search keeps its query on the next page, after coming back and until it is cleared", async () => {
	await win.fill(".search-bar input", "many");
	await win.waitForSelector('#search-words option[value="manual"]', { state: "attached" });
	await win.press(".search-bar input", "Enter");
	await win.waitForSelector('.document-item:has-text("Second hit")');
	assert.strictEqual(await win.inputValue('select[aria-label="Sort by"]'), "", "by relevance");
	// the found word is marked, HTML in the text of a document stays text
	assert.strictEqual(await win.innerText(".document-item-excerpt mark"), "many");
	assert.match(await win.innerText(".document-item-excerpt"), /<img src=x>/);
	assert.strictEqual(await win.locator(".document-item-excerpt img").count(), 0);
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

test("views are kept on the server, also the ones of an older version of the app", async () => {
	// as version 0.2 stored them
	await win.evaluate(() =>
		localStorage.setItem(
			"documents.views." + localStorage.getItem("settings.host"),
			JSON.stringify([{ name: "Old view", filters: { tag: 6, ordering: "title" } }])
		)
	);
	await win.reload();
	const choose = 'select[aria-label="Views"]';
	await win.waitForSelector(choose);
	assert.deepStrictEqual(server.views()[0].filter_rules, [{ rule_type: 6, value: "6" }]);
	assert.strictEqual(
		await win.evaluate(
			() => Object.keys(localStorage).filter((k) => k.includes("views")).length
		),
		0
	);

	const asked = win.waitForRequest((r) => r.url().includes("has_duplicates=true"));
	await win.click('.list-filters button:text-is("Filter")');
	await win.check('.filter-check:has-text("Only duplicates") input');
	await asked;
	await win.click('button:has-text("Save View")');
	await win.fill('input[placeholder="Name of the view"]', "Twins");
	await win.press('input[placeholder="Name of the view"]', "Enter");
	await win.waitForSelector(choose + ' option:has-text("Twins")', { state: "attached" });
	assert.ok(server.views()[1].filter_rules.some(({ rule_type: type }) => type === 50));

	const applied = win.waitForRequest((r) => r.url().includes("tags__id__all=6"));
	await win.selectOption(choose, { label: "Old view" });
	assert.ok(!(await applied).url().includes("has_duplicates"));
	await win.waitForSelector('.nav-group-item.active:has-text("Tax")');
	await win.click('.nav-group-item.active:has-text("Tax")');
});

test("the tags in the sidebar are a tree", async () => {
	const left = (name) =>
		win.locator(`.sidebar .nav-group-item:has-text("${name}")`).evaluate((el) => el.offsetLeft);
	assert.ok((await left("Tax")) > (await left("Work")));
});

test("selected documents are sent by e-mail and downloaded as ZIP", async () => {
	await win.hover(".document-item");
	await win.click(".document-item-check");
	await win.click('.selection-bar button:has-text("E-Mail")');
	await win.fill("#email-to", "jane@example.com");
	await win.fill("#email-message", "Hello");
	await win.click('.app-dialog button:has-text("Send")');
	await win.waitForSelector(".app-dialog", { state: "detached" });
	const mail = server.bodies.find(({ path: p }) => p === "/api/documents/email/").data;
	assert.deepStrictEqual(mail.documents, [1]);
	assert.strictEqual(mail.addresses, "jane@example.com");
	assert.ok(mail.subject, "the title is the subject");

	const file = path.join(userData, "test.zip");
	await app.evaluate(({ session }, target) => {
		session.defaultSession.once("will-download", (event, item) => item.setSavePath(target));
	}, file);
	await win.click('.selection-bar button:has-text("ZIP")');
	for (let i = 0; i < 30 && !fs.existsSync(file); i += 1) await win.waitForTimeout(100);
	assert.strictEqual(fs.readFileSync(file, "utf8"), '"zip"');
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

	if ((await win.locator(".filter-panel").count()) === 0)
		await win.click('.list-filters button:text-is("Filter")');
	const byAmount = asked('[10,"gte","10"]');
	await win.selectOption('select[aria-label="All custom fields"]', { label: "Amount" });
	await win.fill('.list-filters input[aria-label="Amount"]', "10");
	await win.press('.list-filters input[aria-label="Amount"]', "Enter");
	await byAmount;

	const byState = asked('[12,"exact","a"]');
	await win.selectOption('select[aria-label="All custom fields"]', { label: "State" });
	await win.selectOption('select[aria-label="State"]', { label: "Open" });
	await byState;

	// what is active is shown, a click removes it
	await win.waitForSelector('.filter-chip:has-text("State is Open")');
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
	const done = 'button[title="Save and take out of the inbox"]';
	await win.click(done);
	await win.waitForSelector(done, { state: "detached" });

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
});

test("what is not saved stays in its tab, and closing the tab asks", async () => {
	await go("#/tags");
	await win.waitForSelector('.tab-item:has-text("•")');
	await go("#/document/1");
	await win.waitForSelector("input[name=title]");
	assert.strictEqual(await win.inputValue("input[name=title]"), "Not saved yet");

	// "Cancel" keeps the tab, "Discard" closes it
	const answer = (response) =>
		app.evaluate(({ dialog }, value) => {
			dialog.showMessageBox = async (window, options) => {
				dialog.last = options;
				return { response: value };
			};
		}, response);
	await answer(1);
	await win.click(".tab-item.active .icon-close-tab");
	await win.waitForTimeout(200);
	assert.match((await app.evaluate(({ dialog }) => dialog.last)).message, /not saved/);
	assert.strictEqual(await win.inputValue("input[name=title]"), "Not saved yet");
	await answer(0);
	await win.click(".tab-item.active .icon-close-tab");
	await win.waitForSelector("input[name=title]", { state: "detached" });

	await go("#/document/1");
	await win.waitForSelector("input[name=title]");
	assert.strictEqual(await win.inputValue("input[name=title]"), "Filed");

	// only what was changed is sent
	const before = server.bodies.length;
	const patched = win.waitForRequest((r) => r.method() === "PATCH");
	await win.fill("input[name=title]", "Filed again");
	await win.click(".toolbar-items .btn-primary");
	assert.deepStrictEqual((await patched).postDataJSON(), { title: "Filed again" });
	assert.ok(server.bodies.length >= before);
	await win.waitForSelector('.toast:has-text("Saved")');
	await win.waitForSelector('.tab-item:has-text("•")', { state: "detached" });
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

test("the history and the duplicates of a document are shown", async () => {
	await win.click('button:has-text("Show History")');
	await win.waitForSelector('.history-entry:has-text("jane")');
	await win.waitForSelector('.history-entry:has-text("– → ACME")');
	assert.strictEqual(await win.innerText(".document-duplicates a"), "Twin");
});

test("the pages of a PDF are deleted, moved and split", async () => {
	const saved = () => server.bodies.filter(({ path: p }) => p.endsWith("/edit_pdf/"));
	await win.click('button:has-text("Edit Pages")');
	await win.waitForSelector(".pdf-editor-page canvas");
	assert.strictEqual(await win.locator(".pdf-editor-page").count(), 3);
	assert.ok(
		await win.isDisabled('button:has-text("Save as New Version")'),
		"nothing changed yet"
	);

	await win.click('button[aria-label="Delete page 1"]');
	await win.click('button[aria-label="Move page 3 to the left"]');
	await win.click('button:has-text("Save as New Version")');
	await win.waitForSelector(".pdf-editor", { state: "detached" });
	const [{ data }] = saved();
	assert.deepStrictEqual(data.operations, [
		{ page: 3, rotate: 0, doc: 0 },
		{ page: 2, rotate: 0, doc: 0 }
	]);
	assert.deepStrictEqual([data.update_document, data.delete_original], [true, false]);

	await win.click('button:has-text("Edit Pages")');
	await win.waitForSelector(".pdf-editor-page canvas");
	await win.click('button[aria-label="Start a new document with page 2"]');
	assert.ok(
		await win.isDisabled('button:has-text("Save as New Version")'),
		"a split is no version"
	);
	await win.click('button:has-text("Split into 2 Documents")');
	await win.waitForSelector(".pdf-editor", { state: "detached" });
	const split = saved()[1].data;
	assert.deepStrictEqual(
		split.operations.map(({ doc }) => doc),
		[0, 1, 1]
	);
	assert.deepStrictEqual([split.update_document, split.delete_original], [false, false]);
	await win.waitForSelector(".pdf-pages canvas");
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
	assert.strictEqual(await win.locator(".pdf-pages .page").count(), 3);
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

test("the PDF has zoom, text and a search", async () => {
	await go("#/document/1");
	await win.waitForSelector(".pdf-pages .textLayer span");
	const zoom = async () => parseInt(await win.innerText(".pdf-zoom"), 10);
	const before = await zoom();
	await win.click('button[aria-label="Zoom in"]');
	await win.waitForFunction(
		(old) => parseInt(document.querySelector(".pdf-zoom").innerText, 10) > old,
		before
	);
	await win.click(".pdf-zoom");
	assert.strictEqual(await zoom(), before);

	// the text lies exactly on the picture of the page, and it can be selected
	// (after the zoom the page is drawn again, so it takes a moment)
	await win.waitForFunction(() => {
		const [picture, text] = ["canvas", ".textLayer"].map((name) => {
			const element = document.querySelector(".pdf-pages .page " + name);
			return element ? element.getBoundingClientRect() : { width: 0 };
		});
		return (
			text.width > 0 &&
			["left", "top", "width"].every((key) => Math.abs(text[key] - picture[key]) < 1.5)
		);
	});
	await win.dblclick(".pdf-pages .textLayer span");
	assert.match(await win.evaluate(() => window.getSelection().toString()), /Hello|invoice/);

	await win.fill(".pdf-tools input", "INVOICE");
	await win.waitForSelector('.pdf-tools small:has-text("1 of 1")');
	await win.waitForSelector(".textLayer .highlight");

	// the styles of pdf.js do not change the rest of the app
	await go("#/documents");
	const width = await win.locator(".sidebar").evaluate((el) => el.offsetWidth);
	assert.ok(width < 300, "sidebar " + width);
});

test("the inbox is worked through with one button, and the list with the arrows", async () => {
	server.add({ id: 21, title: "First", tags: [5, 6] });
	server.add({ id: 22, title: "Second", tags: [5] });
	// the list is loaded again when it is opened
	await go("#/tags");
	await win.waitForSelector("tbody tr");
	await go("#/documents");
	await win.waitForSelector('.document-item[data-id="22"]');
	await go("#/document/21");
	await win.waitForSelector('input[name=title][value="First"]');
	await win.click('button[aria-label="Next Document"]');
	await win.waitForSelector('input[name=title][value="Second"]');
	await win.click('button[aria-label="Previous Document"]');
	await win.waitForSelector('input[name=title][value="First"]');

	const tabs = await win.locator(".tab-item").count();
	await win.click('button:has-text("Done & Next")');
	await win.waitForSelector('input[name=title][value="Second"]');
	assert.strictEqual(await win.locator(".tab-item").count(), tabs, "the same tab is used");
	await win.click('button:has-text("Done & Next")');
	await win.waitForSelector('.toast:has-text("The inbox is empty")');
	await win.waitForSelector("input[name=title]", { state: "detached" });
	const filed = server.bodies
		.filter(({ path: p }) => /\/2[12]\/$/.test(p))
		.map(({ data }) => data);
	assert.deepStrictEqual(filed.slice(-2), [{ tags: [6] }, { tags: [] }]);
});

test("the keyboard moves through the list and opens a document", async () => {
	await go("#/documents");
	await win.waitForSelector('.document-item[data-id="22"]');
	const focused = () => win.evaluate(() => document.activeElement.dataset.id);
	await win.evaluate(() => document.activeElement.blur());
	await win.keyboard.press("ArrowRight");
	assert.strictEqual(await focused(), "1");
	await win.keyboard.press("ArrowRight");
	assert.strictEqual(await focused(), "21");
	await win.keyboard.press("Enter");
	await win.waitForSelector('input[name=title][value="First"]');
});

test("the list can be compact, and it is where it was after coming back", async () => {
	for (let id = 100; id < 160; id += 1) server.add({ id, title: "Paper " + id });
	await go("#/documents");
	await win.click('button[aria-label="Show as list"]');
	await win.waitForSelector('.document-row[data-id="159"]');
	assert.match(await win.innerText('.document-row[data-id="1"]'), /ACME[^]*Invoice[^]*€99\.50/);

	const top = () => win.evaluate(() => document.querySelector(".pane:not(.sidebar)").scrollTop);
	await win.evaluate(() => (document.querySelector(".pane:not(.sidebar)").scrollTop = 900));
	await go("#/document/130");
	await win.waitForSelector("input[name=title]");
	await go("#/documents");
	await win.waitForSelector('.document-row[data-id="159"]');
	await win.waitForTimeout(300);
	// the bar above the list can get higher in the meantime, the documents stay at their place
	assert.ok(Math.abs((await top()) - 900) < 60, "scrolled to " + (await top()));
	await win.click('button[aria-label="Show as pictures"]');
});

test("deleting can be undone, and an empty list says so", async () => {
	await win.hover('.document-item[data-id="21"]');
	await win.click('.document-item[data-id="21"] .document-item-check');
	await win.click('.selection-bar button:has-text("Delete")');
	await win.waitForSelector('.document-item[data-id="21"]', { state: "detached" });
	await win.click('.toast button:has-text("Undo")');
	await win.waitForSelector('.document-item[data-id="21"]');
	const trash = server.bodies.filter(({ path: p }) => p === "/api/trash/");
	assert.deepStrictEqual(trash.at(-1).data, { documents: [21], action: "restore" });

	await win.fill(".search-bar input", "nothing");
	await win.press(".search-bar input", "Enter");
	await win.click('.empty-list button:has-text("Show All Documents")');
	await win.waitForSelector('.document-item[data-id="21"]');
	assert.strictEqual(await win.inputValue(".search-bar input"), "");
});

test("the reminders come from the custom field", async () => {
	await go("#/reminders");
	await win.waitForSelector("tbody tr");
	assert.strictEqual(await win.locator("tbody tr").count(), 1);
});

test("quitting asks if something is not saved", async () => {
	await go("#/document/1");
	await win.waitForSelector("input[name=title]");
	await win.fill("input[name=title]", "Lost?");
	await app.evaluate(({ dialog }) => {
		dialog.asked = 0;
		dialog.showMessageBoxSync = () => {
			dialog.asked += 1;
			// the first time "Cancel", then "Discard"
			return dialog.asked === 1 ? 1 : 0;
		};
	});
	await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
	await win.waitForTimeout(500);
	assert.strictEqual(await app.evaluate(({ dialog }) => dialog.asked), 1);
	assert.strictEqual(await win.inputValue("input[name=title]"), "Lost?");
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
