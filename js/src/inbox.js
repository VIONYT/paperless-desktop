import bus from "./bus";
import native from "./native";
import { request } from "./api";
import { isSignedIn } from "./auth";
import DocumentsStore from "./stores/DocumentsStore";
import { filterParams } from "./filters.mjs";

// The inbox: the documents with an inbox tag, they still have to be filed. Their number is shown in the
// sidebar and at the icon in the dock.

let count = 0;

export const getInboxCount = () => count;

export const refreshInbox = () =>
	request({
		method: "get",
		url: "/api/documents/",
		params: { is_in_inbox: true, page_size: 1, fields: "id" }
	})
		.then((result) => {
			// signed out in the meantime
			if (!isSignedIn()) return;

			count = result.data.count;
			native.send("setBadge", count);
			bus.trigger("inbox.count", count);
		})
		.catch(() => {
			// the list tells about errors, the number is only an extra
		});

// NEXT IN INBOX: the id of the document to go on with after the given one, null if the inbox is empty.
// `inboxTags` are the ids of the tags that mark a new document.
export const nextInInbox = async (id, inboxTags) => {
	const { documents, filters } = DocumentsStore.getState();
	const index = documents.findIndex((doc) => doc.id === id);
	const following =
		index >= 0 &&
		documents.slice(index + 1).find((doc) => doc.tags.some((tag) => inboxTags.includes(tag)));
	if (following) return following.id;

	// the end of the list, or the document was opened from somewhere else: start with the first one that is left
	const result = await request({
		method: "get",
		url: "/api/documents/",
		params: {
			...filterParams(filters.inbox ? filters : { inbox: true }),
			page_size: 2,
			fields: "id"
		}
	});
	const left = result.data.results.find((doc) => doc.id !== id);

	return left ? left.id : null;
};
