import bus from "./bus";
import native from "./native";
import { request } from "./api";
import { isSignedIn } from "./auth";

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
