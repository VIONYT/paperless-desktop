import React, { useEffect, useState } from "react";
import TagsStore from "../stores/TagsStore";
import bus from "../bus";
import { getInboxCount } from "../inbox";
import { useStore } from "../hooks";
import { inboxTagIds } from "../utils";
import { t } from "../i18n";

// The inbox at the top of the sidebar, a click filters the list, a second one removes the filter. It is
// only there if the server has an inbox tag. props: { active, onChange(active) }
const SidebarInbox = ({ active, onChange }) => {
	const [count, setCount] = useState(getInboxCount());
	const { tags } = useStore(TagsStore);

	useEffect(() => bus.on("inbox.count", setCount), []);
	if (inboxTagIds(tags).length === 0) return null;

	return (
		<nav className="nav-group">
			<span
				className={"nav-group-item sidebar-inbox" + (active ? " active" : "")}
				role="button"
				tabIndex={0}
				aria-pressed={!!active}
				onClick={() => onChange(!active)}
				onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onChange(!active)}
			>
				<span className="icon icon-inbox" />
				{t("nav.inbox")}
				{count > 0 ? <span className="sidebar-count">{count}</span> : null}
			</span>
		</nav>
	);
};

export default SidebarInbox;
