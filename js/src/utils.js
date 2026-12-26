// the color of a tag, paperless-ngx stores it as hex string
export const tagColor = (tag) => (tag && tag.color) || "#cccccc";

// the tags of the list (as the API delivers them) by their id
export const tagsById = (tags) => {
	const result = {};
	((tags && tags.results) || []).forEach((tag) => {
		result[tag.id] = tag;
	});

	return result;
};

// the ids of the tags that mark a new document (the inbox)
export const inboxTagIds = (tags) =>
	((tags && tags.results) || []).filter((tag) => tag.is_inbox_tag).map((tag) => tag.id);

// a notification of the system
export const notify = (title, body) => new window.Notification(title, { body: body });
