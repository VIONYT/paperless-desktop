const test = require("node:test");
const assert = require("node:assert");

test("the text of the tour is next to what it explains and inside of the window", async () => {
	const { placeBubble } = await import("../js/src/tour.mjs");
	const bubble = { width: 300, height: 150 };
	const view = { width: 1000, height: 700 };
	const at = (left, top, width, height) =>
		placeBubble({ left, top, width, height }, bubble, view);

	assert.deepStrictEqual(placeBubble(null, bubble, view), { left: 350, top: 275 });
	assert.deepStrictEqual(at(400, 50, 100, 30), { left: 300, top: 94 }, "below");
	assert.deepStrictEqual(at(940, 640, 50, 50), { left: 686, top: 476 }, "above, not cut off");
	assert.deepStrictEqual(at(0, 50, 220, 650), { left: 234, top: 90 }, "beside the sidebar");
});
