import React, { useEffect, useRef, useState } from "react";
import DocumentsStore from "../stores/DocumentsStore";
import bus from "../bus";
import { request } from "../api";
import { t } from "../i18n";

const DELAY = 200;

// the search of the list that is shown, "" if there is none
const activeQuery = () => DocumentsStore.getState().filters.query || "";

// The search field of the toolbar. While typing, the server completes the last word.
// props: { inputRef }
const SearchField = ({ inputRef }) => {
	const [words, setWords] = useState([]);
	const timeout = useRef(null);
	const typed = useRef("");

	// the field follows the list, e.g. a saved view ends the search. Only when the search changed, so nothing
	// is overwritten while the user types.
	useEffect(() => {
		let shown = activeQuery();
		const follow = () => {
			const query = activeQuery();
			if (query === shown) return;

			shown = query;
			if (inputRef.current) inputRef.current.value = query;
		};
		DocumentsStore.listen(follow);

		return () => {
			DocumentsStore.unlisten(follow);
			window.clearTimeout(timeout.current);
		};
	}, [inputRef]);

	const complete = (event) => {
		const text = event.target.value;
		typed.current = text;
		window.clearTimeout(timeout.current);

		const [, before, term] = /^(.*?)([^\s:]*)$/.exec(text) || [];
		if (!term || term.length < 2) {
			setWords([]);
			return;
		}

		timeout.current = window.setTimeout(
			() =>
				request({
					method: "get",
					url: "/api/search/autocomplete/",
					params: { term, limit: 8 }
				})
					// a late answer for something else that was typed is not used
					.then(({ data }) => {
						if (typed.current === text) setWords(data.map((word) => before + word));
					})
					.catch(() => setWords([])),
			DELAY
		);
	};

	// an empty search shows all documents, Enter starts the search
	const search = (event) => {
		const query = event.target.value;

		if (query.length === 0) bus.trigger("loadAllDocuments");
		else if (query.length > 2 && event.key === "Enter")
			bus.trigger("searchDocuments", { query: query });
	};

	return (
		<div className="search-bar pull-right">
			<input
				type="search"
				list="search-words"
				defaultValue={activeQuery()}
				onInput={complete}
				onKeyUp={search}
				className="form-control"
				placeholder={t("nav.search")}
				ref={inputRef}
			/>
			<datalist id="search-words">
				{words.map((word) => (
					<option key={word} value={word} />
				))}
			</datalist>
		</div>
	);
};

export default SearchField;
