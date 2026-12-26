import { Actions, createActions } from "../flux.mjs";
import { request } from "../api";
import { filterParams } from "../filters.mjs";
import { runBulkEdit } from "../bulkEdit";

const PAGE_SIZE = 25;

// RELOAD DOCUMENTS: loads the changed documents again, the list shows the changes without a new page load
const reloadDocuments = (actions, ids) =>
	request({
		method: "get",
		url: "/api/documents/",
		params: { id__in: ids.join(","), page_size: ids.length }
	})
		.then((result) => actions.documentsUpdated(result.data.results))
		.catch(actions.bulkEditFail);

// DOCUMENTS ACTIONS
class DocumentsActions extends Actions {
	constructor() {
		super();
		this.generateActions(
			"getDocumentsSuccess",
			"getDocumentsFail",
			"deleteDocumentsSuccess",
			"deleteDocumentsFail",
			"documentsUpdated",
			"bulkEditFail",
			"setLoading",
			"resetDocuments"
		);
	}

	// GET DOCS: `filters` are the filters of the list (see filters.mjs). The answer is added to the list, or
	// starts it again if it is the first page.
	getDocuments(filters = {}, page = 1) {
		this.actions.loadDocuments(filters, page, { page: page, page_size: PAGE_SIZE });
	}

	// REFRESH DOCUMENTS: loads all pages the list has again, with one request
	refreshDocuments(filters, pages) {
		this.actions.loadDocuments(filters, pages, { page: 1, page_size: pages * PAGE_SIZE });
	}

	// LOAD DOCUMENTS: `page` is the last page the list has after the answer
	loadDocuments(filters, page, paging) {
		this.actions.setLoading(true);

		request({
			method: "get",
			url: "/api/documents/",
			params: { ...filterParams(filters), ...paging }
		})
			.then((result) =>
				this.actions.getDocumentsSuccess({
					data: result.data,
					filters,
					page,
					replace: paging.page === 1
				})
			)
			.catch((err) => this.actions.getDocumentsFail({ err, filters }));
	}

	// SEARCH DOCUMENTS
	searchDocuments(query) {
		this.actions.resetDocuments();
		this.actions.getDocuments({ query: query });
	}

	// BULK EDIT: changes several documents with one request, the list shows the result
	bulkEdit(ids, method, parameters) {
		runBulkEdit(ids, method, parameters)
			.then(() => reloadDocuments(this.actions, ids))
			.catch(this.actions.bulkEditFail);
	}

	// DELETE DOCUMENTS: resolves to true if it worked
	deleteDocuments(ids) {
		return runBulkEdit(ids, "delete")
			.then(() => {
				this.actions.deleteDocumentsSuccess(ids);
				return true;
			})
			.catch((err) => {
				this.actions.deleteDocumentsFail(err);
				return false;
			});
	}
}

export default createActions(DocumentsActions);
