// The place of the text of the tour: below what it explains, above it if there is no room, and next to it if it
// is as high as the window (the sidebar). Always inside of the window. Without a target it is in the middle.
// `target` is { left, top, width, height } or null, `bubble` and `view` are { width, height }.
const GAP = 14;

export const placeBubble = (target, bubble, view) => {
	const inside = (value, size, max) => Math.max(GAP, Math.min(value, max - size - GAP));
	if (!target)
		return { left: (view.width - bubble.width) / 2, top: (view.height - bubble.height) / 2 };

	const isHigh = target.height > view.height / 2;
	const below = target.top + target.height + GAP;
	const above = target.top - bubble.height - GAP;
	const left = isHigh
		? target.left + target.width + GAP
		: target.left + target.width / 2 - bubble.width / 2;
	const fitsBelow = below + bubble.height + GAP <= view.height;
	const top = fitsBelow ? below : above;

	return {
		left: inside(left, bubble.width, view.width),
		top: inside(isHigh ? target.top + 40 : top, bubble.height, view.height)
	};
};
