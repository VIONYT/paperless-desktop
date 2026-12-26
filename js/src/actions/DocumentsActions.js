import { Actions, createActions } from "../flux.mjs";
import { request } from "../api";
import { filterParams } from "../filters.mjs";
import { firstTask, waitForTask } from "../tasks.mjs";

// RELOAD DOCUMENTS: loads the changed documents again, the list shows the changes without a new page load
const reloadDocuments = (actions, ids) =>
	request({
		method: "get",
		url: "/api/documents/",
		params: { id__in: ids.join(","), page_size: ids.length }
	})
		.then((result) => actions.documentsUpdated(result.data.results))
		.catch(actions.bulkEditFail);

// WAIT FOR BULK EDIT: paperless-ngx 3.5 and newer only queue the change and answer with the id of a
// task, older servers are done with the answer. Rejects if the task failed.
const waitForBulkEdit = async (result) => {
	const taskId = result.data && result.data.task_id;
	if (!taskId) return;

	const task = await waitForTask(() =>
		request({ method: "get", url: "/api/tasks/", params: { task_id: taskId } }).then((answer) =>
			firstTask(answer.data)
		)
	);
	if (task && task.status !== "SUCCESS") throw new Error(task.result);
};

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

	// BULK EDIT: changes or deletes several documents at once, `method` is one of the methods of
	// paperless-ngx: "delete", "set_correspondent", "modify_tags", "rotate" or "merge" (see the
	// parameters there). Rotating and merging have their own endpoints since API version 10, older
	// servers only know them at the bulk edit endpoint.
	bulkEdit(ids, method, parameters = {}) {
		const legacy = () =>
			request({
				method: "post",
				url: "/api/documents/bulk_edit/",
				data: { documents: ids, method: method, parameters: parameters }
			});
		const own = ["rotate", "merge"].includes(method);

		(own
			? request({
					method: "post",
					url: "/api/documents/" + method + "/",
					data: { documents: ids, ...parameters }
				}).catch((err) =>
					err.response && err.response.status === 404 ? legacy() : Promise.reject(err)
				)
			: legacy()
		)
			.then(waitForBulkEdit)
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
