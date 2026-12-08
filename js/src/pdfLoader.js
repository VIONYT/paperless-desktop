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
		});
	}

	return loading;
};
