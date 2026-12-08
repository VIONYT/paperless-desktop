// What can be managed: the endpoint, the columns of the table and the fields of the form that adds
// an item. A column is { key, type } with type "text" (edit in place), "algorithm", "bool" or
// "readonly"; a field is { key, type, options } with type "text", "password" or "select".
const MATCHING = [
	{ key: "match", type: "text" },
	{ key: "matching_algorithm", type: "algorithm" }
];
const DATA_TYPES = [
	"string",
	"url",
	"date",
	"boolean",
	"integer",
	"float",
	"monetary",
	"documentlink"
];

export const KINDS = {
	types: {
		url: "/api/document_types/",
		columns: [{ key: "name", type: "text" }, ...MATCHING],
		fields: [{ key: "name", type: "text" }]
	},
	paths: {
		url: "/api/storage_paths/",
		columns: [{ key: "name", type: "text" }, { key: "path", type: "text" }, ...MATCHING],
		fields: [
			{ key: "name", type: "text" },
			{ key: "path", type: "text" }
		]
	},
	fields: {
		url: "/api/custom_fields/",
		columns: [
			{ key: "name", type: "text" },
			{ key: "data_type", type: "readonly" }
		],
		fields: [
			{ key: "name", type: "text" },
			{ key: "data_type", type: "select", options: DATA_TYPES }
		]
	},
	users: {
		url: "/api/users/",
		columns: [
			{ key: "username", type: "readonly" },
			{ key: "email", type: "text" },
			{ key: "is_active", type: "bool" },
			{ key: "is_superuser", type: "bool" }
		],
		fields: [
			{ key: "username", type: "text" },
			{ key: "password", type: "password" },
			{ key: "email", type: "text" }
		]
	},
	groups: {
		url: "/api/groups/",
		columns: [{ key: "name", type: "text" }],
		fields: [{ key: "name", type: "text" }]
	},
	// the deleted documents: they can be restored or deleted for good
	trash: {
		url: "/api/trash/",
		columns: [
			{ key: "title", type: "readonly" },
			{ key: "deleted_at", type: "date" }
		],
		fields: null,
		trash: true
	},
	// the tasks of paperless-ngx (consuming documents, ...): nothing to edit
	tasks: {
		url: "/api/tasks/",
		columns: [
			{ key: "task_file_name", type: "readonly" },
			{ key: "status", type: "readonly" },
			{ key: "date_created", type: "date" },
			{ key: "result", type: "readonly" }
		],
		fields: null
	}
};

// the items of the answer: a list, or a page with results
export const itemsOf = (data) => (Array.isArray(data) ? data : data.results || []);
