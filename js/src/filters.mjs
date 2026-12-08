// The filters of the document list as parameters of the API of paperless-ngx.
// filters: { correspondent, tag, documentType, storagePath, from, to, ordering } (all optional, ids and dates)

export const ORDERINGS = ["-created", "created", "-added", "added", "title", "-title"];

export const filterParams = (filters = {}) => {
	const params = {
		ordering: ORDERINGS.includes(filters.ordering) ? filters.ordering : "-created"
	};
	if (filters.correspondent) params.correspondent__id = filters.correspondent;
	if (filters.tag) params.tags__id__all = filters.tag;
	if (filters.documentType) params.document_type__id = filters.documentType;
	if (filters.storagePath) params.storage_path__id = filters.storagePath;
	if (filters.from) params.created__date__gte = filters.from;
	if (filters.to) params.created__date__lte = filters.to;

	return params;
};

// is a filter besides the sidebar (type, dates) active?
export const hasExtraFilter = (filters = {}) =>
	!!(filters.documentType || filters.storagePath || filters.from || filters.to);
