import React from "react";
import DocumentActions from "../actions/DocumentActions";
import DocumentsActions from "../actions/DocumentsActions";
import DocumentStore from "../stores/DocumentStore";
import ToolbarActions from "../actions/ToolbarActions";
import DocumentDetailForm from "../components/DocumentDetailForm";
import DocumentRender from "../components/DocumentRender";
import PdfEditor from "../components/PdfEditor";
import bus from "../bus";
import { setContext } from "../context";
import native from "../native";
import { downloadUrl } from "../api";
import { confirmDelete } from "../dialogs";
import { onRetry } from "../errors";
import { notify } from "../utils";
import { t } from "../i18n";
import withRouter from "../withRouter";

class DocumentDetail extends React.Component {
	// CONSTRUCTOR
	constructor(props) {
		super(props);
		// `renders` counts how often the pages were shown again, because the server made a new version
		this.state = { version: null, editing: false, renders: 0 };
		this.onNewest = () => this.setState((state) => ({ renders: state.renders + 1 }));
		this.onChange = this.onChange.bind(this);
		this.unsubscribe = [];
	}

	// COMPONENT DID MOUNT
	componentDidMount() {
		bus.trigger("header.activeItem", { item: "documents" });
		setContext({ document: true });

		DocumentStore.listen(this.onChange);
		DocumentActions.getDocument(this.props.params.id);
		this.addToolbarItems();
		this.subscribeToMenu();
	}

	// COMPONENT WILL UNMOUNT
	componentWillUnmount() {
		setContext({ document: false });
		this.unsubscribe.forEach((unsubscribe) => unsubscribe());
		ToolbarActions.clearItems();
		DocumentStore.unlisten(this.onChange);
	}

	// COMPONENT DID UPDATE: another document was opened in this view
	componentDidUpdate(prevProps) {
		if (prevProps.params.id !== this.props.params.id) {
			this.setState({ doc: null, version: null, editing: false });
			DocumentActions.getDocument(this.props.params.id);
		}
	}

	// SAVE
	save(doc = this.state.doc) {
		DocumentActions.updateDocument(doc);
	}

	// DOWNLOAD
	download() {
		native.send("download", downloadUrl(this.props.params.id, false, this.state.version));
	}

	// ADD REMINDER
	addReminder() {
		native.send("modal", {
			route: "/modal/reminders/add/" + this.props.params.id,
			width: 450,
			height: 350
		});
	}

	// DELETE DOCUMENT: after the confirmation the tab is closed, the list removes the document
	deleteDocument() {
		confirmDelete("document.deleteConfirmTitle").then((confirmed) => {
			if (!confirmed) return;

			DocumentsActions.deleteDocuments([this.props.params.id]);
			bus.trigger("tabs.closeCurrent");
		});
	}

	// SUBSCRIBE TO MENU: the commands of the page are in the toolbar and in the menu bar
	subscribeToMenu() {
		this.unsubscribe = [
			bus.on("command:save", () => this.save()),
			bus.on("command:download", () => this.download()),
			bus.on("command:addReminder", () => this.addReminder()),
			bus.on("command:deleteDocument", () => this.deleteDocument()),
			onRetry(() => DocumentActions.getDocument(this.props.params.id))
		];
	}

	// ADD TOOLBAR ITEMS: shown in the toolbar of the window, the main action last
	addToolbarItems() {
		ToolbarActions.clearItems();
		ToolbarActions.addItem(
			"add-reminder",
			"bell",
			t("document.addReminder"),
			"default",
			"right",
			() => this.addReminder()
		);
		if (native.platform === "darwin")
			ToolbarActions.addItem(
				"share-file",
				"export",
				t("document.share"),
				"default",
				"right",
				() => native.documentFile(this.props.params.id, "share")
			);
		ToolbarActions.addItem(
			"open-file",
			"print",
			t("document.openPrint"),
			"default",
			"right",
			() => native.documentFile(this.props.params.id, "open")
		);
		ToolbarActions.addItem(
			"download-file",
			"download",
			t("document.download"),
			"default",
			"right",
			() => this.download()
		);
		ToolbarActions.addItem(
			"delete-document",
			"trash",
			t("document.delete"),
			"default",
			"right",
			() => this.deleteDocument()
		);
		ToolbarActions.addItem(
			"save-detail",
			"floppy",
			t("common.save"),
			"primary",
			"right",
			(e) => {
				e.preventDefault();
				this.save();
			}
		);
	}

	// ON CHANGE: the document was loaded, it gets its own tab
	onChange(state) {
		if (!state.doc) return;

		bus.trigger("tabs.push", {
			title: state.doc.title,
			route: "/document/" + this.props.params.id
		});
		this.setState(state);
	}

	// CHANGE DOC: the form changed some values of the document
	changeDoc(changes) {
		this.setState((state) => ({ doc: { ...state.doc, ...changes } }));
	}

	// PAGES SAVED: the server still has to work on it (text recognition), so it shows up a moment later
	onPagesSaved({ version, removed }) {
		this.setState({ editing: false });
		if (version) bus.trigger("versions.added");
		if (removed) bus.trigger("tabs.closeCurrent");
		notify(t("pages.saved"), t(version ? "pages.savedVersion" : "pages.savedDocuments"));
	}

	// RENDER
	render() {
		if (!this.state.doc) return null;

		return (
			<div className="pane-group">
				<div className="pane-two-third">
					{this.state.editing ? (
						<PdfEditor
							doc={this.state.doc}
							onClose={() => this.setState({ editing: false })}
							onSaved={this.onPagesSaved.bind(this)}
						/>
					) : (
						<DocumentRender
							key={this.state.version || "latest" + this.state.renders}
							doc={this.state.doc}
							version={this.state.version}
						/>
					)}
				</div>
				<div className="pane pane-one-third">
					<DocumentDetailForm
						doc={this.state.doc}
						changeDoc={this.changeDoc.bind(this)}
						saveDoc={this.save.bind(this)}
						version={this.state.version}
						onVersion={(version) => this.setState({ version })}
						onNewest={this.onNewest}
						onEditPages={() => this.setState({ editing: true })}
					/>
				</div>
			</div>
		);
	}
}

export default withRouter(DocumentDetail);
