// The tags as a tree: the list in the order of the tree, every tag with its depth. Servers before version
// 2.19 have no parents, then all tags are at the top. A tag whose parent can not be seen is at the top, too.
export const tagTree = (tags) => {
	const ids = new Set(tags.map(({ id }) => id));
	const childrenOf = (parent, depth) =>
		tags
			.filter((tag) => (ids.has(tag.parent) ? tag.parent : null) === parent)
			.flatMap((tag) => [{ tag, depth }, ...childrenOf(tag.id, depth + 1)]);

	return childrenOf(null, 0);
};

// what can be the parent of a tag: not itself and nothing below it
export const possibleParents = (tags, tag) => {
	const tree = tagTree(tags);
	const start = tree.findIndex((entry) => entry.tag.id === tag.id);
	const after = tree.findIndex((entry, i) => i > start && entry.depth <= tree[start].depth);

	return tree
		.filter((entry, i) => i < start || (after >= 0 && i >= after))
		.map((entry) => entry.tag);
};
