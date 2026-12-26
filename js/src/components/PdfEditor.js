import React, { useEffect, useRef, useState } from "react";
import { openPdf, renderPage } from "../pdfLoader";
import {
	allPages,
	countDocuments,
	movePage,
	removePage,
	rotatePage,
	toOperations,
	toggleSplit
} from "../pdfPages.mjs";
import { runBulkEdit } from "../bulkEdit";
import { handleError } from "../errors";
import { t } from "../i18n";

const WIDTH = 130;

// one page as a small picture
const PageImage = ({ pdf, page, rotate }) => {
	const container = useRef(null);

	useEffect(() => {
		let gone = false;
		pdf.getPage(page)
			.then((loaded) => renderPage(loaded, WIDTH))
			.then((canvas) => {
				if (!gone) container.current.replaceChildren(canvas);
			})
			.catch(() => {
				// the number of the page is still there
			});

		return () => {
			gone = true;
		};
	}, [pdf, page]);

	return (
		<div
			className="pdf-editor-image"
			ref={container}
			style={{ transform: "rotate(" + rotate + "deg)" }}
		/>
	);
};

// Pages of a PDF can be deleted, moved, rotated, and the document can be split. The server makes a new version
// or new documents of it, the file itself is not changed.
// props: { doc, onClose(), onSaved({ version, removed }) }
const PdfEditor = ({ doc, onClose, onSaved }) => {
	const [pdf, setPdf] = useState(null);
	const [pages, setPages] = useState([]);
	const [failed, setFailed] = useState(false);
	const [busy, setBusy] = useState(false);
	const [removeOriginal, setRemoveOriginal] = useState(false);
	const dragged = useRef(null);

	useEffect(() => {
		let opened = null;
		let gone = false;
		openPdf(doc.id)
			.then((loaded) => {
				if (gone) return loaded.loadingTask.destroy();

				opened = loaded;
				setPdf(loaded);
				return setPages(allPages(loaded.numPages));
			})
			.catch(() => setFailed(true));

		return () => {
			gone = true;
			if (opened) opened.loadingTask.destroy();
		};
	}, [doc.id]);

	const documents = countDocuments(pages);
	const original = pdf ? allPages(pdf.numPages) : [];
	const unchanged = JSON.stringify(pages) === JSON.stringify(original);
	const disabled = busy || unchanged || pages.length === 0;

	const save = (version) => {
		const removed = !version && removeOriginal;
		setBusy(true);
		runBulkEdit([doc.id], "edit_pdf", {
			operations: toOperations(pages),
			update_document: version,
			delete_original: removed,
			include_metadata: true
		})
			.then(() => onSaved({ version, removed }))
			.catch((err) => {
				setBusy(false);
				handleError(err, "pages.failed");
			});
	};

	const button = (icon, key, page, onClick, isDisabled = false) => (
		<button
			type="button"
			className="btn btn-mini btn-default"
			title={t(key, { page })}
			aria-label={t(key, { page })}
			disabled={isDisabled}
			onClick={onClick}
		>
			<span className={"icon icon-" + icon} />
		</button>
	);

	return (
		<div className="pdf-editor">
			<div className="pdf-editor-bar">
				{/* before version 3 a server without versions would replace the file */}
				{doc.versions ? (
					<button
						type="button"
						className="btn btn-primary"
						disabled={disabled || documents > 1}
						title={documents > 1 ? t("pages.noVersion") : null}
						onClick={() => save(true)}
					>
						{t("pages.saveVersion")}
					</button>
				) : null}
				<button
					type="button"
					className="btn btn-default"
					disabled={disabled}
					onClick={() => save(false)}
				>
					{t(documents > 1 ? "pages.saveDocuments" : "pages.saveDocument", {
						count: documents
					})}
				</button>
				<label>
					<input
						type="checkbox"
						checked={removeOriginal}
						onChange={(e) => setRemoveOriginal(e.target.checked)}
					/>{" "}
					{t("pages.removeOriginal")}
				</label>
				<span className="selection-spacer" />
				<button
					type="button"
					className="btn btn-default"
					disabled={busy || unchanged}
					onClick={() => setPages(original)}
				>
					{t("documents.filter.reset")}
				</button>
				<button type="button" className="btn btn-default" onClick={onClose}>
					{t("common.close")}
				</button>
			</div>
			{failed ? <div className="pdf-message">{t("documents.notDisplayed")}</div> : null}
			<div className="pdf-editor-pages">
				{pages.map(({ page, rotate, split }, index) => (
					<div
						key={page}
						className={"pdf-editor-page" + (split && index > 0 ? " split" : "")}
						draggable
						onDragStart={() => {
							dragged.current = index;
						}}
						onDragOver={(e) => dragged.current !== null && e.preventDefault()}
						onDrop={(e) => {
							e.preventDefault();
							if (dragged.current !== null)
								setPages(movePage(pages, dragged.current, index));
						}}
						onDragEnd={() => {
							dragged.current = null;
						}}
					>
						<PageImage pdf={pdf} page={page} rotate={rotate} />
						<small>{t("pages.page", { page })}</small>
						<div>
							{button(
								"left-open",
								"pages.left",
								page,
								() => setPages(movePage(pages, index, index - 1)),
								index === 0
							)}
							{button(
								"right-open",
								"pages.right",
								page,
								() => setPages(movePage(pages, index, index + 1)),
								index === pages.length - 1
							)}
							{button("cw", "pages.rotate", page, () =>
								setPages(rotatePage(pages, index))
							)}
							{button(
								"flow-branch",
								"pages.split",
								page,
								() => setPages(toggleSplit(pages, index)),
								index === 0
							)}
							{button("trash", "pages.remove", page, () =>
								setPages(removePage(pages, index))
							)}
						</div>
					</div>
				))}
			</div>
		</div>
	);
};

export default PdfEditor;
