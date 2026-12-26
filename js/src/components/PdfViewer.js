import React, { useEffect, useRef, useState } from "react";
import { openPdf } from "../pdfLoader";
import bus from "../bus";
import { t } from "../i18n";

const FIT = "page-width";

// Shows a PDF with the viewer of pdf.js: zoom, text that can be selected, and a search in the text.
// props: { id, version (null = the latest) }
const PdfViewer = ({ id, version }) => {
	const container = useRef(null);
	const field = useRef(null);
	// the viewer and its events, when the PDF is loaded
	const pdf = useRef(null);
	const [status, setStatus] = useState("loading");
	const [zoom, setZoom] = useState(100);
	const [matches, setMatches] = useState(null);

	useEffect(() => {
		let gone = false;
		let resize = null;

		openPdf(id, version)
			.then((document) => {
				// the document was closed while it was loading
				if (gone) return document.loadingTask.destroy();

				const lib = window.pdfjsBundle;
				const eventBus = new lib.EventBus();
				const linkService = new lib.PDFLinkService({ eventBus });
				// the app never leaves its own page
				linkService.externalLinkEnabled = false;
				const viewer = new lib.PDFViewer({
					container: container.current,
					eventBus,
					linkService,
					findController: new lib.PDFFindController({ eventBus, linkService }),
					// a PDF is shown, its forms can not be filled in
					annotationMode: lib.AnnotationMode.ENABLE
				});
				linkService.setViewer(viewer);

				eventBus.on("pagesinit", () => {
					viewer.currentScaleValue = FIT;
				});
				eventBus.on("scalechanging", ({ scale }) => setZoom(Math.round(scale * 100)));
				const count = ({ matchesCount }) => setMatches(matchesCount);
				eventBus.on("updatefindmatchescount", count);
				eventBus.on("updatefindcontrolstate", count);

				// the page keeps the width of the window, unless the user zoomed
				resize = new window.ResizeObserver(() => {
					if (viewer.currentScaleValue === FIT) viewer.currentScaleValue = FIT;
				});
				resize.observe(container.current);

				pdf.current = { document, viewer, eventBus };
				viewer.setDocument(document);
				linkService.setDocument(document);
				return setStatus("ready");
			})
			.catch(() => setStatus("error"));

		return () => {
			gone = true;
			if (resize) resize.disconnect();
			if (!pdf.current) return;

			pdf.current.viewer.setDocument(null);
			pdf.current.document.loadingTask.destroy();
			pdf.current = null;
		};
	}, [id, version]);

	// ⌘F searches in the document that is open
	useEffect(() => bus.on("command:find", () => field.current && field.current.select()), []);

	const find = (type, findPrevious = false) => {
		const query = field.current.value;
		if (!query) setMatches(null);
		pdf.current.eventBus.dispatch("find", {
			source: null,
			type,
			query,
			findPrevious,
			highlightAll: true,
			caseSensitive: false,
			entireWord: false,
			matchDiacritics: false
		});
	};

	const button = (icon, key, onClick) => (
		<button
			type="button"
			className="btn btn-default"
			title={t(key)}
			aria-label={t(key)}
			onClick={onClick}
		>
			<span className={"icon icon-" + icon} />
		</button>
	);

	return (
		<div className="pdf-viewer">
			{status === "ready" ? (
				<div className="pdf-tools">
					<span className="btn-group">
						{button("minus", "pdf.zoomOut", () => pdf.current.viewer.decreaseScale())}
						{button("plus", "pdf.zoomIn", () => pdf.current.viewer.increaseScale())}
					</span>
					<button
						type="button"
						className="btn btn-default pdf-zoom"
						title={t("pdf.fit")}
						onClick={() => {
							pdf.current.viewer.currentScaleValue = FIT;
						}}
					>
						{zoom} %
					</button>
					<span className="selection-spacer" />
					{matches ? (
						<small role="status">
							{t("pdf.matches", { current: matches.current, total: matches.total })}
						</small>
					) : null}
					<input
						type="search"
						className="form-control"
						placeholder={t("pdf.search")}
						aria-label={t("pdf.search")}
						ref={field}
						onInput={() => find("")}
						onKeyDown={(e) => e.key === "Enter" && find("again", e.shiftKey)}
					/>
					<span className="btn-group">
						{button("up-open", "pdf.previous", () => find("again", true))}
						{button("down-open", "pdf.next", () => find("again"))}
					</span>
				</div>
			) : null}
			{status === "loading" ? (
				<div className="pdf-message">{t("documents.loading")}</div>
			) : null}
			{status === "error" ? (
				<div className="pdf-message">{t("documents.notDisplayed")}</div>
			) : null}
			<div className="pdf-area">
				{/* pdf.js needs a container with an absolute position, with the pages as its only child */}
				<div className="pdf-pages" ref={container} tabIndex={0}>
					<div className="pdfViewer" />
				</div>
			</div>
		</div>
	);
};

export default PdfViewer;
