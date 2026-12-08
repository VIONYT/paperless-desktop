import React from "react";
import DocumentTypeSelect from "./DocumentTypeSelect";
import { ORDERINGS, hasExtraFilter } from "../filters.mjs";
import { t } from "../i18n";

// The bar above the list of documents: sorting, document type and the period of the creation date.
// props: { filters, onChange(changes) }
const ListFilters = ({ filters, onChange }) => {
	const date = (name) => (
		<input
			type="date"
			className="form-control"
			aria-label={t("documents.filter." + name)}
			value={filters[name] || ""}
			onChange={(e) => onChange({ [name]: e.target.value || null })}
		/>
	);

	return (
		<div className="list-filters">
			<select
				className="form-control"
				aria-label={t("documents.sort")}
				value={filters.ordering}
				onChange={(e) => onChange({ ordering: e.target.value })}
			>
				{ORDERINGS.map((ordering) => (
					<option key={ordering} value={ordering}>
						{t("documents.sort." + ordering)}
					</option>
				))}
			</select>
			<DocumentTypeSelect
				className="form-control"
				value={filters.documentType}
				emptyLabel={t("documents.filter.allTypes")}
				onChange={(documentType) => onChange({ documentType })}
			/>
			{date("from")}
			{date("to")}
			{hasExtraFilter(filters) ? (
				<button
					className="btn btn-default"
					onClick={() => onChange({ documentType: null, from: null, to: null })}
				>
					{t("documents.filter.reset")}
				</button>
			) : null}
		</div>
	);
};

export default ListFilters;
