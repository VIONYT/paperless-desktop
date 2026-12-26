import React, { useCallback, useEffect, useState } from "react";
import { request, getHost, MAX_PAGE_SIZE } from "../api";
import { confirmAction, confirmDelete } from "../dialogs";
import { handleError } from "../errors";
import { filtersToView, viewToFilters } from "../savedViews.mjs";
import { t } from "../i18n";

const URL = "/api/saved_views/";

const loadViews = () =>
	request({ method: "get", url: URL, params: { page_size: MAX_PAGE_SIZE } }).then(
		(result) => result.data.results
	);

// before version 0.3 the views were only kept in the app (per server): [{ name, filters }]
const localKey = () => "documents.views." + getHost();
const readLocal = () => {
	try {
		return JSON.parse(localStorage.getItem(localKey())) || [];
	} catch {
		return [];
	}
};

// moves them to the server once; one that is not accepted stays here and is tried again at the next start
const moveLocalViews = async () => {
	const local = readLocal();
	if (local.length === 0) return;

	const names = (await loadViews()).map(({ name }) => name);
	const results = await Promise.allSettled(
		local.map(({ name, filters }) =>
			names.includes(name)
				? null
				: request({ method: "post", url: URL, data: filtersToView(name, filters) })
		)
	);
	const left = local.filter((view, index) => results[index].status === "rejected");

	if (left.length > 0) localStorage.setItem(localKey(), JSON.stringify(left));
	else localStorage.removeItem(localKey());
};
// the list can be opened again while they are moved, that must not create them twice
let moving = null;

// The saved views: they are kept on the server, so they are the same on every Mac and in the web interface.
// props: { filters, onApply(filters of the view) }
const SavedViews = ({ filters, onApply }) => {
	const [views, setViews] = useState([]);
	const [name, setName] = useState(null);

	const load = useCallback(
		() =>
			loadViews()
				.then(setViews)
				// the user may not see views: there are none
				.catch(() => setViews([])),
		[]
	);

	useEffect(() => {
		if (!moving) moving = moveLocalViews().catch(() => null);
		moving.then(load);
	}, [load]);

	const save = async (event) => {
		event.preventDefault();
		const view = filtersToView(name.trim(), filters);
		if (!view.name) return;

		const existing = views.find((v) => v.name === view.name && v.user_can_change !== false);
		if (existing && !(await confirmAction("documents.replaceView", "documents.replace")))
			return;

		request({
			method: existing ? "patch" : "post",
			url: existing ? URL + existing.id + "/" : URL,
			// only what it shows is replaced, not how the web interface displays it
			data: existing
				? {
						sort_field: view.sort_field,
						sort_reverse: view.sort_reverse,
						filter_rules: view.filter_rules
					}
				: view
		})
			.then(() => {
				setName(null);
				return load();
			})
			.catch((err) => handleError(err, "documents.viewFailed"));
	};

	const remove = async (id) => {
		if (!(await confirmDelete("documents.deleteViewConfirm"))) return;

		request({ method: "delete", url: URL + id + "/" })
			.then(load)
			.catch((err) => handleError(err, "documents.viewFailed"));
	};

	const select = (label, onChoose) => (
		<select
			className="form-control"
			aria-label={label}
			value=""
			onChange={(e) => e.target.value && onChoose(Number(e.target.value))}
		>
			<option value="">{label}</option>
			{views.map((view) => (
				<option key={view.id} value={view.id}>
					{view.name}
				</option>
			))}
		</select>
	);

	return (
		<>
			{views.length > 0
				? select(t("documents.views"), (id) =>
						onApply(viewToFilters(views.find((view) => view.id === id)))
					)
				: null}
			{name === null ? (
				<button className="btn btn-default" onClick={() => setName("")}>
					{t("documents.saveView")}
				</button>
			) : (
				<form onSubmit={save}>
					<input
						autoFocus
						className="form-control"
						placeholder={t("documents.viewName")}
						value={name}
						onChange={(e) => setName(e.target.value)}
						onKeyDown={(e) => e.key === "Escape" && setName(null)}
					/>
				</form>
			)}
			{views.length > 0 && name === null ? select(t("documents.deleteView"), remove) : null}
		</>
	);
};

export default SavedViews;
