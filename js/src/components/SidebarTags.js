import React from "react";
import TagsActions from "../actions/TagsActions";
import TagsStore from "../stores/TagsStore";
import SidebarTagItem from "./SidebarTagItem";
import { tagTree } from "../tagTree.mjs";
import { onRetry } from "../errors";
import { t } from "../i18n";

class SidebarTags extends React.Component {
	// CONSTRUCTOR
	constructor(props) {
		super(props);
		this.state = TagsStore.getState();
		this.onChange = this.onChange.bind(this);
	}

	// COMPONENT DID MOUNT
	componentDidMount() {
		TagsStore.listen(this.onChange);
		TagsActions.getTags();
		this.unsubscribeRetry = onRetry(() => TagsActions.getTags());
	}

	// COMPONENT WILL UNMOUNT
	componentWillUnmount() {
		TagsStore.unlisten(this.onChange);
		this.unsubscribeRetry();
	}

	// ON CHANGE
	onChange(state) {
		this.setState(state);
	}

	// RENDER
	render() {
		if (!this.state.tags || !("results" in this.state.tags)) return null;

		return (
			<nav className="nav-group">
				<h5 className="nav-group-title">{t("nav.tags")}</h5>
				{tagTree(this.state.tags.results).map(({ tag, depth }) => {
					return (
						<SidebarTagItem
							tag={tag}
							depth={depth}
							key={"sidebar_tags_" + tag.id}
							setTagFilter={this.props.setTagFilter}
						/>
					);
				})}
			</nav>
		);
	}
}

export default SidebarTags;
