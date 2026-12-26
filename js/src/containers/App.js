import React from "react";
import DropOverlay from "../components/DropOverlay";
import Header from "../components/Header";
import Tabs from "../components/Tabs";
import RemindersNotification from "../components/RemindersNotification";
import { Outlet } from "react-router";
import UploadWidget from "../components/UploadWidget";
import Banner from "../components/Banner";
import Toast from "../components/Toast";
import Tour from "../components/Tour";
import native from "../native";
import bus from "../bus";
import { refreshInbox } from "../inbox";
import { applyTheme } from "../theme";
import { isSignedIn } from "../auth";
import { uploadFile } from "../uploads";
import { runDocumentCommand } from "../documentCommands";
import { notify } from "../utils";
import { t } from "../i18n";
import withRouter from "../withRouter";

// the file types paperless-ngx can consume
const UPLOAD_TYPES =
	".pdf,.png,.jpg,.jpeg,.gif,.tif,.tiff,.webp,.txt,.csv,.doc,.docx,.odt,.xls,.xlsx,.ods,.ppt,.pptx,.odp";

// the number of documents in the inbox is loaded again every minute, and after changes in the app
const INBOX_INTERVAL = 60 * 1000;

// UPLOAD FILE: errors are shown to the user, also the ones of the processing on the server
const uploadOne = (file) => {
	const name = file.name;

	return uploadFile(file, (task) => {
		if (task.status === "FAILURE" || task.status === "REVOKED") {
			native.showError(
				t("documents.processingFailed", { name: name }),
				task.result || t("common.tryAgain")
			);
		}
	})
		.then(() => true)
		.catch(() => {
			native.showError(
				t("documents.uploadFailed", { name: name }),
				t("documents.uploadFailedMessage")
			);
			return false;
		});
};

// a file of the watched folder: the main process moves it away once it is uploaded
const uploadWatched = ({ name, path, data }) =>
	uploadOne(new File([data], name)).then((ok) => native.send("watchedResult", { path, ok }));

// UPLOAD FILES: sends the files (a list of files or a FileList) to paperless
const uploadFiles = (files) => {
	const list = Array.from(files);
	if (list.length === 0) return;

	list.forEach(uploadOne);
	notify(t("documents.uploading"), t("documents.uploadingBody"));
};

class App extends React.Component {
	// COMPONENT DID MOUNT
	componentDidMount() {
		refreshInbox();
		this.inboxInterval = window.setInterval(refreshInbox, INBOX_INTERVAL);
		this.unsubscribe = [
			bus.on("inbox.refresh", refreshInbox),
			native.on("openDocument", (id) => this.props.router.push("/document/" + id)),
			// the menu bar, only when signed in
			native.on("navigate", (route) => isSignedIn() && this.props.router.push(route)),
			// the commands of the menu bar: the app handles some, the open page the others
			native.on("command", (name) => this.runCommand(name)),
			// the context menu of a document in the list
			// the files of the watched folder (see the settings)
			native.on("watchedFile", uploadWatched),
			native.on("contextCommand", (command) => runDocumentCommand(command, this.props.router))
		];
	}

	// COMPONENT WILL UNMOUNT
	componentWillUnmount() {
		window.clearInterval(this.inboxInterval);
		this.unsubscribe.forEach((unsubscribe) => unsubscribe());
	}

	// RUN COMMAND
	runCommand(name) {
		if (name === "upload") this.fileInput.click();
		else if (name.startsWith("theme:")) this.setTheme(name.slice("theme:".length));
		else bus.trigger("command:" + name);
	}

	// SET THEME
	setTheme(theme) {
		localStorage.setItem("settings.theme", theme);
		applyTheme(theme);
	}

	// HANDLE FILES SELECTED
	handleFilesSelected(event) {
		const input = event.target;
		uploadFiles(input.files);

		// allows to select the same file again
		input.value = "";
	}

	// RENDER UPLOAD BUTTON: the button of the document list opens the file dialog
	renderUploadButton() {
		return (
			<button
				type="button"
				className="upload-button"
				title={t("documents.upload")}
				aria-label={t("documents.upload")}
				onClick={() => this.fileInput.click()}
			>
				<span className="icon icon-plus" />
			</button>
		);
	}

	// RENDER
	render() {
		const onDocuments = this.props.location && this.props.location.pathname === "/documents";

		return (
			<div className="window">
				<RemindersNotification />
				<Header />
				<Tabs />
				<Banner />
				<div className="window-content">
					<Outlet />
					<DropOverlay onDrop={uploadFiles} />
				</div>
				<UploadWidget />
				<Toast />
				<Tour visible={onDocuments} />
				<input
					type="file"
					multiple
					accept={UPLOAD_TYPES}
					style={{ display: "none" }}
					ref={(el) => {
						this.fileInput = el;
					}}
					onChange={this.handleFilesSelected.bind(this)}
				/>
				{onDocuments ? this.renderUploadButton() : null}
			</div>
		);
	}
}

export default withRouter(App);
