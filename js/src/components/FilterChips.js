import React from "react";
import { needsValue, selectOptions } from "../customFields.mjs";
import { formatDate } from "../dates";
import { useResource } from "../hooks";
import { t } from "../i18n";

const nameOf = (items, id) => (items.find((item) => item.id === id) || { name: "…" }).name;

const describeField = ({ field, op, value }, definitions) => {
	const definition = definitions.find(({ id }) => id === field);
	if (!definition) return "…";

	const option = selectOptions(definition).find(({ id }) => id === value);
	const shown = option ? option.label : value;
	return [definition.name, t("fields.op." + op), ...(needsValue(op) ? [shown] : [])].join(" ");
};

// The filters that are active, a click removes one. props: { filters, onChange(changes) }
const FilterChips = ({ filters, onChange }) => {
	const types = useResource("/api/document_types/");
	const paths = useResource("/api/storage_paths/");
	const definitions = useResource("/api/custom_fields/");

	const labels = {
		documentType: (id) => nameOf(types, id),
		storagePath: (id) => nameOf(paths, id),
		from: (date) => t("documents.filter.from") + " " + formatDate(date, "medium"),
		to: (date) => t("documents.filter.to") + " " + formatDate(date, "medium"),
		customField: (value) => describeField(value, definitions),
		duplicates: () => t("documents.filter.duplicates"),
		rules: () => t("documents.filter.ofView")
	};

	return Object.keys(labels)
		.filter((key) => filters[key])
		.map((key) => {
			const label = labels[key](filters[key]);

			return (
				<button
					type="button"
					key={key}
					className="btn btn-default filter-chip"
					title={t("fields.remove", { name: label })}
					onClick={() => onChange({ [key]: null })}
				>
					{label} <span className="icon icon-cancel" />
				</button>
			);
		});
};

export default FilterChips;
