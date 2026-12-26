import React from "react";
import { t } from "../i18n";

// Buttons with what the server suggests for a field of a document, a click takes it over.
// props: { ids, items: [{ id, name }], current: the ids that are chosen already, onPick(id) }
const Suggested = ({ ids, items, current, onPick }) => {
	const offered = (items || []).filter(
		({ id }) => (ids || []).includes(id) && !current.includes(id)
	);
	if (offered.length === 0) return null;

	return (
		<div className="suggested">
			{offered.map(({ id, name }) => (
				<button
					type="button"
					key={id}
					className="btn btn-mini btn-default"
					title={t("suggestions.take", { name })}
					onClick={() => onPick(id)}
				>
					<span className="icon icon-plus" /> {name}
				</button>
			))}
		</div>
	);
};

export default Suggested;
