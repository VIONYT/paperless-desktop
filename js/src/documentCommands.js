import DocumentsActions from "./actions/DocumentsActions";
import DocumentsStore from "./stores/DocumentsStore";
import { tagChange } from "./selection.mjs";
import bus from "./bus";
import { request, serverHas } from "./api";
import { confirmDelete } from "./dialogs";
import { handleError } from "./errors";
import { t } from "./i18n";

// the documents of the list with these ids
const documentsOf = (ids) =>
	DocumentsStore.getState().documents.filter((doc) => ids.includes(doc.id));

const restore = (ids) =>
	request({ method: "post", url: "/api/trash/", data: { documents: ids, action: "restore" } })
		.then(() => bus.trigger("documents.refresh"))
		.catch((err) => handleError(err, "documents.restoreFailed"));

// DELETE DOCUMENTS: they go to the trash of the server, so it can be undone and the user is not asked before.
// Servers without a trash delete them for good, then the user has to confirm it. Resolves to true if they are
// deleted.
export const deleteDocuments = async (ids) => {
	const undoable = serverHas("2.13");
	const [titleKey, values] =
		ids.length === 1
			? ["document.deleteConfirmTitle"]
			: ["documents.deleteMany", { count: ids.length }];
	if (!undoable && !(await confirmDelete(titleKey, values))) return false;

	const deleted = await DocumentsActions.deleteDocuments(ids);
	if (deleted && undoable)
		bus.trigger("toast", {
			message: t("documents.deleted", { count: ids.length }),
			action: { label: t("common.undo"), run: () => restore(ids) }
		});

	return deleted;
};

// RUN DOCUMENT COMMAND: the choice in the context menu or in the selection bar,
// `action` is "edit", "delete", "correspondent" or "tag", `id` the chosen correspondent or tag
export const runDocumentCommand = ({ action, documentIds, id }, router) => {
	if (action === "edit") router.push("/document/" + documentIds[0]);
	else if (action === "delete") deleteDocuments(documentIds);
	else if (action === "correspondent")
		DocumentsActions.bulkEdit(documentIds, "set_correspondent", { correspondent: id });
	else if (action === "tag")
		DocumentsActions.bulkEdit(documentIds, "modify_tags", {
			add_tags: [],
			remove_tags: [],
			...tagChange(documentsOf(documentIds), id)
		});
};
