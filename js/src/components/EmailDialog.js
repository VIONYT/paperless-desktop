import React, { useEffect, useRef, useState } from "react";
import { request } from "../api";
import { handleError } from "../errors";
import { t } from "../i18n";

// Sends documents as attachments by e-mail, the server does it (it has to be set up there).
// props: { ids, title (of the only document, for the subject), onClose() }
const EmailDialog = ({ ids, title, onClose }) => {
	const dialog = useRef(null);
	const [addresses, setAddresses] = useState("");
	const [subject, setSubject] = useState(title || "");
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);

	useEffect(() => dialog.current.showModal(), []);

	const send = (event) => {
		event.preventDefault();
		setBusy(true);
		request({
			method: "post",
			url: "/api/documents/email/",
			data: { documents: ids, addresses, subject, message }
		})
			.then(onClose)
			.catch((err) => {
				setBusy(false);
				const isInvalid = err.response && err.response.status === 400;
				handleError(err, "email.failed", isInvalid ? null : "email.failedMessage");
			});
	};

	return (
		<dialog ref={dialog} className="app-dialog" onClose={onClose}>
			<form onSubmit={send}>
				<h3>{t("email.title", { count: ids.length })}</h3>
				<div className="form-group">
					<label htmlFor="email-to">{t("email.to")}</label>
					<input
						id="email-to"
						type="email"
						multiple
						required
						className="form-control"
						placeholder={t("email.toHint")}
						value={addresses}
						onChange={(e) => setAddresses(e.target.value)}
					/>
				</div>
				<div className="form-group">
					<label htmlFor="email-subject">{t("email.subject")}</label>
					<input
						id="email-subject"
						type="text"
						required
						className="form-control"
						value={subject}
						onChange={(e) => setSubject(e.target.value)}
					/>
				</div>
				<div className="form-group">
					<label htmlFor="email-message">{t("email.message")}</label>
					<textarea
						id="email-message"
						required
						rows="5"
						className="form-control"
						value={message}
						onChange={(e) => setMessage(e.target.value)}
					/>
				</div>
				<div className="app-dialog-buttons">
					<button type="button" className="btn btn-default" onClick={onClose}>
						{t("common.cancel")}
					</button>
					<button type="submit" className="btn btn-primary" disabled={busy}>
						{t("email.send")}
					</button>
				</div>
			</form>
		</dialog>
	);
};

export default EmailDialog;
