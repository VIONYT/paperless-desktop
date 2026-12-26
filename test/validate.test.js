const test = require("node:test");
const assert = require("node:assert");
const {
	isModalRoute,
	isDocumentId,
	clampSize,
	isServerUrl,
	parseAuth
} = require("../main/validate");

test("only the modal routes of the app are opened", () => {
	assert.ok(isModalRoute("/modal/tags/add"));
	assert.ok(isModalRoute("/modal/reminders/add/12"));
	assert.ok(!isModalRoute("/modal/../../etc"));
	assert.ok(!isModalRoute("https://evil.example"));
	assert.ok(!isModalRoute(undefined));
});

test("document ids are numbers", () => {
	assert.ok(isDocumentId(12));
	assert.ok(isDocumentId("12"));
	assert.ok(!isDocumentId("12/../x"));
	assert.ok(!isDocumentId(""));
});

test("the number at the dock icon is a positive integer", () => {
	const { parseBadge } = require("../main/validate");
	assert.strictEqual(parseBadge(3), 3);
	assert.strictEqual(parseBadge(1e9), 99999);
	assert.deepStrictEqual([0, -1, 1.5, "3", null].map(parseBadge), [0, 0, 0, 0, 0]);
});

test("window sizes are limited", () => {
	assert.strictEqual(clampSize(450, 1), 450);
	assert.strictEqual(clampSize(99999, 1), 4000);
	assert.strictEqual(clampSize(1, 1), 200);
	assert.strictEqual(clampSize("abc", 500), 500);
});

test("only urls below the paperless server are accepted", () => {
	const host = "https://paperless.example";
	assert.ok(isServerUrl(host + "/api/documents/1/download/", host));
	assert.ok(!isServerUrl("https://paperless.example.evil.com/api/", host));
	assert.ok(!isServerUrl(host + "/api/../secret", host));
	assert.ok(!isServerUrl(host, host));
	assert.ok(!isServerUrl(host + "/api/", ""));
});

test("credentials need a web address and a token", () => {
	assert.deepStrictEqual(parseAuth({ host: "http://localhost:8000/", token: "abc" }), {
		host: "http://localhost:8000",
		token: "abc"
	});
	assert.strictEqual(parseAuth({ host: "file:///etc", token: "abc" }), null);
	assert.strictEqual(parseAuth({ host: "http://localhost", token: "" }), null);
	assert.strictEqual(parseAuth(null), null);
});

test("the context of the menu has three flags", () => {
	const { parseContext } = require("../main/validate");
	assert.deepStrictEqual(
		parseContext({ signedIn: true, document: false, evil: 1, tabs: "yes" }),
		{
			signedIn: true,
			document: false
		}
	);
	assert.deepStrictEqual(parseContext(null), {});
});

test("the data of the context menu is checked", () => {
	const { parseContextMenu } = require("../main/validate");
	assert.strictEqual(parseContextMenu({ documentId: "1" }), null);
	assert.strictEqual(parseContextMenu({ documentIds: [] }), null);

	const parsed = parseContextMenu({
		documentIds: [5, "x", 6],
		kind: "tags",
		correspondent: 2,
		tags: [1, "x", 3],
		correspondents: [{ id: 2, name: "ACME" }, { id: "x", name: "bad" }, null],
		allTags: [{ id: 1, name: "a".repeat(300) }]
	});
	assert.deepStrictEqual(parsed.documentIds, [5, 6]);
	assert.strictEqual(parsed.kind, "tags");
	assert.strictEqual(
		parseContextMenu({ documentIds: [1], kind: "evil", correspondent: "x" }).kind,
		"document"
	);
	assert.strictEqual(
		parseContextMenu({ documentIds: [1], correspondent: "x" }).correspondent,
		undefined
	);
	assert.deepStrictEqual(parsed.tags, [1, 3]);
	assert.deepStrictEqual(parsed.correspondents, [{ id: 2, name: "ACME" }]);
	assert.strictEqual(parsed.allTags[0].name.length, 100);
});

test("isHttpUrl accepts only http and https addresses", () => {
	const { isHttpUrl } = require("../main/validate");
	assert.ok(isHttpUrl("https://paperless.local"));
	assert.ok(isHttpUrl("http://localhost:8000/sub"));
	assert.ok(!isHttpUrl("file:///etc/passwd"));
	assert.ok(!isHttpUrl("javascript:alert(1)"));
	assert.ok(!isHttpUrl(null));
});

test("isNewer compares versions", () => {
	const { isNewer } = require("../main/updates");
	assert.ok(isNewer("v0.2.0", "0.1.0"));
	assert.ok(isNewer("1.0.0", "0.9.9"));
	assert.ok(!isNewer("v0.1.0", "0.1.0"));
	assert.ok(!isNewer("0.0.9", "0.1.0"));
});

test("only 401 signs the user out, 403 is a missing right", async () => {
	const { isAuthError, isForbidden } = await import("../js/src/http.mjs");
	assert.ok(isAuthError({ response: { status: 401 } }));
	assert.ok(!isAuthError({ response: { status: 403 } }));
	assert.ok(isForbidden({ response: { status: 403 } }));
	assert.ok(!isAuthError(new Error("network")));
});

test("the server says what is wrong with a value", async () => {
	const { serverMessage } = await import("../js/src/http.mjs");
	const answer = (status, data) => ({ response: { status, data } });

	assert.strictEqual(
		serverMessage(
			answer(400, { a: ["taken"], custom_fields: [{}, { non_field_errors: ["bad"] }] })
		),
		"taken\nbad"
	);
	assert.strictEqual(serverMessage(answer(400, "<html>")), null);
	assert.strictEqual(serverMessage(answer(500, { detail: "x" })), null);
	assert.strictEqual(serverMessage(new Error("network")), null);
});

test("the version of the server is compared by numbers", async () => {
	const { isAtLeast } = await import("../js/src/http.mjs");

	assert.ok(isAtLeast("3.2.0", "3.2"));
	assert.ok(isAtLeast("3.10.1-dev", "3.2"));
	assert.ok(isAtLeast("4.0.0", "3.2"));
	assert.ok(!isAtLeast("3.1.9", "3.2"));
	assert.ok(!isAtLeast("2.20.0", "3.2"));
	assert.ok(!isAtLeast(null, "3.2"));
});
