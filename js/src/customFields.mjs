// The custom fields of paperless-ngx. A definition is { id, name, data_type, extra_data }, a document
// has a list of { field: <id of the definition>, value }.

// the reminders of the app are kept in this field (see RemindersActions), it has its own place in the form
export const REMINDER_FIELD = "Reminder";

// APPLY FIELD CHANGES: the custom fields of a document with the changes of the user,
// { <id of the field>: { value } } or { <id>: null } to remove it. Everything else stays as it is on the
// server, e.g. a reminder that was added in the meantime.
export const applyFieldChanges = (current, changes) => {
	const kept = (current || []).filter(({ field }) => !(field in changes));
	const changed = Object.keys(changes)
		.filter((id) => changes[id])
		.map((id) => ({ field: Number(id), value: changes[id].value }));

	return kept.concat(changed);
};

// the options of a field of type "select": { id, label }, older servers have a list of labels and use the index
export const selectOptions = (definition) =>
	((definition.extra_data && definition.extra_data.select_options) || []).map((option, index) =>
		typeof option === "string" ? { id: index, label: option } : option
	);

// SPLIT MONEY: "EUR12.30" is { currency: "EUR", amount: "12.30" }, older values have no currency
// shortcut: EUR if neither the value nor the field has a currency, it can be changed in the form
export const splitMoney = (value, definition) => {
	const match = /^([A-Z]{3})?(-?[\d.]+)$/.exec(value || "");
	const fallback = (definition.extra_data && definition.extra_data.default_currency) || "EUR";

	return { currency: (match && match[1]) || fallback, amount: match ? match[2] : "" };
};

export const joinMoney = (currency, amount) =>
	amount === "" ? null : currency.toUpperCase() + Number(amount).toFixed(2);

// what the list can be filtered by, for every type of a field; the names are also the keys of the texts
const TEXT = ["icontains", "exists"];
const NUMBER = ["exact", "gte", "lte", "exists"];
const OPERATORS = {
	string: TEXT,
	longtext: TEXT,
	url: TEXT,
	date: ["next30", "gte", "lte", "exists"],
	integer: NUMBER,
	float: NUMBER,
	monetary: ["gte", "lte", "exists"],
	boolean: ["true", "false"],
	select: ["exact", "exists"]
};
const WITHOUT_VALUE = ["exists", "next30", "true", "false"];

export const operatorsOf = (definition) => OPERATORS[definition.data_type] || ["exists"];

export const needsValue = (op) => !WITHOUT_VALUE.includes(op);

const pad = (number) => String(number).padStart(2, "0");
const toDate = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");

const queryOf = ({ field, op, value }, period) => {
	const query = {
		exists: ["exists", true],
		true: ["exact", true],
		false: ["exact", false],
		next30: ["range", period]
	}[op] || [op, value];

	return JSON.stringify([field, ...query]);
};

// CUSTOM FIELD QUERY: the filter { field, op, value } as the API expects it. "next30" is a period from
// today on, it is calculated for every request, so it stays up to date.
export const customFieldQuery = (filter, today = new Date()) => {
	const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
	return queryOf(filter, [toDate(today), toDate(end)]);
};

// for a saved view: the server (version 3.4 and newer) calculates the period
const NEXT_30 = ["today", "in 30 days"];
export const relativeFieldQuery = (filter) => queryOf(filter, NEXT_30);

// PARSE FIELD QUERY: the filter of a query in a saved view, or null if the app can not show it
export const parseFieldQuery = (text) => {
	let query;
	try {
		query = JSON.parse(text);
	} catch {
		return null;
	}
	if (!Array.isArray(query) || query.length !== 3 || !Number.isInteger(query[0])) return null;

	const [field, op, value] = query;
	if (op === "exists" && value === true) return { field, op, value: null };
	if (op === "exact" && typeof value === "boolean")
		return { field, op: String(value), value: null };
	if (op === "range" && JSON.stringify(value) === JSON.stringify(NEXT_30))
		return { field, op: "next30", value: null };
	if (
		["icontains", "exact", "gte", "lte"].includes(op) &&
		["string", "number"].includes(typeof value)
	)
		return { field, op, value };

	return null;
};
