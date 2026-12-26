import React, { useState } from "react";
import DocumentLinksInput from "./DocumentLinksInput";
import { joinMoney, selectOptions, splitMoney } from "../customFields.mjs";
import { t } from "../i18n";

const orNull = (value) => (value === "" ? null : value);

const MoneyInput = ({ definition, value, onChange }) => {
	const [money, setMoney] = useState(() => splitMoney(value, definition));
	const change = (changes) => {
		const next = { ...money, ...changes };
		setMoney(next);
		onChange(joinMoney(next.currency, next.amount));
	};

	return (
		<div className="money">
			<input
				type="text"
				className="form-control"
				maxLength="3"
				aria-label={t("fields.currency")}
				value={money.currency}
				onChange={(e) => change({ currency: e.target.value.toUpperCase() })}
			/>
			<input
				type="number"
				step="0.01"
				className="form-control"
				aria-label={definition.name}
				value={money.amount}
				onChange={(e) => change({ amount: e.target.value })}
			/>
		</div>
	);
};

// The input for the value of a custom field, depending on the type of the field.
// props: { definition, value, onChange(value) }
const CustomFieldInput = ({ definition, value, onChange }) => {
	const type = definition.data_type;
	const common = { className: "form-control", "aria-label": definition.name };
	const text = (e) => onChange(orNull(e.target.value));

	if (type === "boolean")
		return (
			<input
				type="checkbox"
				aria-label={definition.name}
				checked={!!value}
				onChange={(e) => onChange(e.target.checked)}
			/>
		);
	if (type === "monetary")
		return <MoneyInput definition={definition} value={value} onChange={onChange} />;
	if (type === "documentlink")
		return <DocumentLinksInput label={definition.name} value={value} onChange={onChange} />;
	if (type === "longtext")
		return <textarea {...common} rows="3" value={value || ""} onChange={text} />;
	if (type === "select") {
		const options = selectOptions(definition);
		return (
			<select
				{...common}
				value={value ?? ""}
				onChange={(e) => {
					const chosen = options.find(({ id }) => String(id) === e.target.value);
					onChange(chosen ? chosen.id : null);
				}}
			>
				<option value="">{t("document.select")}</option>
				{options.map(({ id, label }) => (
					<option key={id} value={id}>
						{label}
					</option>
				))}
			</select>
		);
	}
	// not controlled: "1." is no number yet, but must not be lost while typing
	if (type === "integer" || type === "float")
		return (
			<input
				{...common}
				type="number"
				step={type === "float" ? "any" : "1"}
				defaultValue={value ?? ""}
				onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
			/>
		);

	return (
		<input
			{...common}
			type={type === "date" ? "date" : "text"}
			maxLength={type === "string" ? "128" : null}
			value={value || ""}
			onChange={text}
		/>
	);
};

export default CustomFieldInput;
