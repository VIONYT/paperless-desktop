import React from "react";
import InlineText from "../components/InlineText";
import InlineSelect from "../components/InlineSelect";
import { matchingAlgorithms } from "../components/matching";
import bus from "../bus";
import { request, MAX_PAGE_SIZE } from "../api";
import { confirmDelete } from "../dialogs";
import { handleError, handleLoadError, onRetry } from "../errors";
import { formatDate } from "../dates";
import { t } from "../i18n";

// What can be managed: the endpoint, the columns of the table and the fields of the form that adds
// an item. A column is { key, type } with type "text" (edit in place), "algorithm", "bool" or
// "readonly"; a field is { key, type, options } with type "text", "password" or "select".
const MATCHING = [
	{ key: "match", type: "text" },
	{ key: "matching_algorithm", type: "algorithm" }
];
const DATA_TYPES = [
	"string",
	"url",
	"date",
	"boolean",
	"integer",
	"float",
	"monetary",
	"documentlink"
];

const KINDS = {
	types: {
		url: "/api/document_types/",
		columns: [{ key: "name", type: "text" }, ...MATCHING],
		fields: [{ key: "name", type: "text" }]
	},
	paths: {
		url: "/api/storage_paths/",
		columns: [{ key: "name", type: "text" }, { key: "path", type: "text" }, ...MATCHING],
		fields: [
			{ key: "name", type: "text" },
			{ key: "path", type: "text" }
		]
	},
	fields: {
		url: "/api/custom_fields/",
		columns: [
			{ key: "name", type: "text" },
			{ key: "data_type", type: "readonly" }
		],
		fields: [
			{ key: "name", type: "text" },
			{ key: "data_type", type: "select", options: DATA_TYPES }
		]
	},
	users: {
		url: "/api/users/",
		columns: [
			{ key: "username", type: "readonly" },
			{ key: "email", type: "text" },
			{ key: "is_active", type: "bool" },
			{ key: "is_superuser", type: "bool" }
		],
		fields: [
			{ key: "username", type: "text" },
			{ key: "password", type: "password" },
			{ key: "email", type: "text" }
		]
	},
	groups: {
		url: "/api/groups/",
		columns: [{ key: "name", type: "text" }],
		fields: [{ key: "name", type: "text" }]
	},
	// the tasks of paperless-ngx (consuming documents, ...): nothing to edit
	tasks: {
		url: "/api/tasks/",
		columns: [
			{ key: "task_file_name", type: "readonly" },
			{ key: "status", type: "readonly" },
			{ key: "date_created", type: "date" },
			{ key: "result", type: "readonly" }
		],
		fields: null
	}
};

// the items of the answer: a list, or a page with results
const itemsOf = (data) => (Array.isArray(data) ? data : data.results || []);

// 403: the user has no right to do this (the server does not end the sign in then)
const isForbidden = (err) => !!(err && err.response && err.response.status === 403);

class Manage extends React.Component {
	constructor(props) {
		super(props);
		this.state = { kind: "types", items: null, form: {} };
	}

	componentDidMount() {
		bus.trigger("tabs.replace", { idx: 0, tab: { title: t("nav.manage"), route: "/manage" } });
		bus.trigger("header.activeItem", { item: "manage" });

		this.load();
		this.unsubscribeRetry = onRetry(() => this.load());
	}

	componentWillUnmount() {
		this.unsubscribeRetry();
	}

	// the server refuses what the user may not do, then the user is told instead of signed out
	fail(err, titleKey, load) {
		if (!isForbidden(err))
			return load ? handleLoadError(err, titleKey) : handleError(err, titleKey);

		return load
			? bus.trigger("banner", { message: t("manage.forbidden") })
			: handleError({}, titleKey, "manage.forbidden");
	}

	load(kind = this.state.kind) {
		const params = kind === "tasks" ? {} : { page_size: MAX_PAGE_SIZE };

		request({ method: "get", url: KINDS[kind].url, params })
			.then((result) => this.setState({ items: itemsOf(result.data), kind }))
			.catch((err) => this.fail(err, "manage.loadFailed", true));
	}

	chooseKind(kind) {
		this.setState({ items: null, form: {}, kind });
		this.load(kind);
	}

	// SAVE: changes one property of an item
	patch(item, changes) {
		request({ method: "patch", url: KINDS[this.state.kind].url + item.id + "/", data: changes })
			.then(() => this.load())
			.catch((err) => this.fail(err, "manage.saveFailed"));
	}

	remove(item) {
		confirmDelete("manage.deleteConfirm").then((confirmed) => {
			if (!confirmed) return;

			request({ method: "delete", url: KINDS[this.state.kind].url + item.id + "/" })
				.then(() => this.load())
				.catch((err) => this.fail(err, "manage.deleteFailed"));
		});
	}

	add(event) {
		event.preventDefault();
		const { url, columns } = KINDS[this.state.kind];
		// 6 = automatic matching
		const defaults = columns.some((c) => c.key === "matching_algorithm")
			? { matching_algorithm: 6 }
			: {};
		const data = { ...defaults, ...this.state.form };

		request({ method: "post", url, data })
			.then(() => {
				this.setState({ form: {} });
				this.load();
			})
			.catch((err) => this.fail(err, "manage.addFailed"));
	}

	renderCell(item, column) {
		const { key, type } = column;

		if (type === "text")
			return (
				<InlineText
					value={item[key]}
					onSave={(value) => this.patch(item, { [key]: value })}
				/>
			);
		if (type === "bool")
			return (
				<input
					type="checkbox"
					checked={!!item[key]}
					onChange={(e) => this.patch(item, { [key]: e.target.checked })}
				/>
			);
		if (type === "algorithm") {
			const algorithms = matchingAlgorithms();
			return (
				<InlineSelect
					value={algorithms.find((a) => parseInt(a.id, 10) === item[key])}
					options={algorithms}
					onSave={(option) => this.patch(item, { [key]: parseInt(option.id, 10) })}
				/>
			);
		}
		if (type === "date") return formatDate(item[key], "medium");

		return String(item[key] ?? "");
	}

	renderForm(fields) {
		const change = (key) => (e) =>
			this.setState({ form: { ...this.state.form, [key]: e.target.value } });

		return (
			<form className="list-filters" onSubmit={this.add.bind(this)}>
				{fields.map(({ key, type, options }) =>
					type === "select" ? (
						<select
							key={key}
							className="form-control"
							onChange={change(key)}
							value={this.state.form[key] || ""}
						>
							<option value="">{t("manage.col." + key)}</option>
							{options.map((option) => (
								<option key={option} value={option}>
									{t("manage.type." + option)}
								</option>
							))}
						</select>
					) : (
						<input
							key={key}
							type={type}
							className="form-control"
							placeholder={t("manage.col." + key)}
							value={this.state.form[key] || ""}
							onChange={change(key)}
						/>
					)
				)}
				<button type="submit" className="btn btn-primary">
					{t("common.add")}
				</button>
			</form>
		);
	}

	render() {
		const { kind, items } = this.state;
		const { columns, fields } = KINDS[kind];

		return (
			<div className="pane">
				<div className="list-filters">
					{Object.keys(KINDS).map((key) => (
						<button
							key={key}
							className={"btn btn-default" + (key === kind ? " active" : "")}
							onClick={() => this.chooseKind(key)}
						>
							{t("manage.kind." + key)}
						</button>
					))}
					{fields ? null : (
						<button className="btn btn-default" onClick={() => this.load()}>
							{t("manage.refresh")}
						</button>
					)}
				</div>
				{fields ? this.renderForm(fields) : null}
				{items ? (
					<table className="table-striped">
						<thead>
							<tr>
								{columns.map(({ key }) => (
									<th key={key}>{t("manage.col." + key)}</th>
								))}
								{fields ? <th /> : null}
							</tr>
						</thead>
						<tbody>
							{items.slice(0, 200).map((item) => (
								<tr key={item.id || item.task_id}>
									{columns.map((column) => (
										<td key={column.key}>{this.renderCell(item, column)}</td>
									))}
									{fields ? (
										<td>
											<button
												className="btn btn-mini btn-default"
												title={t("common.delete")}
												onClick={() => this.remove(item)}
											>
												<span className="icon icon-trash" />
											</button>
										</td>
									) : null}
								</tr>
							))}
						</tbody>
					</table>
				) : null}
			</div>
		);
	}
}

export default Manage;
