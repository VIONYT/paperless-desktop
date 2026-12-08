const test = require("node:test");
const assert = require("node:assert");

test("filterParams builds the parameters of the API", async () => {
	const { filterParams, hasExtraFilter } = await import("../js/src/filters.mjs");

	assert.deepStrictEqual(filterParams(), { ordering: "-created" });
	assert.deepStrictEqual(
		filterParams({
			correspondent: 2,
			tag: 3,
			documentType: 4,
			storagePath: 5,
			from: "2024-01-01",
			to: "2024-12-31",
			ordering: "title"
		}),
		{
			ordering: "title",
			correspondent__id: 2,
			tags__id__all: 3,
			document_type__id: 4,
			storage_path__id: 5,
			created__date__gte: "2024-01-01",
			created__date__lte: "2024-12-31"
		}
	);
	assert.strictEqual(filterParams({ ordering: "bogus" }).ordering, "-created");
	assert.ok(hasExtraFilter({ from: "2024-01-01" }));
	assert.ok(!hasExtraFilter({ tag: 1 }));
});
