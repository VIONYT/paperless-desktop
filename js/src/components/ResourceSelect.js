import React from "react";
import Suggested from "./Suggested";
import { useResource } from "../hooks";

// A drop down with the items of a list of the server (document types, storage paths, ...).
// `emptyLabel` is the entry for "none", `suggested` are ids that are offered below it (optional).
// props: { url, value, onChange(id or null), emptyLabel, className, suggested }
const ResourceSelect = ({ url, value, onChange, emptyLabel, className, suggested }) => {
	const items = useResource(url);

	return (
		<>
			<select
				className={className}
				value={value || ""}
				onChange={(e) => onChange(e.target.value ? parseInt(e.target.value, 10) : null)}
			>
				<option value="">{emptyLabel}</option>
				{items.map((item) => (
					<option key={item.id} value={item.id}>
						{item.name}
					</option>
				))}
			</select>
			<Suggested ids={suggested} items={items} current={[value]} onPick={onChange} />
		</>
	);
};

export default ResourceSelect;
