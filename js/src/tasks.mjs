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
