import React from "react";
import RemindersActions from "../actions/RemindersActions";
import native from "../native";
import { t } from "../i18n";
import withRouter from "../withRouter";

class RemindersAdd extends React.Component {
	// CONSTRUCTOR
	constructor(props, context) {
		super(props, context);
		this.state = { doc: props.params.doc, date: "" };
	}

	// CLOSE MODAL
	closeModal() {
		native.send("closeModal");
	}

	// SAVE REMINDER: the day has to be in the future
	saveReminder(e) {
		e.preventDefault();

		if (!(new Date(this.state.date + "T23:59:59") > new Date())) {
			native.showError(t("reminders.pastTitle"), t("reminders.pastMessage"));
		} else {
			RemindersActions.addReminder(this.state.doc, this.state.date);
		}
	}

	// HANDLE CHANGE
	handleChange(e) {
		this.setState({ [e.target.name]: e.target.value });
	}

	// RENDER
	render() {
		const change = this.handleChange.bind(this);

		return (
			<form className="form-detail-info">
				<h3>{t("reminders.add")}</h3>
				<div className="form-group">
					<label>{t("common.date")}</label>
					<input type="date" className="form-control" name="date" onChange={change} />
				</div>
				<p style={{ color: "grey" }}>{t("reminders.hint")}</p>

				<div className="btn-group">
					<button
						className="btn btn-large btn-default"
						onClick={this.closeModal.bind(this)}
					>
						{t("common.close")}
					</button>
					<button
						className="btn btn-large btn-primary"
						onClick={this.saveReminder.bind(this)}
					>
						<span className="icon icon-floppy" /> {t("common.save")}
					</button>
				</div>
			</form>
		);
	}
}

export default withRouter(RemindersAdd);
