import React from "react";
import native from "../native";
import bus from "../bus";
import { switchAccount } from "../auth";
import { t } from "../i18n";

// The servers that are saved (with the token in the keychain). A click switches to one of them.
// props: { removable }: with a button to forget the server
class SavedServers extends React.Component {
	constructor(props) {
		super(props);
		this.state = { active: null, hosts: [] };
	}

	componentDidMount() {
		this.refresh();
	}

	refresh() {
		native.accounts().then((accounts) => this.setState(accounts));
	}

	forget(host) {
		native.send("forgetAccount", host);
		// what was kept for the server (the list of the last time) goes with it
		localStorage.removeItem("cache.documents." + host);

		// the server the app is signed in at: back to the login
		if (host === this.state.active) bus.trigger("goBackToLogin");
		window.setTimeout(() => this.refresh(), 100);
	}

	render() {
		const { active, hosts } = this.state;
		if (hosts.length === 0) return null;

		return (
			<div className="btn-group saved-servers">
				{hosts.map((host) => (
					<span key={host}>
						<button
							className={"btn btn-default" + (host === active ? " active" : "")}
							onClick={() => host !== active && switchAccount(host)}
						>
							{host}
						</button>
						{this.props.removable ? (
							<button
								className="btn btn-default"
								title={t("settings.serverForget")}
								aria-label={t("settings.serverForget")}
								onClick={() => this.forget(host)}
							>
								<span className="icon icon-trash" />
							</button>
						) : null}
					</span>
				))}
			</div>
		);
	}
}

export default SavedServers;
