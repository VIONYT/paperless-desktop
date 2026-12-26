import React, { useState } from "react";
import EmailDialog from "./EmailDialog";
import SelectionBar from "./SelectionBar";
import DocumentsActions from "../actions/DocumentsActions";
import { request } from "../api";
import { runDocumentCommand } from "../documentCommands";
import { handleError } from "../errors";

// the server packs the documents, the system asks where to save the file
const downloadZip = (ids) =>
	request({
		method: "post",
		url: "/api/documents/bulk_download/",
		data: { documents: ids, content: "archive" },
		responseType: "blob"
	})
		.then((result) => {
			const link = document.createElement("a");
			link.href = URL.createObjectURL(result.data);
			link.download = "documents.zip";
			link.click();
			// the download has to start before the file is given up
			window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
		})
		.catch((err) => handleError(err, "documents.zipFailed"));

// What can be done with the selected documents.
// props: { documents (the selected ones), total, router, onSelectAll, onClear, onMenu(kind) }
const DocumentSelection = ({ documents, total, router, onSelectAll, onClear, onMenu }) => {
	const [mailing, setMailing] = useState(false);
	const ids = documents.map(({ id }) => id);

	return (
		<>
			<SelectionBar
				count={ids.length}
				total={total}
				onSelectAll={onSelectAll}
				onClear={onClear}
				onMenu={onMenu}
				onMerge={() =>
					DocumentsActions.bulkEdit(ids, "merge", {
						metadata_document_id: ids[0],
						delete_originals: false
					})
				}
				onRotate={() => DocumentsActions.bulkEdit(ids, "rotate", { degrees: 90 })}
				onZip={() => downloadZip(ids)}
				onEmail={() => setMailing(true)}
				onDelete={() => runDocumentCommand({ action: "delete", documentIds: ids }, router)}
			/>
			{mailing ? (
				<EmailDialog
					ids={ids}
					title={ids.length === 1 ? documents[0].title : ""}
					onClose={() => setMailing(false)}
				/>
			) : null}
		</>
	);
};

export default DocumentSelection;
