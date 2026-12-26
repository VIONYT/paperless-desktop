import React, { useCallback, useEffect, useState } from "react";
import TagsInput from "./TagsInput";
import CorrespondentSelect from "./CorrespondentSelect";
import ResourceSelect from "./ResourceSelect";
import CustomFields from "./CustomFields";
import DocumentNeighbours from "./DocumentNeighbours";
import DocumentVersions from "./DocumentVersions";
import DocumentDetailExtras from "./DocumentDetailExtras";
import DocumentDetailReminders from "./DocumentDetailReminders";
import EmailDialog from "./EmailDialog";
import Suggested from "./Suggested";
import CorrespondentsStore from "../stores/CorrespondentsStore";
import TagsStore from "../stores/TagsStore";
import { request } from "../api";
import { handleError } from "../errors";
import { useStore } from "../hooks";
import { inboxTagIds } from "../utils";
import { formatDate, isDateOnly, toLocalInput } from "../dates";
import { t } from "../i18n";

// The value of the date input as the API expects it: a plain date for paperless-ngx 2.16+,
// otherwise an ISO date time (the input delivers local time).
const toApiDate = (value, created) =>
	isDateOnly(created) || !value ? value : new Date(value).toISOString();

const isKnown = (suggestions, doc) =>
	(suggestions.correspondents || []).every((id) => id === doc.correspondent) &&
	(suggestions.document_types || []).every((id) => id === doc.document_type) &&
	(suggestions.storage_paths || []).every((id) => id === doc.storage_path) &&
	(suggestions.tags || []).every((id) => doc.tags.includes(id)) &&
	(suggestions.dates || []).every((date) => date === doc.created);

// The form of a document.
// props: { doc, changeDoc(changes), onFile(inboxTags, andNext), onGo(id), version, onVersion(id), onNewest(), onEditPages() }
const DocumentDetailForm = ({
	doc,
	changeDoc,
	onFile,
	onGo,
	version,
	onVersion,
	onNewest,
	onEditPages
}) => {
	const { tags } = useStore(TagsStore);
	const { correspondents } = useStore(CorrespondentsStore);
	// what the server suggests: { correspondents, tags, document_types, storage_paths, dates }
	const [suggestions, setSuggestions] = useState(null);

	const [mailing, setMailing] = useState(false);

	const inboxTags = inboxTagIds(tags);
	const inInbox = doc.tags.some((id) => inboxTags.includes(id));

	const loadSuggestions = useCallback(
		() => request({ method: "get", url: "/api/documents/" + doc.id + "/suggestions/" }),
		[doc.id]
	);

	// a document in the inbox has to be filed, so the suggestions are there from the start. For the others
	// there is a button, they are some work for the server.
	useEffect(() => {
		if (!inInbox) return;

		loadSuggestions()
			.then((result) => setSuggestions(result.data))
			.catch(() => {
				// the button is still there
			});
	}, [inInbox, loadSuggestions]);

	const suggest = () =>
		loadSuggestions()
			.then((result) => setSuggestions(result.data))
			.catch((err) => handleError(err, "suggestions.failed"));

	const set = (name, value) => changeDoc({ [name]: value });
	const change = ({ target: { name, value } }) =>
		set(name, name === "created" ? toApiDate(value, doc.created) : value);

	const nextNumber = () =>
		request({ method: "get", url: "/api/documents/next_asn/" })
			.then((result) => set("archive_serial_number", result.data))
			.catch((err) => handleError(err, "document.nextAsnFailed"));

	const dateOnly = isDateOnly(doc.created);
	const suggested = suggestions || {};

	return (
		<>
			<form className="form-detail-info" onSubmit={(e) => e.preventDefault()}>
				<div className="form-group form-tools">
					{suggestions ? (
						<span>
							{t(isKnown(suggestions, doc) ? "suggestions.none" : "suggestions.hint")}
						</span>
					) : (
						<button type="button" className="btn btn-default" onClick={suggest}>
							{t("suggestions.load")}
						</button>
					)}
					<DocumentNeighbours id={doc.id} onGo={onGo} />
				</div>
				{inInbox ? (
					<div className="form-group form-actions">
						<button
							type="button"
							className="btn btn-default"
							title={t("inbox.doneHint")}
							onClick={() => onFile(inboxTags, false)}
						>
							<span className="icon icon-check" /> {t("inbox.done")}
						</button>
						<button
							type="button"
							className="btn btn-default"
							title={t("inbox.doneNextHint")}
							onClick={() => onFile(inboxTags, true)}
						>
							<span className="icon icon-right" /> {t("inbox.doneNext")}
						</button>
					</div>
				) : null}

				<div className="form-group form-actions">
					{doc.mime_type === "application/pdf" ? (
						<button type="button" className="btn btn-default" onClick={onEditPages}>
							{t("pages.edit")}
						</button>
					) : null}
					<button
						type="button"
						className="btn btn-default"
						onClick={() => setMailing(true)}
					>
						{t("email.button")}
					</button>
				</div>

				<div className="form-group">
					<label>{t("document.title")}</label>
					<input
						type="text"
						className="form-control"
						name="title"
						placeholder={t("document.title")}
						value={doc.title}
						onChange={change}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.correspondent")}</label>
					<CorrespondentSelect value={doc.correspondent} onChange={change} />
					<Suggested
						ids={suggested.correspondents}
						items={correspondents && correspondents.results}
						current={[doc.correspondent]}
						onPick={(id) => set("correspondent", id)}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.documentType")}</label>
					<ResourceSelect
						url="/api/document_types/"
						className="form-control"
						value={doc.document_type}
						suggested={suggested.document_types}
						emptyLabel={t("document.select")}
						onChange={(value) => set("document_type", value)}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.storagePath")}</label>
					<ResourceSelect
						url="/api/storage_paths/"
						className="form-control"
						value={doc.storage_path}
						suggested={suggested.storage_paths}
						emptyLabel={t("document.select")}
						onChange={(value) => set("storage_path", value)}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.tags")}</label>
					<div className="select-wrapper">
						<TagsInput tags={doc.tags} onChange={change} />
					</div>
					<Suggested
						ids={suggested.tags}
						items={tags && tags.results}
						current={doc.tags}
						onPick={(id) => set("tags", doc.tags.concat(id))}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.date")}</label>
					<input
						type={dateOnly ? "date" : "datetime-local"}
						className="form-control"
						name="created"
						placeholder={t("document.date")}
						value={dateOnly ? doc.created : toLocalInput(doc.created)}
						onChange={change}
					/>
					<Suggested
						ids={suggested.dates}
						items={(suggested.dates || []).map((date) => ({
							id: date,
							name: formatDate(date, "medium")
						}))}
						current={[doc.created]}
						onPick={(date) => set("created", toApiDate(date, doc.created))}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.asn")}</label>
					<div className="input-with-button">
						<input
							type="number"
							min="0"
							step="1"
							className="form-control"
							name="archive_serial_number"
							aria-label={t("document.asn")}
							value={doc.archive_serial_number ?? ""}
							onChange={(e) =>
								set(
									"archive_serial_number",
									e.target.value === "" ? null : Number(e.target.value)
								)
							}
						/>
						<button type="button" className="btn btn-default" onClick={nextNumber}>
							{t("document.nextAsn")}
						</button>
					</div>
				</div>

				<CustomFields
					fields={doc.custom_fields}
					changes={doc.fieldChanges}
					onChange={(changes) => set("fieldChanges", changes)}
				/>

				<div className="form-group">
					<label>{t("document.content")}</label>
					<textarea
						className="form-control"
						rows="6"
						name="content"
						placeholder={t("document.content")}
						value={doc.content || ""}
						onChange={change}
					/>
				</div>

				<div className="form-group">
					<label>{t("document.reminders")}</label>
					<DocumentDetailReminders doc={doc} />
				</div>

				<DocumentVersions
					id={doc.id}
					version={version}
					onVersion={onVersion}
					onNewest={onNewest}
				/>

				<DocumentDetailExtras id={doc.id} duplicates={doc.duplicate_documents} />
			</form>
			{mailing ? (
				<EmailDialog ids={[doc.id]} title={doc.title} onClose={() => setMailing(false)} />
			) : null}
		</>
	);
};

export default DocumentDetailForm;
