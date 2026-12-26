import React, { useCallback, useEffect } from "react";
import DocumentsActions from "../actions/DocumentsActions";
import DocumentsStore from "../stores/DocumentsStore";
import bus from "../bus";
import { useStore } from "../hooks";
import { t } from "../i18n";

// The buttons to the document before and after this one in the list, also in the menu "Go".
// props: { id, onGo(id) }
const DocumentNeighbours = ({ id, onGo }) => {
	const { documents, filters, page, next, isLoading } = useStore(DocumentsStore);
	const index = documents.findIndex((doc) => doc.id === id);
	const before = index > 0 ? documents[index - 1].id : null;
	const after = index >= 0 && index < documents.length - 1 ? documents[index + 1].id : null;

	// the list only has the pages that were scrolled to, so the next one is loaded in time
	const nearEnd = index >= 0 && index >= documents.length - 3;
	useEffect(() => {
		if (nearEnd && next && !isLoading) DocumentsActions.getDocuments(filters, page + 1);
	}, [nearEnd, next, isLoading, filters, page]);

	const go = useCallback((target) => target !== null && onGo(target), [onGo]);
	useEffect(() => bus.on("command:previousDocument", () => go(before)), [go, before]);
	useEffect(() => bus.on("command:nextDocument", () => go(after)), [go, after]);

	// the document was not opened from the list
	if (index < 0) return null;

	const button = (icon, key, target) => (
		<button
			type="button"
			className="btn btn-default"
			title={t(key)}
			aria-label={t(key)}
			disabled={target === null}
			onClick={() => go(target)}
		>
			<span className={"icon icon-" + icon} />
		</button>
	);

	return (
		<span className="btn-group">
			{button("left-open", "menu.previousDocument", before)}
			{button("right-open", "menu.nextDocument", after)}
		</span>
	);
};

export default DocumentNeighbours;
