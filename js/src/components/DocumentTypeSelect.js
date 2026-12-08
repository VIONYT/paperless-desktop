import React from "react";
import { request, MAX_PAGE_SIZE } from "../api";

// A drop down with the document types of the server. `emptyLabel` is the entry for "no type".
// props: { value, onChange(id or null), emptyLabel, className }
class DocumentTypeSelect extends React.Component {
	constructor(props) {
		super(props);
		this.state = { types: [] };
	}

	componentDidMount() {
		request({
			method: "get",
			url: "/api/document_types/",
			params: { ordering: "name", page_size: MAX_PAGE_SIZE }
		})
			.then((result) => this.setState({ types: result.data.results || [] }))
			.catch(() => this.setState({ types: [] }));
	}

	render() {
		const { value, onChange, emptyLabel, className } = this.props;

		return (
			<select
				className={className}
				value={value || ""}
				onChange={(e) => onChange(e.target.value ? parseInt(e.target.value, 10) : null)}
			>
				<option value="">{emptyLabel}</option>
				{this.state.types.map((type) => (
					<option key={type.id} value={type.id}>
						{type.name}
					</option>
				))}
			</select>
		);
	}
}

export default DocumentTypeSelect;
