const test = require("node:test");
const assert = require("node:assert");

test("only the marks of the search are used, everything else stays text", async () => {
	const { excerptParts } = await import("../js/src/excerpt.mjs");

	assert.deepStrictEqual(
		excerptParts(
			'a &lt;b&gt; &amp;lt; <b>tax</b>, <span class="match">bill</span> <img src=x>'
		),
		[
			{ text: "a <b> &lt; ", found: false },
			{ text: "tax", found: true },
			{ text: ", ", found: false },
			{ text: "bill", found: true },
			{ text: " <img src=x>", found: false }
		]
	);
	assert.deepStrictEqual(excerptParts(""), []);
});
