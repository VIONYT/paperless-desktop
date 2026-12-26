import { customFieldQuery } from "./customFields.mjs";
import { addRules } from "./viewRules.mjs";

// The filters of the document list as parameters of the API of paperless-ngx.
// filters: { query, correspondent, tag, documentType, storagePath, from, to, inbox, duplicates, customField,
// rules, ordering } (all optional, ids and dates; customField is { field, op, value }, see customFields.mjs; rules
// are the ones of a saved view that the app has no filter for, see savedViews.mjs)

export const ORDERINGS = ["-created", "created", "-added", "added", "title", "-title"];

export const filterParams = (filters = {}) => {
	const params = {};
	if (filters.query) params.query = filters.query;
	// the results of a search are sorted by relevance, unless an order was chosen
	if (ORDERINGS.includes(filters.ordering)) params.ordering = filters.ordering;
	else if (!filters.query) params.ordering = "-created";
	if (filters.correspondent) params.correspondent__id = filters.correspondent;
	if (filters.tag) params.tags__id__all = filters.tag;
	if (filters.documentType) params.document_type__id = filters.documentType;
	if (filters.storagePath) params.storage_path__id = filters.storagePath;
	if (filters.from) params.created__date__gte = filters.from;
	if (filters.to) params.created__date__lte = filters.to;
	if (filters.inbox) params.is_in_inbox = true;
	if (filters.duplicates) params.has_duplicates = true;
	if (filters.customField) params.custom_field_query = customFieldQuery(filters.customField);

	return addRules(params, filters.rules);
};

// the filters above the list, without the ones of the sidebar
const EXTRA = ["documentType", "storagePath", "from", "to", "duplicates", "customField", "rules"];

const cleared = (keys) => Object.fromEntries(keys.map((key) => [key, null]));

export const NO_EXTRA_FILTERS = cleared(EXTRA);
// a saved view replaces all filters, also the ones it does not have
export const NO_FILTERS = cleared(["query", "correspondent", "tag", "inbox", "ordering", ...EXTRA]);

// is a filter besides the sidebar active?
export const hasExtraFilter = (filters = {}) => EXTRA.some((key) => filters[key]);

// do the filters show the same documents in the same order?
export const isSameList = (a, b) =>
	JSON.stringify(filterParams(a)) === JSON.stringify(filterParams(b));

// is the list limited by anything?
export const isFiltered = (filters = {}) =>
	Object.keys(NO_FILTERS).some((key) => key !== "ordering" && filters[key]);
