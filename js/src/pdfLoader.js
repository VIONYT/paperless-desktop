import { request } from "./api";

// pdf.js is about 40% of the code of the app and only needed for a PDF, so it is a separate file
// (js/build/pdfjs.js, see build.js) that is loaded at the first PDF.
let loading = null;

export const loadPdfjs = () => {
	if (!loading) {
		loading = new Promise((resolve, reject) => {
			const script = document.createElement("script");
			script.src = "js/build/pdfjs.js";
			script.onload = () => {
				// the worker is copied next to it by build.js
				window.pdfjsBundle.GlobalWorkerOptions.workerSrc = "js/build/pdf.worker.min.mjs";
				resolve(window.pdfjsBundle);
			};
			script.onerror = () => {
				loading = null;
				reject(new Error("pdf.js is missing"));
			};
			document.head.appendChild(script);

			const style = document.createElement("link");
			style.rel = "stylesheet";
			style.href = "js/build/pdf_viewer.css";
			document.head.appendChild(style);
		});
	}

	return loading;
};

// OPEN PDF: downloads the PDF of a document, `version` is the id of an older version
export const openPdf = async (id, version) => {
	const result = await request({
		method: "get",
		url: "/api/documents/" + id + "/preview/",
		params: version ? { version } : {},
		responseType: "arraybuffer"
	});
	const pdfjs = await loadPdfjs();

	return pdfjs.getDocument({ data: new Uint8Array(result.data) }).promise;
};

// RENDER PAGE: a page as canvas, scaled to the given width (in CSS pixels)
export const renderPage = async (page, width) => {
	const ratio = window.devicePixelRatio || 1;
	const scale = (width / page.getViewport({ scale: 1 }).width) * ratio;
	const viewport = page.getViewport({ scale: scale });

	const canvas = document.createElement("canvas");
	canvas.className = "pdf-page";
	canvas.width = Math.floor(viewport.width);
	canvas.height = Math.floor(viewport.height);
	canvas.style.width = Math.floor(viewport.width / ratio) + "px";
	canvas.style.height = Math.floor(viewport.height / ratio) + "px";

	await page.render({ canvasContext: canvas.getContext("2d"), viewport: viewport }).promise;

	return canvas;
};
