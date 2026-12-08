const test = require("node:test");
const assert = require("node:assert");

test("tasks of the old and the new API look the same", async () => {
	const { tasksOf, firstTask } = await import("../js/src/tasks.mjs");

	const old = [{ task_id: "a", status: "SUCCESS", task_file_name: "a.pdf", result: "ok" }];
	const current = {
		results: [
			{
				task_id: "b",
				status: "failure",
				input_data: { filename: "b.pdf" },
				result_data: { error_message: "bad" }
			}
		]
	};

	assert.deepStrictEqual(tasksOf(old)[0].status, "SUCCESS");
	assert.deepStrictEqual(tasksOf(current)[0].status, "FAILURE");
	assert.strictEqual(tasksOf(current)[0].task_file_name, "b.pdf");
	assert.strictEqual(tasksOf(current)[0].result, "bad");
	assert.strictEqual(firstTask({ results: [] }), null);
	assert.strictEqual(firstTask(old).task_id, "a");
});
