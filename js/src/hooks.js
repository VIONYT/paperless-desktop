import { useEffect, useState } from "react";
import { request, MAX_PAGE_SIZE } from "./api";

// USE RESOURCE: the items of a list of the server (document types, custom fields, ...), sorted by name
export const useResource = (url) => {
	const [items, setItems] = useState([]);

	useEffect(() => {
		request({ method: "get", url, params: { ordering: "name", page_size: MAX_PAGE_SIZE } })
			.then((result) => setItems(result.data.results || []))
			.catch(() => setItems([]));
	}, [url]);

	return items;
};

// USE STORE: the state of a store, the component follows its changes
export const useStore = (store) => {
	const [state, setState] = useState(store.getState());

	useEffect(() => {
		store.listen(setState);
		// it can have changed since the first render
		setState(store.getState());

		return () => store.unlisten(setState);
	}, [store]);

	return state;
};
