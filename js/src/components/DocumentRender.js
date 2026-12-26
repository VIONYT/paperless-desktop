import React from "react";
import PdfViewer from "./PdfViewer";
import { previewUrl } from "../api";

const IMAGE_FILE = /\.(png|jpe?g|gif|webp|tiff?|bmp)$/i;

// IS IMAGE: paperless-ngx tells us the mime type of the original file. Documents that have been
// archived (OCR'd) are always served as PDF by the preview endpoint.
const isImage = (doc) => {
	if (doc.archived_file_name) return false;
	if (doc.mime_type) return doc.mime_type.startsWith("image/");

	return IMAGE_FILE.test(doc.original_file_name || "");
};

// The file of a document. props: { doc, version (null = the latest) }
const DocumentRender = ({ doc, version }) =>
	isImage(doc) ? (
		<img src={previewUrl(doc.id, version)} style={{ maxWidth: "100%" }} />
	) : (
		<PdfViewer id={doc.id} version={version} />
	);

export default DocumentRender;
