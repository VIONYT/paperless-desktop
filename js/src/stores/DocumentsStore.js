import { Store, createStore } from "../flux.mjs";
import DocumentsActions from "../actions/DocumentsActions";
import { handleError, handleLoadError } from "../errors";
import { getHost } from "../api";

// the first page of the unfiltered list is kept (per server) to show something without a connection
const cacheKey = () => "cache.documents." + getHost();

const isUnfiltered = (filters) =>
	Object.keys(filters).every((k) => k === "ordering" || !filters[k]);

const readCache = () => {
	try {
		return JSON.parse(localStorage.getItem(cacheKey())) || [];
	} catch {
		return [];
	}
};

const writeCache = (documents) => {
	try {
		localStorage.setItem(cacheKey(), JSON.stringify(documents));
	} catch {
		// the storage is full or not available: no cache
	}
};

// DOCUMENTS STORE
class DocumentsStore extends Store {
	constructor() {
		super();
		this.bindActions(DocumentsActions);
		this.documents = [];
		this.filters = {};
		this.isLoading = true;
		this.page = 0;
		this.next = null;
	}

	// SET LOADING
	setLoading(state) {
		this.isLoading = state;
	}

	// RESET DOCUMENTS
	resetDocuments() {
		this.page = 0;
		this.documents = [];
	}

	// GET DOCUMENTS SUCCESS
	getDocumentsSuccess(result) {
		// another filter than before starts with an empty list
		if (JSON.stringify(this.filters) !== JSON.stringify(result.filters)) {
			this.resetDocuments();
		}

		this.documents = this.documents.concat(result.data.results);
		this.page += 1;
		this.filters = result.filters;
		this.isLoading = false;
		this.next = result.data.next;

		if (this.page === 1 && isUnfiltered(result.filters))
			writeCache(this.documents.slice(0, 50));
	}

	// GET DOCUMENTS FAIL
	getDocumentsFail(err) {
		this.isLoading = false;
		// without a connection the list of the last time is shown (with the banner to try again)
		if (!err.response && this.documents.length === 0) this.documents = readCache();
		handleLoadError(err, "documents.loadFailed");
	}

	// DOCUMENTS UPDATED: the documents in the list show the changes
	documentsUpdated(updated) {
		const byId = {};
		updated.forEach((doc) => {
			byId[doc.id] = doc;
		});

		this.documents = this.documents.map((doc) =>
			byId[doc.id] ? { ...doc, ...byId[doc.id] } : doc
		);
	}

	// BULK EDIT FAIL
	bulkEditFail(err) {
		handleError(err, "documents.saveFailed");
	}

	// DELETE DOCUMENTS SUCCESS
	deleteDocumentsSuccess(ids) {
		const removed = ids.map(String);
		this.documents = this.documents.filter((d) => !removed.includes(String(d.id)));
	}

	// DELETE DOCUMENTS FAIL
	deleteDocumentsFail(err) {
		handleError(err, "documents.deleteFailed");
	}
}

export default createStore(DocumentsStore);
