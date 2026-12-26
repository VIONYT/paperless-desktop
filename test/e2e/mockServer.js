/* A small paperless-ngx for the end-to-end test: answers the requests of the app with fixed data. */
const http = require("http");

const now = () => new Date().toISOString();
const page = (results) => ({ count: results.length, next: null, previous: null, results });

// a PDF with three pages, there is text on the first one
const TEXT = "BT /F1 12 Tf 20 100 Td (Hello invoice) Tj ET";
const PDF = Buffer.from(
	"%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R 4 0 R 5 0 R]/Count 3>>endobj\n" +
		"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 6 0 R/Resources<</Font<</F1 7 0 R>>>>>>endobj\n" +
		[4, 5]
			.map((id) => id + " 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n")
			.join("") +
		`6 0 obj<</Length ${TEXT.length}>>stream\n${TEXT}\nendstream endobj\n` +
		"7 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
);

const DOC = {
	id: 1,
	title: "Doc A",
	content: "text",
	tags: [5],
	correspondent: null,
	archive_serial_number: null,
	document_type: 2,
	storage_path: null,
	created: "2024-05-01",
	added: "2024-05-02",
	archived_file_name: "a.pdf",
	mime_type: "application/pdf",
	duplicate_documents: [{ id: 3, title: "Twin", deleted_at: null }],
	custom_fields: [
		{ field: 9, value: "2099-01-01" },
		{ field: 10, value: "EUR12.30" }
	],
	versions: [
		{ id: 7, added: now(), version_label: "v2", is_root: false },
		{ id: 1, added: now(), version_label: null, is_root: true }
	]
};

let bulkPolls = 0;
// the document 1 as it is on the server, a PATCH changes it
let saved = DOC;
let links = [];
let views = [];
// more documents, a test can add some: { <id>: document }
const extras = {};

// the search "many" has two pages, a second page without the search is a mistake of the app
const documents = (url) => {
	const isPage = (number) => (url.searchParams.get("page") || "1") === number;
	const found = (id, title) => ({ ...DOC, id, title, modified: "2024-05-02T00:00:00Z" });

	if (url.searchParams.get("query") === "many")
		return isPage("1")
			? {
					...page([
						{
							...found(1, "Doc A"),
							// the text of a document can contain anything, also HTML
							__search_hit__: {
								highlights:
									"so <b>many</b> &lt;img src=x&gt; <img src=x onerror=alert(1)>"
							}
						}
					]),
					next: "/api/documents/?page=2"
				}
			: page([found(2, "Second hit")]);

	if (url.searchParams.get("query") === "nothing") return page([]);
	if (url.searchParams.get("is_in_inbox"))
		return page([saved, ...Object.values(extras)].filter(({ tags }) => tags.includes(5)));

	return page(
		isPage("1")
			? [{ ...saved, modified: "2024-05-02T00:00:00Z" }, ...Object.values(extras)]
			: [found(3, "Not a hit")]
	);
};

const routes = {
	"/api/token/": () => ({ token: "token" }),
	"/api/documents/": documents,
	// a bulk edit is only queued, the task is finished at the third question
	"/api/documents/edit_pdf/": () => ({ result: "OK" }),
	"/api/documents/email/": () => ({ message: "Email sent" }),
	"/api/documents/bulk_download/": () => "zip",
	"/api/documents/1/history/": () => [
		{
			id: 1,
			timestamp: now(),
			action: "update",
			actor: { id: 1, username: "jane" },
			changes: { correspondent: ["None", "7"] }
		}
	],
	"/api/search/autocomplete/": () => ["manual", "many"],
	"/api/saved_views/": () => page(views),
	"/api/documents/rotate/": () => {
		bulkPolls = 0;
		return { result: "OK", task_id: "bulk" };
	},
	"/api/documents/1/share_links/": () => links,
	"/api/share_links/": () => {
		links = [{ id: 1, slug: "abc", expiration: "2099-01-01T00:00:00Z" }];
		return links[0];
	},
	"/api/share_links/1/": () => {
		links = [];
		return {};
	},
	"/api/documents/1/": () => saved,
	"/api/documents/1/suggestions/": () => ({
		correspondents: [7],
		tags: [6],
		document_types: [2],
		storage_paths: [],
		dates: ["2024-04-30"]
	}),
	"/api/documents/next_asn/": () => 42,
	"/api/correspondents/": () => page([{ id: 7, name: "ACME" }]),
	"/api/tags/": () =>
		page([
			{ id: 5, name: "New", is_inbox_tag: true },
			{ id: 6, name: "Tax", is_inbox_tag: false, parent: 8 },
			{ id: 8, name: "Work", is_inbox_tag: false, parent: null }
		]),
	"/api/documents/1/notes/": () => [{ id: 3, note: "hello", created: now() }],
	"/api/document_types/": () =>
		page([{ id: 2, name: "Invoice", match: "", matching_algorithm: 6 }]),
	"/api/storage_paths/": () => page([{ id: 4, name: "Inbox" }]),
	"/api/custom_fields/": (url) =>
		page(
			[
				{ id: 9, name: "Reminder", data_type: "date" },
				{ id: 10, name: "Amount", data_type: "monetary", extra_data: {} },
				{ id: 11, name: "Due", data_type: "date" },
				{
					id: 12,
					name: "State",
					data_type: "select",
					extra_data: { select_options: [{ id: "a", label: "Open" }] }
				}
			].filter(({ name }) => [null, name].includes(url.searchParams.get("name__iexact")))
		),
	"/api/trash/": () => page([{ id: 5, title: "Old", deleted_at: now() }]),
	// the tasks of API version 10
	"/api/tasks/": (url) => {
		if (url.searchParams.get("task_id") === "bulk") {
			bulkPolls += 1;
			return page([
				{ id: 2, task_id: "bulk", status: bulkPolls < 3 ? "started" : "success" }
			]);
		}

		return page([
			{
				id: 1,
				task_id: "a",
				status: "success",
				input_data: { filename: "scan.pdf" },
				result_data: { document_id: 4 },
				date_created: now()
			}
		]);
	}
};

// resolves to { port, requests (the log of "METHOD /path?query"), close() }
const startMockServer = () =>
	new Promise((resolve) => {
		const requests = [];
		const bodies = [];
		const server = http.createServer((req, res) => {
			const url = new URL(req.url, "http://localhost");
			requests.push(req.method + " " + req.url);
			res.setHeader("x-version", "3.6.3");

			const extra = extras[(/^\/api\/documents\/(\d+)\/$/.exec(url.pathname) || [])[1]];
			if (extra) {
				let body = "";
				req.on("data", (chunk) => (body += chunk));
				req.on("end", () => {
					if (body) {
						bodies.push({ path: url.pathname, data: JSON.parse(body) });
						Object.assign(extra, JSON.parse(body));
					}
					res.setHeader("content-type", "application/json");
					res.end(JSON.stringify(extra));
				});
				return;
			}

			if (req.method === "PATCH" && url.pathname === "/api/documents/1/") {
				let body = "";
				req.on("data", (chunk) => (body += chunk));
				req.on("end", () => {
					const changes = JSON.parse(body);
					const taken = changes.archive_serial_number === 7;
					if (!taken) saved = { ...saved, ...changes };
					res.statusCode = taken ? 400 : 200;
					res.setHeader("content-type", "application/json");
					res.end(JSON.stringify(taken ? { archive_serial_number: ["taken"] } : saved));
				});
				return;
			}

			// what is sent is kept for the tests, the saved views are really changed
			let sent = "";
			req.on("data", (chunk) => (sent += chunk));
			req.on("end", () => {
				if (sent.startsWith("{"))
					bodies.push({ path: url.pathname, data: JSON.parse(sent) });
			});
			if (url.pathname.startsWith("/api/saved_views/") && req.method !== "GET") {
				req.on("end", () => {
					const id = Number(url.pathname.split("/")[3]);
					if (req.method === "DELETE") views = views.filter((view) => view.id !== id);
					else if (id)
						views = views.map((v) => (v.id === id ? { ...v, ...JSON.parse(sent) } : v));
					else views.push({ id: views.length + 1, ...JSON.parse(sent) });
					res.setHeader("content-type", "application/json");
					res.end("{}");
				});
				return;
			}

			if (url.pathname === "/api/documents/1/preview/") {
				res.setHeader("content-type", "application/pdf");
				return res.end(PDF);
			}

			// a user who may not write notes: the app says so and stays signed in
			if (req.method === "POST" && url.pathname === "/api/documents/1/notes/") {
				res.statusCode = 403;
				return res.end("{}");
			}

			// only superusers see the users: the app must not sign out because of it
			res.statusCode = url.pathname === "/api/users/" ? 403 : 200;
			res.setHeader("content-type", "application/json");
			const answer = routes[url.pathname];
			res.end(JSON.stringify(answer ? answer(url) : page([])));
		});

		server.listen(0, () =>
			resolve({
				port: server.address().port,
				requests,
				close: () => server.close(),
				saved: () => saved,
				bodies,
				add: (doc) => {
					extras[doc.id] = { ...DOC, custom_fields: [], tags: [], ...doc };
				},
				views: () => views
			})
		);
	});

module.exports = { startMockServer };
