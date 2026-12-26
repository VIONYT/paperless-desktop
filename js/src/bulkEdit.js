import { request } from "./api";
import { firstTask, waitForTask } from "./tasks.mjs";

// these have their own endpoint in API version 10, older servers only know them at the bulk edit endpoint
const OWN_ENDPOINT = ["rotate", "merge", "edit_pdf"];

// paperless-ngx 3.5 and newer only queue the change and answer with the id of a task, older servers are done
// with the answer. Rejects if the task failed.
const waitForResult = async (result) => {
	const taskId = result.data && result.data.task_id;
	if (!taskId) return;

	const task = await waitForTask(() =>
		request({ method: "get", url: "/api/tasks/", params: { task_id: taskId } }).then((answer) =>
			firstTask(answer.data)
		)
	);
	if (task && task.status !== "SUCCESS") throw new Error(task.result);
};

// RUN BULK EDIT: the server changes the documents, resolves when it is done
export const runBulkEdit = (ids, method, parameters = {}) => {
	const legacy = () =>
		request({
			method: "post",
			url: "/api/documents/bulk_edit/",
			data: { documents: ids, method: method, parameters: parameters }
		});
	const own = () =>
		request({
			method: "post",
			url: "/api/documents/" + method + "/",
			data: { documents: ids, ...parameters }
			// 405: an old server takes the name for the id of a document
		}).catch((err) =>
			err.response && [404, 405].includes(err.response.status)
				? legacy()
				: Promise.reject(err)
		);

	return (OWN_ENDPOINT.includes(method) ? own() : legacy()).then(waitForResult);
};
