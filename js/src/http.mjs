// What the status of an answer means. Only 401 means that the sign in is not valid anymore; 403 means that
// the user may not do this, which is no reason to sign out (and to forget the token).
const statusOf = (err) => (err && err.response && err.response.status) || 0;

export const isAuthError = (err) => statusOf(err) === 401;

export const isForbidden = (err) => statusOf(err) === 403;

// is a version of the server ("3.6.3") at least the wanted one ("3.2")?
export const isAtLeast = (version, wanted) => {
	const parts = (text) =>
		String(text || "")
			.split(".")
			.map((part) => parseInt(part, 10) || 0);
	const [has, needs] = [parts(version), parts(wanted)];
	const index = needs.findIndex((part, i) => part !== (has[i] || 0));

	return index < 0 || (has[index] || 0) > needs[index];
};

const textsOf = (data) =>
	data && typeof data === "object" ? Object.values(data).flatMap(textsOf) : [data];

// what the server says about a value it does not accept (400), e.g. a number that is already used; or null
export const serverMessage = (err) => {
	const data = statusOf(err) === 400 && err.response.data;
	if (!data || typeof data !== "object") return null;

	const texts = textsOf(data).filter((text) => typeof text === "string" && text);
	return texts.length > 0 ? texts.join("\n").slice(0, 500) : null;
};
