import React, { useCallback, useEffect, useState } from "react";
import { request, getHost } from "../api";
import { confirmDelete } from "../dialogs";
import { handleError } from "../errors";
import { formatDate } from "../dates";
import { t } from "../i18n";

const DAY = 24 * 60 * 60 * 1000;

// for how many days a new link works, "0" is without an end
const VALIDITY = ["1", "7", "30", "0"];

const urlOf = (link) => getHost() + "/share/" + link.slug;

// The public links of a document: who gets one needs no account. They can be created with an end,
// copied and deleted. props: { id }
const ShareLinks = ({ id }) => {
	const [links, setLinks] = useState([]);
	const [days, setDays] = useState("7");
	const [copied, setCopied] = useState(null);

	const load = useCallback(
		() =>
			request({ method: "get", url: "/api/documents/" + id + "/share_links/" })
				.then((result) => setLinks(Array.isArray(result.data) ? result.data : []))
				// the user may not share this document
				.catch(() => setLinks([])),
		[id]
	);

	useEffect(() => {
		load();
	}, [load]);

	const copy = (link) =>
		navigator.clipboard
			.writeText(urlOf(link))
			.then(() => setCopied(link.id))
			.catch(() => {
				// the link is shown, it can be copied by hand
			});

	const create = () => {
		const end = Date.now() + Number(days) * DAY;

		request({
			method: "post",
			url: "/api/share_links/",
			data: {
				document: Number(id),
				file_version: "archive",
				expiration: days === "0" ? null : new Date(end).toISOString()
			}
		})
			.then((result) => {
				setLinks((current) => [result.data, ...current]);
				return copy(result.data);
			})
			.catch((err) => handleError(err, "share.failed"));
	};

	const remove = async (link) => {
		if (!(await confirmDelete("share.deleteConfirm"))) return;

		request({ method: "delete", url: "/api/share_links/" + link.id + "/" })
			.then(load)
			.catch((err) => handleError(err, "share.removeFailed"));
	};

	return (
		<div className="form-group share-links">
			<label>{t("share.title")}</label>
			<select
				className="form-control"
				aria-label={t("share.valid")}
				value={days}
				onChange={(e) => setDays(e.target.value)}
			>
				{VALIDITY.map((value) => (
					<option key={value} value={value}>
						{t("share.valid." + value)}
					</option>
				))}
			</select>
			<button type="button" className="btn btn-default" onClick={create}>
				{t("share.create")}
			</button>
			{links.map((link) => (
				<div className="share-link" key={link.id}>
					<div className="selectable">{urlOf(link)}</div>
					<small>
						{link.expiration
							? t("share.until", { date: formatDate(link.expiration, "medium") })
							: t("share.valid.0")}
					</small>{" "}
					<button
						type="button"
						className="btn btn-mini btn-default"
						onClick={() => copy(link)}
					>
						{t(copied === link.id ? "share.copied" : "share.copy")}
					</button>{" "}
					<button
						type="button"
						className="btn btn-mini btn-default"
						title={t("common.delete")}
						aria-label={t("common.delete")}
						onClick={() => remove(link)}
					>
						<span className="icon icon-trash" />
					</button>
				</div>
			))}
		</div>
	);
};

export default ShareLinks;
