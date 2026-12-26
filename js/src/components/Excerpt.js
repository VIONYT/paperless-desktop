import React from "react";
import { excerptParts } from "../excerpt.mjs";

// The part of a document where the search was found, the words are marked. props: { html }
const Excerpt = ({ html }) => (
	<div className="document-item-excerpt">
		{excerptParts(html).map(({ text, found }, index) =>
			// the parts have no id and never change their order
			found ? <mark key={index}>{text}</mark> : text
		)}
	</div>
);

export default Excerpt;
