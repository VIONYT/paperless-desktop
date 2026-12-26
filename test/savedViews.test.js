const test = require("node:test");
const assert = require("node:assert");

const load = async () => ({
	...(await import("../js/src/savedViews.mjs")),
	...(await import("../js/src/filters.mjs"))
});

test("the filters are the same after they were saved as a view", async () => {
	const { filtersToView, viewToFilters } = await load();
	const filters = {
		correspondent: 2,
		tag: 3,
		documentType: 4,
		storagePath: 5,
		query: "tax",
		from: "2024-01-01",
		to: "2024-12-31",
		inbox: true,
		duplicates: true,
		customField: { field: 7, op: "next30", value: null },
		ordering: "-title"
	};
	const view = filtersToView("All", filters);

	assert.deepStrictEqual(viewToFilters(view), filters);
	assert.deepStrictEqual([view.name, view.sort_field, view.sort_reverse], ["All", "title", true]);
	assert.ok(
		view.filter_rules.some(
			({ rule_type: type, value }) =>
				type === 42 && value === '[7,"range",["today","in 30 days"]]'
		)
	);

	["exists", "true", "false"].forEach((op) => {
		const customField = { field: 1, op, value: null };
		assert.deepStrictEqual(
			viewToFilters(filtersToView("x", { customField })).customField,
			customField
		);
	});
});

test("a search without an order is saved by relevance and stays without an order", async () => {
	const { filtersToView, viewToFilters } = await load();
	const view = filtersToView("Search", { query: "tax", ordering: null });

	assert.deepStrictEqual([view.sort_field, view.sort_reverse], ["score", true]);
	assert.deepStrictEqual(viewToFilters(view), { query: "tax" });
});

test("rules the app has no filter for still filter the list and are saved again", async () => {
	const { filtersToView, viewToFilters, filterParams, hasExtraFilter } = await load();
	const rules = [
		{ rule_type: 6, value: "1" },
		{ rule_type: 6, value: "2" },
		{ rule_type: 22, value: "8" },
		{ rule_type: 3, value: null },
		{ rule_type: 25, value: "-1" },
		{ rule_type: 18, value: "true" },
		{ rule_type: 42, value: '["OR",[[1,"exists",true]]]' },
		{ rule_type: 999, value: "of a newer server" }
	];
	const filters = viewToFilters({
		sort_field: "added",
		sort_reverse: false,
		filter_rules: rules
	});

	assert.ok(hasExtraFilter(filters));
	assert.deepStrictEqual(filterParams(filters), {
		ordering: "added",
		tags__id__all: "1,2",
		tags__id__in: "8",
		correspondent__isnull: true,
		storage_path__isnull: false,
		archive_serial_number__isnull: true,
		custom_field_query: '["OR",[[1,"exists",true]]]'
	});
	assert.deepStrictEqual(filtersToView("x", filters).filter_rules, rules);
	// a choice in the sidebar is added to the tags, and replaces "no correspondent"
	const narrowed = filterParams({ ...filters, tag: 9, correspondent: 4 });
	assert.strictEqual(narrowed.tags__id__all, "9,1,2");
	assert.strictEqual(narrowed.correspondent__id, 4);
	assert.ok(!("correspondent__isnull" in narrowed));
});
