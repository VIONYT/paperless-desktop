import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import bus from "../bus";
import { placeBubble } from "../tour.mjs";
import { t } from "../i18n";

const DONE = "tour.done";

// What is explained: the element (none is the welcome in the middle) and if the user should `act`, then a click
// on it leads on, too. The texts are "tour.<key>" and "tour.<key>.text".
const STEPS = [
	{ key: "welcome", target: null },
	{ key: "sidebar", target: ".sidebar" },
	{ key: "search", target: ".search-bar" },
	{ key: "filter", target: ".list-filters [aria-expanded]", act: true },
	{ key: "view", target: ".list-filters .btn-group", act: true },
	{ key: "upload", target: ".upload-button" },
	{ key: "settings", target: '.toolbar-header a[href$="#/settings"]' }
];

const rectOf = (selector) => {
	const element = selector && document.querySelector(selector);
	if (!element) return null;

	const { left, top, width, height } = element.getBoundingClientRect();
	return { left, top, width, height };
};

// A short tour through the list of documents at the first start. The app can be used meanwhile, the tour waits
// while another page is open. It starts again with bus.trigger("tour.start"). props: { visible }
const Tour = ({ visible }) => {
	const [step, setStep] = useState(() => (localStorage.getItem(DONE) ? null : 0));
	const [rect, setRect] = useState(null);
	const [place, setPlace] = useState(null);
	const bubble = useRef(null);
	const button = useRef(null);

	const current = visible && step !== null ? STEPS[step] : null;
	const isLast = step === STEPS.length - 1;

	const finish = () => {
		localStorage.setItem(DONE, "true");
		setStep(null);
	};
	const next = () => (isLast ? finish() : setStep(step + 1));

	useEffect(() => bus.on("tour.start", () => setStep(0)), []);

	// the element can move, e.g. when the size of the window changes or the filters open
	useEffect(() => {
		if (!current) return;

		const follow = () =>
			setRect((old) => {
				const now = rectOf(current.target);
				return JSON.stringify(old) === JSON.stringify(now) ? old : now;
			});
		follow();
		const interval = window.setInterval(follow, 200);
		return () => window.clearInterval(interval);
	}, [current]);

	useLayoutEffect(() => {
		if (!current) return;

		const { offsetWidth: width, offsetHeight: height } = bubble.current;
		setPlace(
			placeBubble(
				rect,
				{ width, height },
				{ width: window.innerWidth, height: window.innerHeight }
			)
		);
	}, [current, rect]);

	useEffect(() => {
		if (current) button.current.focus();
	}, [current]);

	useEffect(() => {
		if (!current || !current.act) return;

		const onClick = (event) => event.target.closest(current.target) && setStep(step + 1);
		document.addEventListener("click", onClick);
		return () => document.removeEventListener("click", onClick);
	}, [current, step]);

	if (!current) return null;

	return (
		<>
			<div
				className={"tour-spot" + (rect ? "" : " empty")}
				style={rect ? { ...rect } : null}
				aria-hidden="true"
			/>
			<div
				className="tour-bubble"
				role="dialog"
				aria-labelledby="tour-title"
				aria-describedby="tour-text"
				ref={bubble}
				style={place}
				onKeyDown={(e) => e.key === "Escape" && finish()}
			>
				<h4 id="tour-title">{t("tour." + current.key)}</h4>
				<p id="tour-text">{t("tour." + current.key + ".text")}</p>
				{current.act ? <p className="tour-try">{t("tour.try")}</p> : null}
				<div className="tour-buttons">
					<small>{step + 1 + " / " + STEPS.length}</small>
					<span className="selection-spacer" />
					{isLast ? null : (
						<button type="button" className="btn btn-default" onClick={finish}>
							{t("tour.skip")}
						</button>
					)}
					<button type="button" className="btn btn-primary" ref={button} onClick={next}>
						{t(isLast ? "tour.finish" : "tour.next")}
					</button>
				</div>
			</div>
		</>
	);
};

export default Tour;
