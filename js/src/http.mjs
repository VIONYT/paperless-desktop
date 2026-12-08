// What the status of an answer means. Only 401 means that the sign in is not valid anymore; 403 means that
// the user may not do this, which is no reason to sign out (and to forget the token).
const statusOf = (err) => (err && err.response && err.response.status) || 0;

export const isAuthError = (err) => statusOf(err) === 401;

export const isForbidden = (err) => statusOf(err) === 403;
