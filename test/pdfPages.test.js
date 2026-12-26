const test = require("node:test");
const assert = require("node:assert");

const load = () => import("../js/src/pdfPages.mjs");
const numbers = (pages) => pages.map(({ page }) => page);
const starts = (pages) => pages.filter(({ split }) => split).map(({ page }) => page);

test("pages are moved, rotated, removed and split", async () => {
	const {
		allPages,
		movePage,
		removePage,
		rotatePage,
		toggleSplit,
		toOperations,
		countDocuments
	} = await load();
	const pages = allPages(4);

	assert.deepStrictEqual(numbers(movePage(pages, 3, 0)), [4, 1, 2, 3]);
	assert.deepStrictEqual(numbers(movePage(pages, 0, 2)), [2, 3, 1, 4]);
	assert.strictEqual(movePage(pages, 0, -1), pages);
	assert.strictEqual(movePage(pages, 3, 4), pages);
	assert.strictEqual(rotatePage(rotatePage(pages, 1), 1)[1].rotate, 180);

	const split = toggleSplit(pages, 2);
	assert.deepStrictEqual(toOperations(split), [
		{ page: 1, rotate: 0, doc: 0 },
		{ page: 2, rotate: 0, doc: 0 },
		{ page: 3, rotate: 0, doc: 1 },
		{ page: 4, rotate: 0, doc: 1 }
	]);
	assert.strictEqual(countDocuments(split), 2);
	assert.strictEqual(countDocuments([]), 0);
	// the place of the split stays when pages change places
	assert.deepStrictEqual(starts(movePage(split, 0, 3)), [4]);
	// and it is not lost with the page that started the document
	assert.deepStrictEqual(starts(removePage(split, 2)), [4]);
	assert.strictEqual(countDocuments(removePage(removePage(split, 0), 0)), 1);
	assert.deepStrictEqual(toOperations(removePage(removePage(split, 0), 0))[0].doc, 0);
});
