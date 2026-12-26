const test = require("node:test");
const assert = require("node:assert");

const load = () => import("../js/src/customFields.mjs");

test("only the changed custom fields of a document are replaced", async () => {
	const { applyFieldChanges } = await load();
	// the reminder (9) was added on the server while the form was open
	const current = [
		{ field: 1, value: "old" },
		{ field: 2, value: "gone" },
		{ field: 9, value: "2099-01-01" }
	];

	assert.deepStrictEqual(
		applyFieldChanges(current, { 1: { value: "new" }, 2: null, 3: { value: null } }),
		[
			{ field: 9, value: "2099-01-01" },
			{ field: 1, value: "new" },
			{ field: 3, value: null }
		]
	);
	assert.deepStrictEqual(applyFieldChanges(undefined, {}), []);
});

test("money has a currency and two decimals", async () => {
	const { splitMoney, joinMoney } = await load();
	const usd = { extra_data: { default_currency: "USD" } };

	assert.deepStrictEqual(splitMoney("GBP-12.50", usd), { currency: "GBP", amount: "-12.50" });
	assert.deepStrictEqual(splitMoney("12.5", usd), { currency: "USD", amount: "12.5" });
	assert.deepStrictEqual(splitMoney(null, {}), { currency: "EUR", amount: "" });
	assert.strictEqual(joinMoney("eur", "12.5"), "EUR12.50");
	assert.strictEqual(joinMoney("EUR", ""), null);
});

test("the options of a select field of old and new servers", async () => {
	const { selectOptions } = await load();
	const options = [{ id: "x", label: "A" }];

	assert.deepStrictEqual(selectOptions({ extra_data: { select_options: options } }), options);
	assert.deepStrictEqual(selectOptions({ extra_data: { select_options: ["A"] } }), [
		{ id: 0, label: "A" }
	]);
	assert.deepStrictEqual(selectOptions({ extra_data: null }), []);
});

test("the query of a custom field", async () => {
	const { customFieldQuery } = await load();
	const query = (op, value) =>
		JSON.parse(customFieldQuery({ field: 5, op, value }, new Date(2026, 11, 15)));

	assert.deepStrictEqual(query("next30"), [5, "range", ["2026-12-15", "2027-01-14"]]);
	assert.deepStrictEqual(query("exists"), [5, "exists", true]);
	assert.deepStrictEqual(query("false"), [5, "exact", false]);
	assert.deepStrictEqual(query("icontains", "abc"), [5, "icontains", "abc"]);
});
