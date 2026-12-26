import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import DocumentHistory from "./DocumentHistory";
import ShareLinks from "./ShareLinks";
import { request } from "../api";
import { handleError } from "../errors";
import { formatDate } from "../dates";
import { t } from "../i18n";

// Under the form of a document: the notes, the links to share it, documents with the same
// file, similar documents and the history.
// props: { id, duplicates: [{ id, title, deleted_at }] (paperless-ngx 3 and newer) }
const DocumentDetailExtras = ({ id, duplicates = [] }) => {
	const [notes, setNotes] = useState([]);
	const [similar, setSimilar] = useState([]);
	const [draft, setDraft] = useState("");
	const url = "/api/documents/" + id + "/notes/";

	const loadNotes = useCallback(
		() =>
			request({ method: "get", url })
				.then((result) => setNotes(Array.isArray(result.data) ? result.data : []))
				// notes are not part of old servers
				.catch(() => setNotes([])),
		[url]
	);

	useEffect(() => {
		loadNotes();
		request({
			method: "get",
			url: "/api/documents/",
			params: { more_like_id: id, page_size: 6 }
		})
			.then((result) =>
				setSimilar(result.data.results.filter((doc) => doc.id !== Number(id)))
			)
			.catch(() => setSimilar([]));
	}, [id, loadNotes]);

	const addNote = () => {
		if (!draft.trim()) return;

		request({ method: "post", url, data: { note: draft } })
			.then(() => {
				setDraft("");
				loadNotes();
			})
			.catch((err) => handleError(err, "notes.addFailed"));
	};

	const removeNote = (noteId) =>
		request({ method: "delete", url, params: { id: noteId } })
			.then(loadNotes)
			.catch((err) => handleError(err, "notes.removeFailed"));

	return (
		<div className="document-extras">
			<div className="form-group">
				<label>{t("notes.title")}</label>
				{notes.map((note) => (
					<p key={note.id}>
						{note.note} <small>{formatDate(note.created, "medium")}</small>{" "}
						<button
							type="button"
							className="btn btn-mini btn-default"
							title={t("common.delete")}
							aria-label={t("common.delete")}
							onClick={() => removeNote(note.id)}
						>
							<span className="icon icon-trash" />
						</button>
					</p>
				))}
				<textarea
					className="form-control"
					rows="2"
					placeholder={t("notes.placeholder")}
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
				/>
				<button type="button" className="btn btn-default" onClick={addNote}>
					{t("notes.add")}
				</button>
			</div>

			<ShareLinks key={id} id={id} />

			{duplicates.length > 0 ? (
				<div className="form-group document-duplicates">
					<label>{t("duplicates.title")}</label>
					{duplicates.map((doc) => (
						<div key={doc.id}>
							{doc.deleted_at ? (
								doc.title + " " + t("duplicates.inTrash")
							) : (
								<Link to={"/document/" + doc.id}>{doc.title}</Link>
							)}
						</div>
					))}
				</div>
			) : null}

			{similar.length > 0 ? (
				<div className="form-group">
					<label>{t("similar.title")}</label>
					{similar.map((doc) => (
						<div key={doc.id}>
							<Link to={"/document/" + doc.id}>{doc.title}</Link>
						</div>
					))}
				</div>
			) : null}

			<DocumentHistory key={"history" + id} id={id} />
		</div>
	);
};

export default DocumentDetailExtras;
