import React from "react";
import FieldFilter from "./FieldFilter";
import ResourceSelect from "./ResourceSelect";
import { ORDERINGS, hasExtraFilter } from "../filters.mjs";
import { getHost } from "../api";
import { t } from "../i18n";

// The bar above the list of documents: sorting, document type and the period of the creation date.
// props: { filters, onChange(changes) }
const KEYS = [
	"correspondent",
	"tag",
	"documentType",
	"storagePath",
	"from",
	"to",
	"inbox",
	"customField",
	"ordering"
];

// the saved views (per server): [{ name, filters }]
const viewsKey = () => "documents.views." + getHost();

const readViews = () => {
	try {
		return JSON.parse(localStorage.getItem(viewsKey())) || [];
	} catch {
		return [];
	}
};

class SaveView extends React.Component {
	constructor(props) {
		super(props);
		this.state = { views: readViews(), naming: false, name: "" };
	}

	// a view replaces all filters, also the ones it does not have
	apply(name) {
		const view = this.state.views.find((v) => v.name === name);
		if (!view) return;

		const cleared = Object.fromEntries(KEYS.map((key) => [key, null]));
		this.props.onChange({ query: null, ...cleared, ...view.filters });
	}

	save(event) {
		event.preventDefault();
		const name = this.state.name.trim();
		if (!name) return;

		const filters = Object.fromEntries(
			KEYS.filter((k) => this.props.filters[k]).map((k) => [k, this.props.filters[k]])
		);
		const views = this.state.views.filter((v) => v.name !== name).concat({ name, filters });
		localStorage.setItem(viewsKey(), JSON.stringify(views));
		this.setState({ views, naming: false, name: "" });
	}

	remove(name) {
		const views = this.state.views.filter((v) => v.name !== name);
		localStorage.setItem(viewsKey(), JSON.stringify(views));
		this.setState({ views });
	}

	render() {
		const { views, naming, name } = this.state;

		return (
			<>
				{views.length > 0 ? (
					<select
						className="form-control"
						aria-label={t("documents.views")}
						value=""
						onChange={(e) => this.apply(e.target.value)}
					>
						<option value="">{t("documents.views")}</option>
						{views.map((view) => (
							<option key={view.name} value={view.name}>
								{view.name}
							</option>
						))}
					</select>
				) : null}
				{naming ? (
					<form onSubmit={this.save.bind(this)}>
						<input
							autoFocus
							className="form-control"
							placeholder={t("documents.viewName")}
							value={name}
							onChange={(e) => this.setState({ name: e.target.value })}
							onKeyDown={(e) =>
								e.key === "Escape" && this.setState({ naming: false })
							}
						/>
					</form>
				) : (
					<button
						className="btn btn-default"
						onClick={() => this.setState({ naming: true })}
					>
						{t("documents.saveView")}
					</button>
				)}
				{views.length > 0 && !naming ? (
					<select
						className="form-control"
						aria-label={t("documents.deleteView")}
						value=""
						onChange={(e) => e.target.value && this.remove(e.target.value)}
					>
						<option value="">{t("documents.deleteView")}</option>
						{views.map((view) => (
							<option key={view.name} value={view.name}>
								{view.name}
							</option>
						))}
					</select>
				) : null}
			</>
		);
	}
}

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
			<SaveView filters={filters} onChange={onChange} />
			{hasExtraFilter(filters) ? (
				<button
					className="btn btn-default"
					onClick={() =>
						onChange({
							documentType: null,
							storagePath: null,
							from: null,
							to: null,
							customField: null
						})
					}
				>
					{t("documents.filter.reset")}
				</button>
			) : null}
		</div>
	);
};

export default ListFilters;
