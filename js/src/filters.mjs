import { customFieldQuery } from "./customFields.mjs";

// The filters of the document list as parameters of the API of paperless-ngx.
// filters: { query, correspondent, tag, documentType, storagePath, from, to, inbox, customField, ordering }
// (all optional, ids and dates; customField is { field, op, value }, see customFields.mjs)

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
	if (filters.customField) params.custom_field_query = customFieldQuery(filters.customField);

	return params;
};

// is a filter besides the sidebar (type, dates, custom field) active?
export const hasExtraFilter = (filters = {}) =>
	["documentType", "storagePath", "from", "to", "customField"].some((key) => filters[key]);
