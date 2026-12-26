const ENTITIES = { lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'", "#x2F": "/", amp: "&" };
const decode = (text) =>
	text.replace(/&(lt|gt|quot|#x27|#39|#x2F|amp);/g, (match, name) => ENTITIES[name]);

// EXCERPT PARTS: the part of a document where the search was found, [{ text, found }]. The server marks the
// words with <b> or <span class="match">. Everything else is text of the document and stays text.
export const excerptParts = (html) =>
	html
		.split(/(<b>.*?<\/b>|<span[^>]*>.*?<\/span>)/s)
		.map((part) => {
			const marked = /^<(?:b|span[^>]*)>(.*)<\/(?:b|span)>$/s.exec(part);
			return { text: decode(marked ? marked[1] : part), found: !!marked };
		})
		.filter(({ text }) => text);
