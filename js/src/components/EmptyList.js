import React from "react";
import { NO_FILTERS, isFiltered } from "../filters.mjs";
import { t } from "../i18n";

// Tells why there are no documents. props: { filters, onChange(changes of the filters) }
const EmptyList = ({ filters, onChange }) => (
	<div className="empty-list">
		<span className="icon icon-docs" />
		{isFiltered(filters) ? (
			<>
				<p>{t("documents.noMatches")}</p>
				<button
					type="button"
					className="btn btn-default"
					onClick={() => onChange({ ...NO_FILTERS, ordering: filters.ordering })}
				>
					{t("documents.showAll")}
				</button>
			</>
		) : (
			<p>{t("documents.empty")}</p>
		)}
	</div>
);

export default EmptyList;
