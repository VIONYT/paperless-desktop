import React from "react";
import SidebarInbox from "./SidebarInbox";
import SidebarTags from "./SidebarTags";
import SidebarCorrespondents from "./SidebarCorrespondents";

class Sidebar extends React.Component {
	// RENDER
	render() {
		return (
			<div className="pane pane-sm sidebar">
				<SidebarInbox active={this.props.inbox} onChange={this.props.setInboxFilter} />
				<SidebarCorrespondents setCorrespondentFilter={this.props.setCorrespondentFilter} />
				<SidebarTags setTagFilter={this.props.setTagFilter} />
			</div>
		);
	}
}

export default Sidebar;
