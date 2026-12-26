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

test("waitForTask waits for the end of a task and gives up on one that can not be seen", async () => {
	const { waitForTask } = await import("../js/src/tasks.mjs");
	const answers = (...list) => {
		const load = async () => {
			load.calls += 1;
			const answer = list[Math.min(load.calls, list.length) - 1];
			if (answer instanceof Error) throw answer;
			return answer && { status: answer };
		};
		load.calls = 0;
		return load;
	};

	const success = answers("PENDING", new Error("network"), "STARTED", "SUCCESS");
	assert.strictEqual((await waitForTask(success, { interval: 1 })).status, "SUCCESS");
	assert.strictEqual(success.calls, 4);
	assert.strictEqual((await waitForTask(answers("FAILURE"), { interval: 1 })).status, "FAILURE");

	const hidden = answers(null);
	assert.strictEqual(await waitForTask(hidden, { interval: 1 }), null);
	assert.strictEqual(hidden.calls, 5);
	assert.strictEqual(await waitForTask(answers("STARTED"), { interval: 1, timeout: 20 }), null);
});
