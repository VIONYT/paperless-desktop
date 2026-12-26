/* A small paperless-ngx for the end-to-end test: answers the requests of the app with fixed data. */
const http = require("http");

const now = () => new Date().toISOString();
const page = (results) => ({ count: results.length, next: null, previous: null, results });

// a PDF with one empty page
const PDF = Buffer.from(
	"%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
		"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
);

const DOC = {
	id: 1,
	title: "Doc A",
	content: "text",
	tags: [],
	correspondent: null,
	document_type: 2,
	storage_path: null,
	created: "2024-05-01",
	added: "2024-05-02",
	archived_file_name: "a.pdf",
	custom_fields: [{ field: 9, value: "2099-01-01" }],
	versions: [
		{ id: 7, added: now(), version_label: "v2", is_root: false },
		{ id: 1, added: now(), version_label: null, is_root: true }
	]
};

let bulkPolls = 0;
let links = [];

// the search "many" has two pages, a second page without the search is a mistake of the app
const documents = (url) => {
	const isPage = (number) => (url.searchParams.get("page") || "1") === number;
	const found = (id, title) => ({ ...DOC, id, title, modified: "2024-05-02T00:00:00Z" });

	if (url.searchParams.get("query") === "many")
		return isPage("1")
			? { ...page([found(1, "Doc A")]), next: "/api/documents/?page=2" }
			: page([found(2, "Second hit")]);

	return page([isPage("1") ? { ...DOC, modified: now() } : found(3, "Not a hit")]);
};

const routes = {
	"/api/token/": () => ({ token: "token" }),
	"/api/documents/": documents,
	// a bulk edit is only queued, the task is finished at the third question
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
	"/api/documents/1/": () => DOC,
	"/api/documents/1/notes/": () => [{ id: 3, note: "hello", created: now() }],
	"/api/document_types/": () =>
		page([{ id: 2, name: "Invoice", match: "", matching_algorithm: 6 }]),
	"/api/storage_paths/": () => page([{ id: 4, name: "Inbox" }]),
	"/api/custom_fields/": () => page([{ id: 9, name: "Reminder", data_type: "date" }]),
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
		const server = http.createServer((req, res) => {
			const url = new URL(req.url, "http://localhost");
			requests.push(req.method + " " + req.url);
			req.resume();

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
			resolve({ port: server.address().port, requests, close: () => server.close() })
		);
	});

module.exports = { startMockServer };
