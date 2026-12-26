import { Actions, createActions } from "../flux.mjs";
import { request } from "../api";
import { filterParams } from "../filters.mjs";
import { runBulkEdit } from "../bulkEdit";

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

	// GET DOCS: `filters` are the filters of the list (see filters.mjs)
	getDocuments(filters = {}, page = 1) {
		this.actions.setLoading(true);

		request({
			method: "get",
			url: "/api/documents/",
			params: { ...filterParams(filters), page: page }
		})
			.then((result) =>
				this.actions.getDocumentsSuccess({ data: result.data, filters, page })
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
			.then(() =>
				method === "delete"
					? this.actions.deleteDocumentsSuccess(ids)
					: reloadDocuments(this.actions, ids)
			)
			.catch(this.actions.bulkEditFail);
	}

	// DELETE DOCUMENT
	deleteDocuments(ids) {
		Promise.all(
			ids.map((id) => request({ method: "delete", url: "/api/documents/" + id + "/" }))
		)
			.then(() => this.actions.deleteDocumentsSuccess(ids))
			.catch(this.actions.deleteDocumentsFail);
	}
}

export default createActions(DocumentsActions);
