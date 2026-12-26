// The tasks of paperless-ngx in the shape of the old and of the new API (version 10): the status is
// lower case, the file name is in `input_data`, the result in `result_data`, and the list is paginated.

const describeResult = (data) =>
	data
		? data.error_message || data.reason || (data.document_id ? "#" + data.document_id : "")
		: "";

export const normalizeTask = (task) => ({
	...task,
	status: String(task.status || "").toUpperCase(),
	task_file_name: task.task_file_name ?? (task.input_data && task.input_data.filename) ?? "",
	result: task.result ?? describeResult(task.result_data)
});

// the list of tasks in an answer: an array, or a page with results
export const tasksOf = (data) =>
	(Array.isArray(data) ? data : (data && data.results) || []).map(normalizeTask);

// the first task of an answer, or null
export const firstTask = (data) => tasksOf(data)[0] || null;

const FINISHED = ["SUCCESS", "FAILURE", "REVOKED"];
// not every user may see the tasks: stop after a few answers without the task
const MAX_MISSING = 5;

// WAIT FOR TASK: asks with `loadTask` (resolves to a task or null) until the task is finished.
// Resolves to the finished task, or to null if it takes too long or can not be seen.
export const waitForTask = async (loadTask, { interval = 500, timeout = 120000 } = {}) => {
	const end = Date.now() + timeout;
	let missing = 0;

	/* eslint-disable no-await-in-loop -- one question after the other is the point of polling */
	while (Date.now() < end && missing < MAX_MISSING) {
		const task = await loadTask().catch(() => null);
		if (task && FINISHED.includes(task.status)) return task;

		missing = task ? 0 : missing + 1;
		await new Promise((resolve) => setTimeout(resolve, interval));
	}
	/* eslint-enable no-await-in-loop */

	return null;
};
