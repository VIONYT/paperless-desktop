import React, { useCallback, useEffect, useRef, useState } from "react";
import InlineText from "./InlineText";
import bus from "../bus";
import { request } from "../api";
import { confirmDelete } from "../dialogs";
import { handleError } from "../errors";
import { formatDate } from "../dates";
import { t } from "../i18n";

// The versions of the file of a document (paperless-ngx 2.20 and newer; the answer of the server
// has a list "versions", newest first). A click shows a version, a new one can be uploaded.
// props: { id, version (the shown one, null = the latest), onVersion(id or null), onNewest() }
const DocumentVersions = ({ id, version, onVersion, onNewest }) => {
	const [versions, setVersions] = useState(null);
	const fileInput = useRef(null);
	const newest = useRef(null);
	const url = "/api/documents/" + id + "/";

	const load = useCallback(
		() =>
			request({ method: "get", url })
				.then((result) => {
					const list = result.data.versions || null;
					const first = list && list.length > 0 ? list[0].id : null;
					// the server finished a new version: the pages are shown again
					if (newest.current !== null && first !== newest.current) onNewest();

					newest.current = first;
					setVersions(list);
				})
				.catch(() => setVersions(null)),
		[url, onNewest]
	);

	useEffect(() => {
		load();
	}, [load]);

	// a new version is consumed by the server like an upload, so it shows up a moment later
	const loadLater = useCallback(
		() => [3000, 10000, 30000, 60000].forEach((delay) => window.setTimeout(load, delay)),
		[load]
	);
	useEffect(() => bus.on("versions.added", loadLater), [loadLater]);

	const upload = (event) => {
		const [file] = event.target.files;
		if (!file) return;

		const data = new FormData();
		data.append("document", file);
		request({
			method: "post",
			url: url + "update_version/",
			data,
			headers: { "Content-Type": "multipart/form-data" }
		})
			.then(loadLater)
			.catch((err) => handleError(err, "versions.uploadFailed"));
		event.target.value = "";
	};

	const saveLabel = (versionId, label) =>
		request({
			method: "patch",
			url: url + "versions/" + versionId + "/",
			data: { version_label: label }
		})
			.then(load)
			.catch((err) => handleError(err, "versions.saveFailed"));

	const remove = (versionId) =>
		confirmDelete("versions.deleteConfirm").then((confirmed) => {
			if (!confirmed) return null;

			if (version === versionId) onVersion(null);

			return request({ method: "delete", url: url + "versions/" + versionId + "/" })
				.then(load)
				.catch((err) => handleError(err, "versions.deleteFailed"));
		});

	// old servers do not know versions
	if (!versions) return null;

	return (
		<div className="form-group">
			<label>{t("versions.title")}</label>
			{versions.map((item, index) => {
				const shown = version === item.id || (version === null && index === 0);

				return (
					<p key={item.id}>
						<button
							type="button"
							className={"btn btn-mini btn-default" + (shown ? " active" : "")}
							onClick={() => onVersion(index === 0 ? null : item.id)}
						>
							{index === 0 ? t("versions.latest") : t("versions.show")}
						</button>{" "}
						{formatDate(item.added, "medium")}{" "}
						<InlineText
							value={item.version_label || t("versions.noLabel")}
							onSave={(label) => saveLabel(item.id, label)}
						/>{" "}
						{item.is_root ? null : (
							<button
								type="button"
								className="btn btn-mini btn-default"
								title={t("common.delete")}
								aria-label={t("common.delete")}
								onClick={() => remove(item.id)}
							>
								<span className="icon icon-trash" />
							</button>
						)}
					</p>
				);
			})}
			<input type="file" hidden ref={fileInput} onChange={upload} />
			<button
				type="button"
				className="btn btn-default"
				onClick={() => fileInput.current.click()}
			>
				{t("versions.upload")}
			</button>
		</div>
	);
};

export default DocumentVersions;
