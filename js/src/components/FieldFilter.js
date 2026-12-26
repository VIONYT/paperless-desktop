import React, { useEffect, useRef, useState } from "react";
import { REMINDER_FIELD, needsValue, operatorsOf, selectOptions } from "../customFields.mjs";
import { useResource } from "../hooks";
import { t } from "../i18n";

const INPUT_TYPES = { date: "date", integer: "number", float: "number", monetary: "number" };

const isComplete = ({ op, value }) => !needsValue(op) || (value !== "" && (value ?? null) !== null);

// Filters the list by a custom field: the field, how to compare and the value.
// props: { value: { field, op, value } or null, onChange(value or null) }
const FieldFilter = ({ value, onChange }) => {
	const definitions = useResource("/api/custom_fields/").filter(
		({ name }) => name !== REMINDER_FIELD
	);
	// what is chosen but not complete yet
	const [draft, setDraft] = useState(value);
	const key = JSON.stringify(value || null);
	// the last value from or to the outside: only a change from outside (a saved view, "Reset") replaces the
	// draft, not the answer to an own change
	const last = useRef(key);
	useEffect(() => {
		if (last.current === key) return;

		last.current = key;
		setDraft(JSON.parse(key));
	}, [key]);
	const send = (next) => {
		last.current = JSON.stringify(next);
		onChange(next);
	};

	const definition = draft && definitions.find(({ id }) => id === draft.field);
	if (definitions.length === 0) return null;

	const change = (next) => {
		setDraft(next);
		if (isComplete(next)) send(next);
		// an active filter does not fit anymore
		else if (value) send(null);
	};
	// text is applied with Enter or when the field is left, not with every letter
	const apply = () => {
		if (JSON.stringify(draft) === key) return;
		if (isComplete(draft)) send(draft);
		else if (value) send(null);
	};

	const chooseField = (id) => {
		const chosen = definitions.find((field) => String(field.id) === id);
		if (chosen) change({ field: chosen.id, op: operatorsOf(chosen)[0], value: null });
		else {
			setDraft(null);
			if (value) send(null);
		}
	};

	return (
		<>
			<select
				className="form-control"
				aria-label={t("fields.filter")}
				value={definition ? definition.id : ""}
				onChange={(e) => chooseField(e.target.value)}
			>
				<option value="">{t("fields.filter")}</option>
				{definitions.map(({ id, name }) => (
					<option key={id} value={id}>
						{name}
					</option>
				))}
			</select>
			{definition ? (
				<select
					className="form-control"
					aria-label={t("fields.compare")}
					value={draft.op}
					onChange={(e) => change({ ...draft, op: e.target.value })}
				>
					{Array.from(new Set([...operatorsOf(definition), draft.op]), (op) => (
						<option key={op} value={op}>
							{t("fields.op." + op)}
						</option>
					))}
				</select>
			) : null}
			{definition && needsValue(draft.op) && definition.data_type === "select" ? (
				<select
					className="form-control"
					aria-label={definition.name}
					value={draft.value ?? ""}
					onChange={(e) => {
						const option = selectOptions(definition).find(
							({ id }) => String(id) === e.target.value
						);
						change({ ...draft, value: option ? option.id : null });
					}}
				>
					<option value="">{t("document.select")}</option>
					{selectOptions(definition).map(({ id, label }) => (
						<option key={id} value={id}>
							{label}
						</option>
					))}
				</select>
			) : null}
			{definition && needsValue(draft.op) && definition.data_type !== "select" ? (
				<input
					type={INPUT_TYPES[definition.data_type] || "text"}
					step="any"
					className="form-control"
					aria-label={definition.name}
					value={draft.value ?? ""}
					onChange={(e) => setDraft({ ...draft, value: e.target.value })}
					onBlur={apply}
					onKeyDown={(e) => e.key === "Enter" && apply()}
				/>
			) : null}
		</>
	);
};

export default FieldFilter;
