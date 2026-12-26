import React, { useEffect, useState } from "react";
import AsyncSelect from "react-select/async";
import { request } from "../api";
import { t } from "../i18n";

const toOptions = (result) =>
	result.data.results.map((doc) => ({ value: doc.id, label: doc.title }));

const find = (params) =>
	request({
		method: "get",
		url: "/api/documents/",
		params: { fields: "id,title", ...params }
	}).then(toOptions);

// The value of a custom field that links to other documents: they are searched by their title.
// props: { value: [ids], onChange([ids]), label }
const DocumentLinksInput = ({ value, onChange, label }) => {
	const [known, setKnown] = useState([]);
	const ids = value || [];
	const missing = ids.filter((id) => !known.some((option) => option.value === id)).join(",");

	useEffect(() => {
		if (!missing) return;

		find({ id__in: missing, page_size: missing.split(",").length })
			.catch(() => [])
			.then((found) =>
				setKnown((current) => [
					...current,
					// a document that can not be seen keeps its place, so it is not lost with the next change
					...missing.split(",").map(
						(id) =>
							found.find((option) => String(option.value) === id) || {
								value: Number(id),
								label: "#" + id
							}
					)
				])
			);
	}, [missing]);

	return (
		<div className="select-wrapper">
			<AsyncSelect
				unstyled
				isMulti
				className="select-container"
				classNamePrefix="select"
				aria-label={label}
				value={ids.map(
					(id) =>
						known.find((option) => option.value === id) || {
							value: id,
							label: "#" + id
						}
				)}
				loadOptions={(text) =>
					find({ title__icontains: text, page_size: 20 }).catch(() => [])
				}
				onChange={(selected) => {
					setKnown((current) => current.concat(selected));
					onChange(selected.map((option) => option.value));
				}}
				placeholder={t("fields.searchDocuments")}
				noOptionsMessage={() => t("document.noOptions")}
			/>
		</div>
	);
};

export default DocumentLinksInput;
