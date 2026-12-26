import React from "react";
import LoadMore from "../components/LoadMore";
import DocumentsActions from "../actions/DocumentsActions";
import DocumentsStore from "../stores/DocumentsStore";
import TagsStore from "../stores/TagsStore";
import CorrespondentsStore from "../stores/CorrespondentsStore";
import ToolbarActions from "../actions/ToolbarActions";
import Sidebar from "../components/Sidebar";
import DocumentList from "../components/DocumentList";
import EmptyList from "../components/EmptyList";
import bus from "../bus";
import native from "../native";
import DocumentSelection from "../components/DocumentSelection";
import { setContext } from "../context";
import { nextSelection, commonCorrespondent, commonTags } from "../selection.mjs";
import ListFilters from "../components/ListFilters";
import { request, isAuthError } from "../api";
import { filterParams } from "../filters.mjs";
import { tagsById } from "../utils";
import { onRetry } from "../errors";
import { t } from "../i18n";
import withRouter from "../withRouter";

// the documents without duplicates (a document can be in the list twice after an update)
const unique = (documents) =>
	documents.filter((doc, index) => documents.findIndex((d) => d.id === doc.id) === index);

// where the list was when it was left, it is there again when the user comes back
let scrollTop = 0;

class Documents extends React.Component {
	// CONSTRUCTOR
	constructor(props) {
		super(props);
		const stored = DocumentsStore.getState().filters;
		this.state = {
			...DocumentsStore.getState(),
			filters: {
				...stored,
				// a search is sorted by relevance
				ordering:
					stored.ordering ||
					(stored.query ? null : localStorage.getItem("documents.ordering"))
			},
			tags: TagsStore.getState().tags,
			correspondents: CorrespondentsStore.getState().correspondents,
			selection: [],
			anchor: null,
			compact: localStorage.getItem("documents.view") === "compact"
		};
		this.pane = React.createRef();
		this.onChange = this.onChange.bind(this);
		this.onTagsChange = (state) => this.setState({ tags: state.tags });
		this.onCorrespondentsChange = (state) =>
			this.setState({ correspondents: state.correspondents });
		this.onKeyDown = (event) => {
			if (event.key === "Escape") this.clearSelection();
		};
		this.updateInterval = null;
		this.unsubscribe = [];
	}

	// COMPONENT DID MOUNT
	componentDidMount() {
		bus.trigger("tabs.replace", {
			idx: 0,
			tab: { title: t("nav.documents"), route: "/documents" }
		});
		bus.trigger("header.activeItem", { item: "documents" });

		this.unsubscribe = [
			bus.on("loadAllDocuments", () => DocumentsActions.getDocuments()),
			bus.on("searchDocuments", (data) => this.search(data.query)),
			bus.on("command:selectAllDocuments", () => this.selectAll()),
			bus.on("documents.refresh", () => this.refresh()),
			onRetry(() => DocumentsActions.getDocuments(this.state.filters))
		];

		setContext({ list: true });
		window.addEventListener("keydown", this.onKeyDown);
		DocumentsStore.listen(this.onChange);
		TagsStore.listen(this.onTagsChange);
		CorrespondentsStore.listen(this.onCorrespondentsChange);
		this.refresh();
		this.pane.current.scrollTop = scrollTop;
		this.restoreSelectedFilters();

		const seconds = parseInt(localStorage.getItem("settings.documentsUpdateInterval") || 3, 10);
		this.updateInterval = window.setInterval(() => this.checkForNewDocuments(), seconds * 1000);

		// documents that were modified after this moment are new
		localStorage.setItem("documents.maxModified", new Date().getTime());
	}

	// COMPONENT WILL UNMOUNT
	componentWillUnmount() {
		({ scrollTop } = this.pane.current);
		setContext({ list: false });
		window.removeEventListener("keydown", this.onKeyDown);
		ToolbarActions.clearItems();
		this.unsubscribe.forEach((unsubscribe) => unsubscribe());
		window.clearInterval(this.updateInterval);
		DocumentsStore.unlisten(this.onChange);
		TagsStore.unlisten(this.onTagsChange);
		CorrespondentsStore.unlisten(this.onCorrespondentsChange);
	}

	// REFRESH: loads what the list shows again, so it keeps its length and the user the place in it
	refresh() {
		DocumentsActions.refreshDocuments(this.state.filters, Math.max(this.state.page, 1));
	}

	// SET COMPACT: lines instead of pictures, the choice is kept
	setCompact(compact) {
		localStorage.setItem("documents.view", compact ? "compact" : "pictures");
		this.setState({ compact });
	}

	// ON CHANGE
	onChange(state) {
		// documents that are gone (e.g. deleted) are not selected anymore
		const ids = state.documents.map((doc) => doc.id);
		this.setState((current) => ({
			...state,
			// while the list is loading the store still has the filters of the list before
			filters: state.isLoading ? current.filters : state.filters,
			selection: current.selection.filter((id) => ids.includes(id))
		}));
	}

	// SELECT: a click on a document (with shift: everything up to it)
	selectDocument(doc, shift) {
		this.setState((state) =>
			nextSelection({
				selection: state.selection,
				anchor: state.anchor,
				ids: unique(state.documents).map((d) => d.id),
				id: doc.id,
				shift: shift
			})
		);
	}

	// SELECT ALL
	selectAll() {
		this.setState({ selection: unique(this.state.documents).map((doc) => doc.id) });
	}

	// CLEAR SELECTION
	clearSelection() {
		if (this.state.selection.length > 0) this.setState({ selection: [], anchor: null });
	}

	// SHOW MENU: the native menu for documents, with the correspondents and tags to choose from.
	// `kind` is the whole menu ("document") or only the "correspondent" or "tags".
	showMenu(ids, kind) {
		const entries = (list) =>
			((list && list.results) || []).map(({ id, name }) => ({ id, name }));
		const docs = this.state.documents.filter((doc) => ids.includes(doc.id));

		native.send("contextMenu", {
			kind: kind,
			documentIds: ids,
			correspondent: commonCorrespondent(docs),
			tags: commonTags(docs),
			correspondents: entries(this.state.correspondents),
			allTags: entries(this.state.tags)
		});
	}

	// SHOW CONTEXT MENU: for the selected documents if the document is one of them, otherwise for it
	showContextMenu(doc) {
		const selected = this.state.selection;
		this.showMenu(selected.includes(doc.id) ? selected : [doc.id], "document");
	}

	// RESTORE SELECTED FILTERS: the sidebar shows the filters that are still active
	restoreSelectedFilters() {
		const { correspondent, tag } = this.state.filters;
		if (correspondent) bus.trigger("changeExternCorrespondent", { correspondent });
		if (tag) bus.trigger("changeExternTag", { tag });
	}

	// SEARCH
	search(query) {
		this.pane.current.scrollTop = 0;
		this.clearSelection();
		DocumentsActions.searchDocuments(query);

		bus.trigger("changeExternCorrespondent", {});
		bus.trigger("changeExternTag", {});
	}

	// APPLY FILTERS: changes some filters and loads the list again
	applyFilters(changes) {
		this.pane.current.scrollTop = 0;
		this.clearSelection();
		const filters = { ...this.state.filters, ...changes };

		if (changes.ordering) localStorage.setItem("documents.ordering", changes.ordering);
		this.setState({ filters: filters });
		DocumentsActions.getDocuments(filters);

		// the sidebar shows the chosen correspondent and tag, also after a saved view
		bus.trigger("changeExternCorrespondent", { correspondent: filters.correspondent });
		bus.trigger("changeExternTag", { tag: filters.tag });
	}

	// LOAD MORE DOCUMENTS
	loadMoreDocuments() {
		DocumentsActions.getDocuments(this.state.filters, this.state.page + 1);
	}

	// CHECK FOR NEW DOCUMENTS: documents that were modified since the last check are put on top
	checkForNewDocuments() {
		const params = { ...filterParams(this.state.filters), ordering: "-modified", page: 1 };

		request({ method: "get", url: "/api/documents/", params: params })
			.then((result) => this.addFreshDocuments(result.data.results))
			.catch((err) => {
				if (isAuthError(err)) bus.trigger("goBackToLogin");
			});
	}

	// ADD FRESH DOCUMENTS
	addFreshDocuments(documents) {
		const since = new Date(parseInt(localStorage.getItem("documents.maxModified"), 10));
		const fresh = documents.filter((doc) => new Date(doc.modified) > since);
		if (fresh.length === 0) return;

		bus.trigger("inbox.refresh");
		localStorage.setItem("documents.maxModified", new Date().getTime());
		this.setState({
			documents: fresh.map((doc) => ({ ...doc, fresh: true })).concat(this.state.documents)
		});
	}

	// RENDER
	render() {
		const { documents, filters, correspondents, isLoading, next, selection } = this.state;
		const tags = tagsById(this.state.tags);
		if (!documents) return null;

		return (
			<div className="pane-group">
				<Sidebar
					inbox={filters.inbox}
					setInboxFilter={(inbox) => this.applyFilters({ inbox: inbox || null })}
					setTagFilter={(tag) => this.applyFilters({ tag })}
					setCorrespondentFilter={(correspondent) => this.applyFilters({ correspondent })}
				/>
				<div className="pane" ref={this.pane}>
					<ListFilters
						filters={filters}
						compact={this.state.compact}
						onCompact={this.setCompact.bind(this)}
						onChange={this.applyFilters.bind(this)}
					/>
					{selection.length > 0 ? (
						<DocumentSelection
							documents={unique(documents).filter(({ id }) => selection.includes(id))}
							total={unique(documents).length}
							router={this.props.router}
							onSelectAll={this.selectAll.bind(this)}
							onClear={this.clearSelection.bind(this)}
							onMenu={(kind) => this.showMenu(selection, kind)}
						/>
					) : null}
					<DocumentList
						documents={unique(documents)}
						tags={tags}
						correspondents={(correspondents && correspondents.results) || []}
						selection={selection}
						searching={!!filters.query}
						compact={this.state.compact}
						onSelect={this.selectDocument.bind(this)}
						onContextMenu={this.showContextMenu.bind(this)}
					/>
					{documents.length === 0 && !isLoading && !this.state.failed ? (
						<EmptyList filters={filters} onChange={this.applyFilters.bind(this)} />
					) : null}

					{isLoading === false && next ? (
						<LoadMore onVisible={this.loadMoreDocuments.bind(this)}>
							{t("documents.loading")}
						</LoadMore>
					) : null}
				</div>
			</div>
		);
	}
}

export default withRouter(Documents);
