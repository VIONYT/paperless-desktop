import React from "react";
import SavedServers from "../components/SavedServers";
import SignInForm from "../components/SignInForm";
import native from "../native";
import { signIn, signInWithSso } from "../auth";
import { t } from "../i18n";
import withRouter from "../withRouter";

class Login extends React.Component {
	// CONSTRUCTOR
	constructor(props) {
		super(props);
		this.state = { host: "", username: "", password: "" };
	}

	// COMPONENT DID MOUNT: the number at the dock icon belongs to the server that was left
	componentDidMount() {
		native.send("setBadge", 0);
	}

	// HANDLE CHANGE
	handleChange(event) {
		this.setState({ [event.target.name]: event.target.value });
	}

	// HANDLE LOGIN
	handleLogin(event) {
		event.preventDefault();
		const { host, username, password } = this.state;
		if (!host || !username || !password) return;

		signIn(host, username, password)
			.then((signedInHost) => signedInHost && this.goHome())
			.catch(() => native.showError(t("login.failedTitle"), t("login.failedMessage")));
	}

	// HANDLE SSO
	handleSso() {
		if (!this.state.host) return;

		signInWithSso(this.state.host)
			.then((signedInHost) => signedInHost && this.goHome())
			.catch(() => native.showError(t("login.failedTitle"), t("login.ssoFailedMessage")));
	}

	// GO HOME
	goHome() {
		native.send("setSize", { width: 1200, height: 750 });
		this.props.router.push("/documents");
	}

	// RENDER
	render() {
		return (
			<div className="center-form">
				<div className="login-drag" />
				<center>
					<img src="icon.png" width="180" />
				</center>
				<SignInForm
					className="login-form"
					values={this.state}
					onChange={this.handleChange.bind(this)}
					onSubmit={this.handleLogin.bind(this)}
					submitLabel={t("login.submit")}
					buttonClass="btn btn-form btn-primary"
				/>
				<button
					type="button"
					className="btn btn-form btn-default"
					onClick={this.handleSso.bind(this)}
				>
					{t("login.sso")}
				</button>
			</div>
		);
	}
}

export default withRouter(Login);
