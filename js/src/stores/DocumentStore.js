import { Store, createStore } from "../flux.mjs";
import DocumentActions from "../actions/DocumentActions";
import bus from "../bus";
import { handleError, handleLoadError } from "../errors";
import { t } from "../i18n";

// DOCUMENT STORE
class DocumentStore extends Store {
	constructor() {
		super();
		this.bindActions(DocumentActions);
		this.doc = null;
	}

	// GET DOCUMENT SUCCESS
	getDocumentSuccess(result) {
		this.doc = result.data;
	}

	// GET DOCUMENT FAIL: nothing changed (false), so the form keeps what the user typed
	getDocumentFail(err) {
		handleLoadError(err, "documents.loadOneFailed");
		return false;
	}

	// UPDATE DOCUMENT SUCCESS
	updateDocumentSuccess(result) {
		bus.trigger("inbox.refresh");
		bus.trigger("toast", { message: t("document.saved") });
		// another document was opened in the meantime
		if (!result.data || !this.doc || result.data.id !== this.doc.id) return false;

		// the form shows what is saved, not the values from before
		this.doc = result.data;
		bus.trigger("tabs.setActiveTitle", { title: result.data.title });
		return true;
	}

	// UPDATE DOCUMENT FAIL
	updateDocumentFail(err) {
		handleError(err, "documents.saveFailed");
		return false;
	}
}

export default createStore(DocumentStore);
