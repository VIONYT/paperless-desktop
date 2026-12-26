import { Actions, createActions } from "../flux.mjs";
import { request } from "../api";
import { applyFieldChanges } from "../customFields.mjs";
import { clearSaved, getDraft } from "../drafts";

// the custom fields on the server with the changes of the user (see applyFieldChanges)
const mergedFields = async (id, fieldChanges) => {
	const current = await request({ method: "get", url: "/api/documents/" + id + "/" });
	return applyFieldChanges(current.data.custom_fields, fieldChanges);
};

// DOCUMENT ACTIONS
class DocumentActions extends Actions {
	constructor() {
		super();
		this.generateActions(
			"getDocumentSuccess",
			"getDocumentFail",
			"updateDocumentSuccess",
			"updateDocumentFail"
		);
	}

	// GET DOC
	getDocument(id) {
		request({ method: "get", url: "/api/documents/" + id + "/" })
			.then(this.actions.getDocumentSuccess)
			.catch(this.actions.getDocumentFail);
	}

	// UPDATE DOCUMENT: sends what the user changed (see drafts.js), `more` is changed in addition. Everything
	// else is not sent, so changes of others are not overwritten. Resolves to true if it worked.
	async updateDocument(id, more = {}) {
		const draft = getDraft(id);
		// `fieldChanges` are the changes of the custom fields
		const { fieldChanges, ...data } = { ...draft, ...more };

		try {
			if (fieldChanges) data.custom_fields = await mergedFields(id, fieldChanges);
			const result = await request({
				method: "patch",
				url: "/api/documents/" + id + "/",
				data: data
			});
			clearSaved(id, draft);
			this.actions.updateDocumentSuccess(result);
			return true;
		} catch (err) {
			this.actions.updateDocumentFail(err);
			return false;
		}
	}
}

export default createActions(DocumentActions);
