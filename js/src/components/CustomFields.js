import React from "react";
import CustomFieldInput from "./CustomFieldInput";
import { REMINDER_FIELD, applyFieldChanges } from "../customFields.mjs";
import { useResource } from "../hooks";
import { t } from "../i18n";

// The custom fields of a document. What the user changes is collected in `changes` and sent when the
// document is saved. props: { fields, changes, onChange(changes) }
const CustomFields = ({ fields, changes = {}, onChange }) => {
	const definitions = useResource("/api/custom_fields/").filter(
		({ name }) => name !== REMINDER_FIELD
	);
	if (definitions.length === 0) return null;

	const values = applyFieldChanges(fields, changes);
	const valueOf = (id) => values.find(({ field }) => field === id);
	const set = (id, change) => onChange({ ...changes, [id]: change });
	const unused = definitions.filter(({ id }) => !valueOf(id));

	return (
		<div className="form-group custom-fields">
			<label>{t("fields.title")}</label>
			{definitions
				.filter(({ id }) => valueOf(id))
				.map((definition) => (
					<div className="custom-field" key={definition.id}>
						<span>{definition.name}</span>
						<button
							type="button"
							className="btn btn-mini btn-default"
							title={t("fields.remove", { name: definition.name })}
							aria-label={t("fields.remove", { name: definition.name })}
							onClick={() => set(definition.id, null)}
						>
							<span className="icon icon-cancel" />
						</button>
						<CustomFieldInput
							definition={definition}
							value={valueOf(definition.id).value}
							onChange={(value) => set(definition.id, { value })}
						/>
					</div>
				))}
			{unused.length > 0 ? (
				<select
					className="form-control"
					aria-label={t("fields.add")}
					value=""
					onChange={(e) => {
						const { id, data_type: type } = unused.find(
							(field) => String(field.id) === e.target.value
						);
						set(id, { value: type === "boolean" ? false : null });
					}}
				>
					<option value="">{t("fields.add")}</option>
					{unused.map(({ id, name }) => (
						<option key={id} value={id}>
							{name}
						</option>
					))}
				</select>
			) : null}
		</div>
	);
};

export default CustomFields;
