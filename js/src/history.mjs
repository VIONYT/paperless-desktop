// The changes in the history of a document. A change is [old, new], or for tags and custom fields
// { type: "m2m", operation, objects: [names] } and { type: "custom_field", field, value }.

const MAX_LENGTH = 100;
const NONE = "–";

const textOf = (value, names) => {
	const text = ["None", ""].includes(value ?? "") ? NONE : String(value);
	const shown = (names && names[text]) || text;

	return shown.length > MAX_LENGTH ? shown.slice(0, MAX_LENGTH) + "…" : shown;
};

// DESCRIBE CHANGES: [{ field, custom (is it the name of a custom field?), text }]
// `names` are the names of what is only an id: { correspondent: { 3: "ACME" }, ... }
export const describeChanges = (changes, names = {}) =>
	Object.entries(changes || {}).map(([field, change]) => {
		if (change && change.type === "custom_field")
			return { field: change.field, custom: true, text: textOf(change.value) };
		if (change && change.type === "m2m")
			return {
				field,
				custom: false,
				text: (change.operation === "delete" ? "− " : "+ ") + change.objects.join(", ")
			};

		const [before, after] = Array.isArray(change) ? change : [null, change];
		// the old text of a document does not help, it is long
		const text =
			field === "content"
				? textOf(after)
				: textOf(before, names[field]) + " → " + textOf(after, names[field]);

		return { field, custom: false, text };
	});
