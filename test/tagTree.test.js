const test = require("node:test");
const assert = require("node:assert");

test("tags are shown as a tree", async () => {
	const { tagTree, possibleParents } = await import("../js/src/tagTree.mjs");
	const tags = [
		{ id: 1, name: "A", parent: 3 },
		{ id: 2, name: "B", parent: null },
		{ id: 3, name: "C", parent: null },
		{ id: 4, name: "D", parent: 1 },
		// the parent can not be seen by the user
		{ id: 5, name: "E", parent: 99 }
	];
	const tree = tagTree(tags).map(({ tag, depth }) => tag.name + depth);

	assert.deepStrictEqual(tree, ["B0", "C0", "A1", "D2", "E0"]);
	const parentsOf = (id) => possibleParents(tags, tags[id - 1]).map(({ name }) => name);
	assert.deepStrictEqual(parentsOf(3), ["B", "E"]);
	assert.deepStrictEqual(parentsOf(4), ["B", "C", "A", "E"]);
	// servers without a tree
	assert.deepStrictEqual(
		tagTree([{ id: 1 }, { id: 2 }]).map(({ depth }) => depth),
		[0, 0]
	);
});
