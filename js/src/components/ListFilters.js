import React from "react";
import FieldFilter from "./FieldFilter";
import ResourceSelect from "./ResourceSelect";
import SavedViews from "./SavedViews";
import { NO_EXTRA_FILTERS, NO_FILTERS, ORDERINGS, hasExtraFilter } from "../filters.mjs";
import { serverHas } from "../api";
import { t } from "../i18n";

// The bar above the list of documents: sorting, document type, period of the creation date, custom fields,
// duplicates and the saved views. props: { filters, onChange(changes) }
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
				value={filters.ordering || (filters.query ? "" : "-created")}
				onChange={(e) => onChange({ ordering: e.target.value || null })}
			>
				{filters.query ? <option value="">{t("documents.sort.relevance")}</option> : null}
				{ORDERINGS.map((ordering) => (
					<option key={ordering} value={ordering}>
						{t("documents.sort." + ordering)}
					</option>
				))}
			</select>
			<ResourceSelect
				url="/api/document_types/"
				className="form-control"
				value={filters.documentType}
				emptyLabel={t("documents.filter.allTypes")}
				onChange={(documentType) => onChange({ documentType })}
			/>
			<ResourceSelect
				url="/api/storage_paths/"
				className="form-control"
				value={filters.storagePath}
				emptyLabel={t("documents.filter.allPaths")}
				onChange={(storagePath) => onChange({ storagePath })}
			/>
			{date("from")}
			{date("to")}
			<FieldFilter
				value={filters.customField}
				onChange={(customField) => onChange({ customField })}
			/>
			{serverHas("3.2") ? (
				<label className="filter-check">
					<input
						type="checkbox"
						checked={!!filters.duplicates}
						onChange={(e) => onChange({ duplicates: e.target.checked || null })}
					/>{" "}
					{t("documents.filter.duplicates")}
				</label>
			) : null}
			{filters.rules ? (
				<span className="filter-check">{t("documents.filter.ofView")}</span>
			) : null}
			<SavedViews
				filters={filters}
				onApply={(view) => onChange({ ...NO_FILTERS, ...view })}
			/>
			{hasExtraFilter(filters) ? (
				<button className="btn btn-default" onClick={() => onChange(NO_EXTRA_FILTERS)}>
					{t("documents.filter.reset")}
				</button>
			) : null}
		</div>
	);
};

export default ListFilters;
