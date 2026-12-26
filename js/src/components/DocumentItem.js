import React from "react";
import { Link } from "react-router";
import Excerpt from "./Excerpt";
import TagDot from "./TagDot";
import { thumbnailUrl } from "../api";
import { formatDate } from "../dates";
import { t } from "../i18n";

const MAX_TITLE_LENGTH = 100;

const shorten = (title) =>
	title.length > MAX_TITLE_LENGTH ? title.substr(0, MAX_TITLE_LENGTH - 1) + "…" : title;

class DocumentItem extends React.Component {
	// HANDLE CLICK: with shift or command, or while documents are selected, a click selects.
	// Otherwise it opens the document.
	handleClick(event, doc) {
		const additive = event.metaKey || event.ctrlKey || event.shiftKey || this.props.selecting;
		if (!additive) return;

		event.preventDefault();
		this.props.onSelect(doc, event.shiftKey);
	}

	// HANDLE CHECK: the check mark at the thumbnail adds or removes the document
	handleCheck(event, doc) {
		event.preventDefault();
		event.stopPropagation();
		this.props.onSelect(doc, false);
	}

	// SHOW CONTEXT MENU: a right click opens the menu of the document (edit, tags, delete)
	showContextMenu(event, doc) {
		event.preventDefault();
		this.props.onContextMenu(doc);
	}

	// RENDER TITLE: with a mark for a new document and the colors of the tags
	renderTitle() {
		const { document: doc, tags } = this.props;

		return (
			<>
				{doc.fresh ? (
					<span
						title={t("documents.new")}
						className="icon icon-plus-circled text-positive"
					/>
				) : null}
				{doc.fresh ? " " : null}
				{shorten(doc.title)}
				&nbsp;
				{doc.tags
					.filter((id) => tags[id])
					.map((id) => (
						<TagDot tag={tags[id]} key={"tag_" + id} />
					))}
			</>
		);
	}

	// RENDER PICTURE
	renderPicture(excerpt) {
		const doc = this.props.document;

		return (
			<>
				<div
					className="document-item-thumbnail"
					style={{ backgroundImage: `url("${thumbnailUrl(doc.id, doc.modified)}")` }}
				/>
				<div className="document-item-title">{this.renderTitle()}</div>
				<small>{formatDate(doc.created)}</small>
				{excerpt}
			</>
		);
	}

	// RENDER ROW: the names in `row` are looked up by the list
	renderRow(excerpt) {
		const { document: doc, row } = this.props;

		return (
			<>
				<span className="document-row-title">
					{this.renderTitle()}
					{excerpt}
				</span>
				<span>{row.correspondent}</span>
				<span>{row.type}</span>
				<span>{formatDate(doc.created, "medium")}</span>
				<span className="document-amount">{row.amount}</span>
			</>
		);
	}

	// RENDER
	render() {
		const { document: doc, row, selected, searching } = this.props;
		const { __search_hit__: hit } = doc;
		const found = hit && (hit.highlights || hit.note_highlights);
		const excerpt = found ? <Excerpt html={found} /> : null;

		return (
			<Link
				className={
					"document-item" +
					(row ? " document-row" : "") +
					(selected ? " selected" : "") +
					(searching ? " searching" : "")
				}
				to={"/document/" + doc.id}
				data-id={doc.id}
				aria-selected={selected}
				onClick={(e) => this.handleClick(e, doc)}
				onContextMenu={(e) => this.showContextMenu(e, doc)}
			>
				<span
					className="document-item-check icon icon-check"
					role="checkbox"
					aria-checked={selected}
					aria-label={t("selection.select")}
					onClick={(e) => this.handleCheck(e, doc)}
				/>
				{row ? this.renderRow(excerpt) : this.renderPicture(excerpt)}
			</Link>
		);
	}
}

export default DocumentItem;
