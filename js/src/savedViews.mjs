import { ORDERINGS } from "./filters.mjs";
import { parseFieldQuery, relativeFieldQuery } from "./customFields.mjs";

// The saved views of the server. A view has a list of rules { rule_type, value }, the app has filters (see
// filters.mjs). Rules the app has no filter for are kept in `filters.rules`, so views that were made in the
// web interface show the same documents (the parameters of the rules are in viewRules.mjs).

const [CORRESPONDENT, DOCUMENT_TYPE, INBOX, TAG, QUERY, STORAGE_PATH] = [3, 4, 5, 6, 20, 25];
const [CUSTOM_FIELDS, TO, FROM, DUPLICATES] = [42, 43, 44, 50];

const IDS = {
	[CORRESPONDENT]: "correspondent",
	[DOCUMENT_TYPE]: "documentType",
	[TAG]: "tag",
	[STORAGE_PATH]: "storagePath"
};
const TEXTS = { [QUERY]: "query", [TO]: "to", [FROM]: "from" };
const FLAGS = { [INBOX]: "inbox", [DUPLICATES]: "duplicates" };

// one rule as filter of the app: { tag: 3 }, or null if there is none for it
const toFilter = ({ rule_type: type, value }) => {
	if (IDS[type] && Number(value) > 0) return { [IDS[type]]: Number(value) };
	if (TEXTS[type] && value) return { [TEXTS[type]]: value };
	if (FLAGS[type] && ["true", "1"].includes(value)) return { [FLAGS[type]]: true };

	const customField = type === CUSTOM_FIELDS && parseFieldQuery(value);
	return customField ? { customField } : null;
};

// VIEW TO FILTERS
export const viewToFilters = (view) => {
	const filters = {};
	const rules = [];

	view.filter_rules.forEach((rule) => {
		// the app filters by one tag, a view can have several
		const single =
			view.filter_rules.filter(({ rule_type: type }) => type === rule.rule_type).length === 1;
		const filter = single && toFilter(rule);
		if (filter) Object.assign(filters, filter);
		else rules.push({ rule_type: rule.rule_type, value: rule.value });
	});

	const ordering = (view.sort_reverse ? "-" : "") + view.sort_field;
	if (ORDERINGS.includes(ordering)) filters.ordering = ordering;
	if (rules.length > 0) filters.rules = rules;

	return filters;
};

// FILTERS TO VIEW: what is sent to the server
export const filtersToView = (name, filters) => {
	const rules = [];
	Object.entries({ ...IDS, ...TEXTS, ...FLAGS }).forEach(([type, key]) => {
		if (filters[key]) rules.push({ rule_type: Number(type), value: String(filters[key]) });
	});
	if (filters.customField)
		rules.push({ rule_type: CUSTOM_FIELDS, value: relativeFieldQuery(filters.customField) });

	// a search without an order is sorted by relevance ("score")
	const ordering = filters.ordering || (filters.query ? "-score" : "-created");

	return {
		name,
		sort_field: ordering.replace("-", ""),
		sort_reverse: ordering.startsWith("-"),
		filter_rules: rules.concat(filters.rules || []),
		// needed by servers before version 3, newer ones ignore them
		show_on_dashboard: false,
		show_in_sidebar: true
	};
};
