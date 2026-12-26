// The rules of the saved views of paperless-ngx as parameters of the list of documents:
// <rule type>: [parameter, kind, parameter for "none"], see filter-rule-type.ts of its web interface.
const MULTI = "multi";
const BOOL = "bool";
const RULES = {
	0: ["title__icontains"],
	1: ["content__icontains"],
	2: ["archive_serial_number"],
	3: ["correspondent__id", null, "correspondent__isnull"],
	4: ["document_type__id", null, "document_type__isnull"],
	5: ["is_in_inbox", BOOL],
	6: ["tags__id__all", MULTI],
	7: ["is_tagged", BOOL],
	8: ["created__date__lt"],
	9: ["created__date__gt"],
	10: ["created__year"],
	11: ["created__month"],
	12: ["created__day"],
	13: ["added__date__lt"],
	14: ["added__date__gt"],
	15: ["modified__date__lt"],
	16: ["modified__date__gt"],
	17: ["tags__id__none", MULTI],
	18: ["archive_serial_number__isnull", BOOL],
	19: ["title_content"],
	20: ["query"],
	21: ["more_like_id"],
	22: ["tags__id__in", MULTI],
	23: ["archive_serial_number__gt"],
	24: ["archive_serial_number__lt"],
	25: ["storage_path__id", null, "storage_path__isnull"],
	26: ["correspondent__id__in", MULTI],
	27: ["correspondent__id__none", MULTI],
	28: ["document_type__id__in", MULTI],
	29: ["document_type__id__none", MULTI],
	30: ["storage_path__id__in", MULTI],
	31: ["storage_path__id__none", MULTI],
	32: ["owner__id"],
	33: ["owner__id__in", MULTI],
	34: ["owner__isnull", BOOL],
	35: ["owner__id__none", MULTI],
	36: ["custom_fields__icontains"],
	37: ["shared_by__id", MULTI],
	38: ["custom_fields__id__all", MULTI],
	39: ["custom_fields__id__in", MULTI],
	40: ["custom_fields__id__none", MULTI],
	41: ["has_custom_fields", BOOL],
	42: ["custom_field_query"],
	43: ["created__date__lte"],
	44: ["created__date__gte"],
	45: ["added__date__lte"],
	46: ["added__date__gte"],
	47: ["mime_type"],
	48: ["title_search"],
	49: ["text"],
	50: ["has_duplicates", BOOL]
};

// ADD RULES: the parameters with the ones of the rules. A tag of the sidebar and the tags of a view are
// combined; for everything else the filter of the app (it is in `params` already) is the newer choice.
export const addRules = (params, rules) => {
	const result = { ...params };

	(rules || []).forEach(({ rule_type: type, value }) => {
		const [param, kind, none] = RULES[type] || [];
		if (!param) return;

		// no value is "has none", -1 is "has any"
		if (none && [null, "", "-1"].includes(value)) {
			if (!(param in params)) result[none] = value !== "-1";
		} else if (kind === MULTI)
			result[param] = param in result ? result[param] + "," + value : value;
		else if (!(param in params))
			result[param] = kind === BOOL ? ["true", "1"].includes(value) : value;
	});

	return result;
};
