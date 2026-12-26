import { Store, createStore } from "../flux.mjs";
import DocumentsActions from "../actions/DocumentsActions";
import { handleError, handleLoadError } from "../errors";
import { getHost } from "../api";
import { isSameList } from "../filters.mjs";
import bus from "../bus";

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

// without the text of the documents (`content`): it is private and big
const writeCache = (documents) => {
	try {
		const slim = documents.map(({ content, ...rest }) => rest);
		localStorage.setItem(cacheKey(), JSON.stringify(slim));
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
		this.failed = false;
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
		// a late answer with more documents of a filter that is not active anymore
		if (result.page > 1 && !isSameList(this.filters, result.filters)) return false;

		if (result.replace) this.resetDocuments();
		// a new document on the server moves the pages, so the last one of a page can come again
		const known = new Set(this.documents.map((doc) => doc.id));
		this.documents = this.documents.concat(
			result.data.results.filter((doc) => !known.has(doc.id))
		);
		this.page = result.page;
		this.filters = result.filters;
		this.isLoading = false;
		this.failed = false;
		this.next = result.data.next;

		if (this.page === 1 && isUnfiltered(result.filters))
			writeCache(this.documents.slice(0, 50));

		return true;
	}

	// GET DOCUMENTS FAIL
	getDocumentsFail({ err, filters }) {
		this.isLoading = false;
		this.failed = true;
		// without a connection the list of the last time is shown (with the banner to try again), but
		// it is the list without filters, so only if no filter is set
		const offline = !err.response && this.documents.length === 0;
		if (offline && isUnfiltered(filters)) this.documents = readCache();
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
		bus.trigger("inbox.refresh");
	}

	// BULK EDIT FAIL
	bulkEditFail(err) {
		handleError(err, "documents.saveFailed");
	}

	// DELETE DOCUMENTS SUCCESS
	deleteDocumentsSuccess(ids) {
		const removed = ids.map(String);
		this.documents = this.documents.filter((d) => !removed.includes(String(d.id)));
		bus.trigger("inbox.refresh");
	}

	// DELETE DOCUMENTS FAIL
	deleteDocumentsFail(err) {
		handleError(err, "documents.deleteFailed");
	}
}

export default createStore(DocumentsStore);
