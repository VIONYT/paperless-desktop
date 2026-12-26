import React, { useCallback, useEffect, useRef } from "react";
import DocumentItem from "./DocumentItem";
import native from "../native";
import { splitMoney } from "../customFields.mjs";
import { useResource } from "../hooks";
import { getLanguage, t } from "../i18n";
import { nextIndex } from "../selection.mjs";

const isTyping = (target) => /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName);

// the arrow keys go from document to document, space shows the focused (or the selected) one with Quick Look.
// Enter opens it, that is what a link does.
const useKeys = (list, selection) => {
	const onKeyDown = useCallback(
		(event) => {
			if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;

			const items = Array.from(list.current.querySelectorAll(".document-item"));
			const index = items.indexOf(document.activeElement);

			if (event.key === " ") {
				const id = index >= 0 ? Number(items[index].dataset.id) : selection[0];
				// something else that is focused uses space itself
				const isOther = index < 0 && document.activeElement !== document.body;
				if (!id || isOther) return;

				event.preventDefault();
				native.documentFile(id, "quicklook");
				return;
			}

			// how many documents are in a row depends on the width of the window
			const columns = items.filter((item) => item.offsetTop === items[0].offsetTop).length;
			const next = nextIndex(event.key, index, items.length, columns);
			if (next === null) return;

			event.preventDefault();
			items[next].focus();
		},
		[list, selection]
	);

	useEffect(() => {
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [onKeyDown]);
};

const formatMoney = (value) => {
	const { currency, amount } = splitMoney(value, {});
	return new Intl.NumberFormat(getLanguage(), { style: "currency", currency }).format(amount);
};

const nameOf = (items, id) => (items.find((item) => item.id === id) || { name: "" }).name;

// the documents as lines of a table
const Rows = ({ documents, correspondents, renderItem }) => {
	const types = useResource("/api/document_types/");
	const money = useResource("/api/custom_fields/")
		.filter(({ data_type: type }) => type === "monetary")
		.map(({ id }) => id);
	const amountOf = (doc) =>
		(doc.custom_fields || []).find((f) => money.includes(f.field) && f.value);

	return (
		<>
			<div className="document-row document-head">
				<span />
				<span>{t("document.title")}</span>
				<span>{t("document.correspondent")}</span>
				<span>{t("document.documentType")}</span>
				<span>{t("document.date")}</span>
				<span className="document-amount">{t("documents.amount")}</span>
			</div>
			{documents.map((doc) => {
				const amount = amountOf(doc);

				return renderItem(doc, {
					correspondent: nameOf(correspondents, doc.correspondent),
					type: nameOf(types, doc.document_type),
					amount: amount ? formatMoney(amount.value) : ""
				});
			})}
		</>
	);
};

// The documents, as pictures or (`compact`) as lines.
// props: { documents, tags (by id), correspondents, selection, searching, compact, onSelect, onContextMenu }
const DocumentList = ({
	documents,
	tags,
	correspondents,
	selection,
	searching,
	compact,
	onSelect,
	onContextMenu
}) => {
	const list = useRef(null);
	useKeys(list, selection);

	const renderItem = (doc, row = null) => (
		<DocumentItem
			document={doc}
			row={row}
			tags={tags}
			selected={selection.includes(doc.id)}
			selecting={selection.length > 0}
			searching={searching}
			onSelect={onSelect}
			onContextMenu={onContextMenu}
			key={"document_list_" + doc.id}
		/>
	);

	return (
		<div ref={list}>
			{compact ? (
				<Rows
					documents={documents}
					correspondents={correspondents}
					renderItem={renderItem}
				/>
			) : (
				documents.map((doc) => renderItem(doc))
			)}
		</div>
	);
};

export default DocumentList;
