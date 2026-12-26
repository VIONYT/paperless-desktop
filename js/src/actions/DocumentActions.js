import { Actions, createActions } from "../flux.mjs";
import { request } from "../api";
import { applyFieldChanges } from "../customFields.mjs";

// the fields of a document the user can edit in the app
const EDITABLE_FIELDS = [
	"title",
	"content",
	"correspondent",
	"document_type",
	"storage_path",
	"tags",
	"created",
	"archive_serial_number"
];

// the custom fields on the server with the changes of the user (see applyFieldChanges)
const mergedFields = async (doc) => {
	const current = await request({ method: "get", url: "/api/documents/" + doc.id + "/" });
	return applyFieldChanges(current.data.custom_fields, doc.fieldChanges);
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

	// UPDATE DOCUMENT: `doc.fieldChanges` are the changes of the custom fields
	updateDocument(doc) {
		// only send what can be changed, the rest of the document is read-only
		const data = {};
		EDITABLE_FIELDS.forEach((field) => {
			if (field in doc) data[field] = doc[field];
		});

		const changed = Object.keys(doc.fieldChanges || {}).length > 0;
		const save = async () => {
			if (changed) data.custom_fields = await mergedFields(doc);
			return request({ method: "patch", url: "/api/documents/" + doc.id + "/", data: data });
		};

		save().then(this.actions.updateDocumentSuccess).catch(this.actions.updateDocumentFail);
	}
}

export default createActions(DocumentActions);
