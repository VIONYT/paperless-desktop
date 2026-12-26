const test = require("node:test");
const assert = require("node:assert");

test("the history describes what was changed", async () => {
	const { describeChanges } = await import("../js/src/history.mjs");
	const changes = {
		title: ["Old", "New"],
		correspondent: ["None", "3"],
		content: ["x", "y".repeat(200)],
		tags: { type: "m2m", operation: "delete", objects: ["Tax", "Car"] },
		custom_fields: { type: "custom_field", field: "Amount", value: "EUR1.00" }
	};

	assert.deepStrictEqual(describeChanges(changes, { correspondent: { 3: "ACME" } }), [
		{ field: "title", custom: false, text: "Old → New" },
		{ field: "correspondent", custom: false, text: "– → ACME" },
		{ field: "content", custom: false, text: "y".repeat(100) + "…" },
		{ field: "tags", custom: false, text: "− Tax, Car" },
		{ field: "Amount", custom: true, text: "EUR1.00" }
	]);
	assert.deepStrictEqual(describeChanges(null), []);
});
