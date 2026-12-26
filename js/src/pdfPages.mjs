// The pages in the PDF editor: a list of { page (number in the file), rotate (degrees), split (a new document
// starts with this page) } in the new order. Pure functions, so they are easy to test.

export const allPages = (count) =>
	Array.from({ length: count }, (_, index) => ({ page: index + 1, rotate: 0, split: false }));

// MOVE PAGE: from one position to another. The places of the splits stay, not the pages at them.
export const movePage = (pages, from, to) => {
	if (to < 0 || to >= pages.length || from === to) return pages;

	const order = pages.slice();
	order.splice(to, 0, ...order.splice(from, 1));

	return order.map((entry, index) => ({ ...entry, split: pages[index].split }));
};

// REMOVE PAGE: if a new document started with it, it starts with the next page
export const removePage = (pages, index) =>
	pages
		.map((entry, i) =>
			i === index + 1 && pages[index].split ? { ...entry, split: true } : entry
		)
		.filter((entry, i) => i !== index);

export const rotatePage = (pages, index) =>
	pages.map((entry, i) =>
		i === index ? { ...entry, rotate: (entry.rotate + 90) % 360 } : entry
	);

export const toggleSplit = (pages, index) =>
	pages.map((entry, i) => (i === index ? { ...entry, split: !entry.split } : entry));

// TO OPERATIONS: as the API expects them, `doc` is the number of the new document. The first page always
// starts the first document.
export const toOperations = (pages) => {
	let doc = 0;

	return pages.map(({ page, rotate, split }, index) => {
		if (split && index > 0) doc += 1;
		return { page, rotate, doc };
	});
};

export const countDocuments = (pages) =>
	pages.filter(({ split }, index) => index === 0 || split).length;
