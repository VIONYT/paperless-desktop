import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { request, getHost } from "../api";
import { handleError } from "../errors";
import { formatDate } from "../dates";
import { t } from "../i18n";

// Under the form of a document: the notes, similar documents and a link to share the document.
// props: { id }
const DocumentDetailExtras = ({ id }) => {
	const [notes, setNotes] = useState([]);
	const [similar, setSimilar] = useState([]);
	const [draft, setDraft] = useState("");
	const [link, setLink] = useState("");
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
		setLink("");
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

	// the link is copied, the person who gets it needs no account
	const share = () =>
		request({
			method: "post",
			url: "/api/share_links/",
			data: { document: Number(id), file_version: "archive" }
		})
			.then((result) => {
				const shared = getHost() + "/share/" + result.data.slug;
				setLink(shared);
				navigator.clipboard.writeText(shared).catch(() => {
					// the link is shown anyway
				});
			})
			.catch((err) => handleError(err, "share.failed"));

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

			<div className="form-group">
				<label>{t("share.title")}</label>
				<button type="button" className="btn btn-default" onClick={share}>
					{t("share.create")}
				</button>
				{link ? <p className="selectable">{t("share.copied") + " " + link}</p> : null}
			</div>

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
		</div>
	);
};

export default DocumentDetailExtras;
