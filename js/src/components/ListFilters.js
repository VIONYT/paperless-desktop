import React, { useState } from "react";
import FieldFilter from "./FieldFilter";
import FilterChips from "./FilterChips";
import ResourceSelect from "./ResourceSelect";
import SavedViews from "./SavedViews";
import { NO_EXTRA_FILTERS, NO_FILTERS, ORDERINGS, hasExtraFilter } from "../filters.mjs";
import { serverHas } from "../api";
import { t } from "../i18n";

// what the list can be filtered by, shown with the button "Filter"
const FilterPanel = ({ filters, onChange }) => {
	const date = (name) => (
		<label className="filter-check">
			{t("documents.filter." + name)}{" "}
			<input
				type="date"
				className="form-control"
				value={filters[name] || ""}
				onChange={(e) => onChange({ [name]: e.target.value || null })}
			/>
		</label>
	);

	return (
		<div className="list-filters filter-panel">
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
		</div>
	);
};

// The bar above the list of documents: sorting, the filters that are active, the saved views and how the list
// looks. props: { filters, onChange(changes), compact, onCompact(compact) }
const ListFilters = ({ filters, onChange, compact, onCompact }) => {
	const [open, setOpen] = useState(false);
	const look = (icon, key, isCompact) => (
		<button
			type="button"
			className={"btn btn-default" + (compact === isCompact ? " active" : "")}
			title={t(key)}
			aria-label={t(key)}
			aria-pressed={compact === isCompact}
			onClick={() => onCompact(isCompact)}
		>
			<span className={"icon icon-" + icon} />
		</button>
	);

	return (
		<>
			<div className="list-filters">
				<select
					className="form-control"
					aria-label={t("documents.sort")}
					value={filters.ordering || (filters.query ? "" : "-created")}
					onChange={(e) => onChange({ ordering: e.target.value || null })}
				>
					{filters.query ? (
						<option value="">{t("documents.sort.relevance")}</option>
					) : null}
					{ORDERINGS.map((ordering) => (
						<option key={ordering} value={ordering}>
							{t("documents.sort." + ordering)}
						</option>
					))}
				</select>
				<button
					type="button"
					className={"btn btn-default" + (open ? " active" : "")}
					aria-expanded={open}
					onClick={() => setOpen(!open)}
				>
					{t("documents.filter")}
				</button>
				<FilterChips filters={filters} onChange={onChange} />
				{hasExtraFilter(filters) ? (
					<button className="btn btn-default" onClick={() => onChange(NO_EXTRA_FILTERS)}>
						{t("documents.filter.reset")}
					</button>
				) : null}
				<span className="selection-spacer" />
				<SavedViews
					filters={filters}
					onApply={(view) => onChange({ ...NO_FILTERS, ...view })}
				/>
				<span className="btn-group">
					{look("layout", "documents.pictures", false)}
					{look("list", "documents.lines", true)}
				</span>
			</div>
			{open ? <FilterPanel filters={filters} onChange={onChange} /> : null}
		</>
	);
};

export default ListFilters;
