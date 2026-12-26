import { Actions, createActions } from "../flux.mjs";
import { request, MAX_PAGE_SIZE } from "../api";
import { REMINDER_FIELD, applyFieldChanges } from "../customFields.mjs";

// REMINDERS ACTIONS
//
// paperless-ngx does not know reminders, so they are kept on the server in a custom field of type
// "date" that is called "Reminder". A document has at most one reminder, so everyone who uses the
// server sees it. A reminder looks like this (the id is the id of the document):
// { id: 12, document: 12, date: "2026-12-24T09:00:00", note: "<title of the document>" }

// a reminder is due in the morning of its day
const DUE_TIME = "T09:00:00";

// the id of the custom field, created on request; null if it does not exist (and is not created)
const findField = async (create) => {
	const found = await request({
		method: "get",
		url: "/api/custom_fields/",
		params: { name__iexact: REMINDER_FIELD }
	});
	if (found.data.results.length > 0) return found.data.results[0].id;
	if (!create) return null;

	const created = await request({
		method: "post",
		url: "/api/custom_fields/",
		data: { name: REMINDER_FIELD, data_type: "date" }
	});

	return created.data.id;
};

const toReminder = (doc, fieldId) => {
	const value = doc.custom_fields.find((f) => f.field === fieldId);

	return { id: doc.id, document: doc.id, date: value.value + DUE_TIME, note: doc.title };
};

// SET: the custom fields of a document without the reminder, plus the new date (if there is one)
const setReminder = async (documentId, date, create) => {
	const fieldId = await findField(create);
	if (fieldId === null) return;

	const doc = (await request({ method: "get", url: "/api/documents/" + documentId + "/" })).data;
	const fields = applyFieldChanges(doc.custom_fields, {
		[fieldId]: date ? { value: date } : null
	});

	await request({
		method: "patch",
		url: "/api/documents/" + documentId + "/",
		data: { custom_fields: fields }
	});
};

class RemindersActions extends Actions {
	constructor() {
		super();
		this.generateActions(
			"getRemindersSuccess",
			"getRemindersFail",
			"addReminderSuccess",
			"addReminderFail",
			"removeReminderSuccess",
			"removeReminderFail"
		);
	}

	// ADD REMINDER: `date` is a plain date ("2026-12-24"), `note` is not used anymore
	addReminder(id, date) {
		setReminder(id, date, true)
			.then(() => this.actions.addReminderSuccess({ id: Number(id), document: Number(id) }))
			.catch(this.actions.addReminderFail);
	}

	// REMOVE REMINDER
	removeReminder(id) {
		setReminder(id, null, false)
			.then(() => this.actions.removeReminderSuccess(id))
			.catch(this.actions.removeReminderFail);
	}

	// GET REMINDERS: the documents that have a date in the custom field
	getReminders() {
		findField(false)
			.then((fieldId) =>
				fieldId === null
					? []
					: request({
							method: "get",
							url: "/api/documents/",
							params: {
								custom_fields__id__all: fieldId,
								page_size: MAX_PAGE_SIZE,
								fields: "id,title,custom_fields"
							}
						}).then((result) =>
							result.data.results.map((doc) => toReminder(doc, fieldId))
						)
			)
			.then(this.actions.getRemindersSuccess)
			.catch(this.actions.getRemindersFail);
	}
}

export default createActions(RemindersActions);
