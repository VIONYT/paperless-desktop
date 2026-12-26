import React, { useState } from "react";
import { request } from "../api";
import { handleError } from "../errors";
import { formatDate } from "../dates";
import { describeChanges } from "../history.mjs";
import { useResource } from "../hooks";
import { t } from "../i18n";

// the fields that are also in the form have a name in every language
const LABELS = {
	title: "document.title",
	content: "document.content",
	correspondent: "document.correspondent",
	document_type: "document.documentType",
	storage_path: "document.storagePath",
	tags: "document.tags",
	created: "document.date",
	archive_serial_number: "document.asn"
};
const ACTIONS = ["create", "update", "delete"];

const namesOf = (items) => Object.fromEntries(items.map(({ id, name }) => [id, name]));

const HistoryList = ({ entries }) => {
	const names = {
		correspondent: namesOf(useResource("/api/correspondents/")),
		document_type: namesOf(useResource("/api/document_types/")),
		storage_path: namesOf(useResource("/api/storage_paths/"))
	};

	return entries.map(({ id, timestamp, action, actor, changes }) => (
		<div className="history-entry" key={id}>
			<strong>{ACTIONS.includes(action) ? t("history." + action) : action}</strong>{" "}
			<small>
				{formatDate(timestamp, "medium")}, {actor ? actor.username : t("history.system")}
			</small>
			{describeChanges(changes, names).map(({ field, custom, text }) => (
				<div className="selectable" key={field}>
					{!custom && LABELS[field] ? t(LABELS[field]) : field}: {text}
				</div>
			))}
		</div>
	));
};

// Who changed what at a document, loaded when it is asked for. props: { id }
const DocumentHistory = ({ id }) => {
	const [entries, setEntries] = useState(null);

	const load = () =>
		request({ method: "get", url: "/api/documents/" + id + "/history/" })
			.then((result) => setEntries(result.data))
			.catch((err) => handleError(err, "history.failed", "history.failedMessage"));

	return (
		<div className="form-group">
			<label>{t("history.title")}</label>
			{entries ? (
				<HistoryList entries={entries} />
			) : (
				<button type="button" className="btn btn-default" onClick={load}>
					{t("history.show")}
				</button>
			)}
			{entries && entries.length === 0 ? <p>{t("history.empty")}</p> : null}
		</div>
	);
};

export default DocumentHistory;
