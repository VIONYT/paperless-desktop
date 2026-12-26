/* A paperless-ngx with made-up documents, for the screenshots of the README (see screenshots.js). */
const http = require("http");

const today = new Date().toISOString();
const page = (results) => ({ count: results.length, next: null, previous: null, results });

const TAGS = [
	[1, "Tax", "#2e7d32"],
	[2, "Insurance", "#1565c0"],
	[3, "Receipt", "#ef6c00"],
	[4, "Contract", "#6a1b9a"],
	[5, "Inbox", "#c62828"]
].map(([id, name, colour]) => ({
	id,
	name,
	color: colour,
	match: "",
	matching_algorithm: 6,
	is_inbox_tag: name === "Inbox",
	document_count: 3
}));

const CORRESPONDENTS = ["City Energy", "Allianz", "ACME Corp", "Telekom", "Dr. Weber"].map(
	(name, index) => ({
		id: index + 1,
		name,
		match: "",
		matching_algorithm: 6,
		document_count: 2
	})
);

const TYPES = ["Invoice", "Letter", "Contract", "Receipt"].map((name, index) => ({
	id: index + 1,
	name,
	match: "",
	matching_algorithm: 6,
	document_count: 2
}));

// [title, correspondent, type, tags, created]
const DOCUMENTS = [
	["Electricity bill October", 1, 1, [5], "2026-11-02"],
	["Household insurance 2027", 2, 2, [2, 5], "2026-11-01"],
	["Employment contract", 3, 3, [4], "2026-10-21"],
	["Internet and phone, November", 4, 1, [3], "2026-10-18"],
	["Tax assessment 2025", 3, 2, [1], "2026-10-09"],
	["Dentist invoice", 5, 1, [3, 1], "2026-09-30"],
	["Car insurance confirmation", 2, 2, [2], "2026-09-12"],
	["Receipt: laptop", 3, 4, [3, 1], "2026-09-03"]
].map(([title, correspondent, document_type, tags, created], index) => ({
	id: index + 1,
	title,
	content: "Invoice 2026-1000\nTotal: 160.00 EUR",
	tags,
	correspondent,
	document_type,
	storage_path: null,
	created,
	added: created,
	modified: today,
	archived_file_name: "document-" + (index + 1) + ".pdf",
	custom_fields: [{ field: 2, value: "EUR160.00" }],
	archive_serial_number: null,
	mime_type: "application/pdf",
	versions: []
}));

// a page of a document as picture: a colored head and a few lines of text
const thumbnail = (id) => {
	const lines = [0, 1, 2, 3, 4, 5, 6]
		.map(
			(n) =>
				`<rect x="20" y="${70 + n * 22}" width="${n % 3 === 2 ? 90 : 160}" height="7" rx="3" fill="#cfd4da"/>`
		)
		.join("");
	const color = ["#1565c0", "#2e7d32", "#ef6c00", "#6a1b9a"][id % 4];

	return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="280" viewBox="0 0 200 280"><rect width="200" height="280" fill="#fff"/><rect x="20" y="20" width="70" height="14" rx="3" fill="${color}"/><rect x="20" y="42" width="110" height="7" rx="3" fill="#9aa1a9"/>${lines}</svg>`;
};

// a PDF with a short letter; the font is one of the standard ones, so nothing is embedded
const text = (y, size, line) => `BT /F1 ${size} Tf 50 ${y} Td (${line}) Tj ET\n`;
const stream =
	text(780, 20, "ACME Corp") +
	text(750, 10, "Main Street 1, 10115 Berlin") +
	text(690, 16, "Invoice 2026-1000") +
	text(660, 11, "Date: 02 November 2026") +
	text(640, 11, "Customer: Jane Example") +
	text(590, 11, "1 x Consulting, October ........................ 120.00 EUR") +
	text(570, 11, "1 x Travel costs ................................ 40.00 EUR") +
	text(530, 12, "Total ................................................ 160.00 EUR") +
	text(480, 10, "Please pay within 14 days. Thank you for your business.");
const PDF = Buffer.from(
	"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
		"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n" +
		`4 0 obj<</Length ${stream.length}>>stream\n${stream}endstream endobj\n` +
		"5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
);

// the list in the order the app asks for, e.g. "title" or "-created"
const sorted = (ordering) => {
	const key = String(ordering || "-created").replace("-", "");
	const direction = String(ordering || "-created").startsWith("-") ? -1 : 1;

	return [...DOCUMENTS].sort((a, b) => direction * String(a[key]).localeCompare(String(b[key])));
};

const routes = {
	"/api/token/": () => ({ token: "demo" }),
	"/api/documents/next_asn/": () => 344,
	"/api/documents/": (url) => page(sorted(url.searchParams.get("ordering"))),
	"/api/tags/": () => page(TAGS),
	"/api/correspondents/": () => page(CORRESPONDENTS),
	"/api/document_types/": () => page(TYPES),
	"/api/storage_paths/": () =>
		page([{ id: 1, name: "Archive/Year", match: "", matching_algorithm: 6 }]),
	"/api/custom_fields/": () =>
		page([
			{ id: 1, name: "Reminder", data_type: "date" },
			{
				id: 2,
				name: "Amount",
				data_type: "monetary",
				extra_data: { default_currency: "EUR" }
			},
			{ id: 3, name: "Due", data_type: "date" }
		]),
	"/api/tasks/": () => page([])
};

// resolves to { port, close() }
const startDemoServer = () =>
	new Promise((resolve) => {
		const server = http.createServer((req, res) => {
			const url = new URL(req.url, "http://localhost");
			res.setHeader("x-version", "3.6.3");
			req.resume();

			const document = /^\/api\/documents\/(\d+)\/(thumb|preview)?\/?$/.exec(url.pathname);
			if (document && document[2] === "thumb") {
				res.setHeader("content-type", "image/svg+xml");
				return res.end(thumbnail(Number(document[1])));
			}
			if (document && document[2] === "preview") {
				res.setHeader("content-type", "application/pdf");
				return res.end(PDF);
			}

			res.setHeader("content-type", "application/json");
			if (document) return res.end(JSON.stringify(DOCUMENTS[Number(document[1]) - 1]));
			if (/^\/api\/documents\/\d+\/(notes|share_links)\/$/.test(url.pathname))
				return res.end("[]");

			if (url.pathname.endsWith("/suggestions/"))
				return res.end(
					JSON.stringify({
						correspondents: [],
						tags: [3, 1],
						document_types: [],
						storage_paths: [1],
						dates: []
					})
				);
			// the inbox: the number at the icon and in the sidebar
			if (url.searchParams.get("is_in_inbox"))
				return res.end(
					JSON.stringify(page(DOCUMENTS.filter(({ tags }) => tags.includes(5))))
				);

			const answer = routes[url.pathname];
			res.end(JSON.stringify(answer ? answer(url) : page([])));
		});

		server.listen(0, () =>
			resolve({ port: server.address().port, close: () => server.close() })
		);
	});

module.exports = { startDemoServer };
