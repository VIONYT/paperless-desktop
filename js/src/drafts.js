import bus from "./bus";
import { getHost } from "./api";

// What the user changed at documents and did not save yet: { <field>: <value> } for every document, so it is
// still there after switching to another tab. Only in memory, the window asks before it is closed.
const drafts = new Map();

const keyOf = (id) => getHost() + "/" + id;

const store = (id, changes) => {
	if (Object.keys(changes).length > 0) drafts.set(keyOf(id), changes);
	else drafts.delete(keyOf(id));
	bus.trigger("drafts.changed");
};

export const getDraft = (id) => drafts.get(keyOf(id)) || {};

export const hasDraft = (id) => drafts.has(keyOf(id));

export const hasDrafts = () => drafts.size > 0;

export const addToDraft = (id, changes) => store(id, { ...getDraft(id), ...changes });

export const clearDraft = (id) => store(id, {});

export const clearDrafts = () => {
	drafts.clear();
	bus.trigger("drafts.changed");
};

// CLEAR SAVED: `sent` is the draft as it was when it was sent, that is on the server now. What was changed
// since then is not, so it stays.
export const clearSaved = (id, sent) =>
	store(
		id,
		Object.fromEntries(
			Object.entries(getDraft(id)).filter(([key, value]) => sent[key] !== value)
		)
	);

// the main process asks the user, see "will-prevent-unload" in main/windows.js
window.addEventListener("beforeunload", (event) => {
	if (hasDrafts()) event.preventDefault();
});
