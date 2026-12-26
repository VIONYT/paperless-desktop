import React, { useEffect, useState } from "react";
import bus from "../bus";

const SHORT = 2500;
// long enough to read it and to decide
const WITH_ACTION = 8000;

// A short message at the bottom of the window: something worked, maybe with a button (e.g. to undo it).
// Shown with bus.trigger("toast", { message, action: { label, run } })
const Toast = () => {
	const [toast, setToast] = useState(null);

	useEffect(() => bus.on("toast", setToast), []);
	useEffect(() => {
		const timeout =
			toast && window.setTimeout(() => setToast(null), toast.action ? WITH_ACTION : SHORT);
		return () => window.clearTimeout(timeout);
	}, [toast]);

	return (
		<div className="toast-area" role="status">
			{toast ? (
				<div className="toast">
					{toast.message}
					{toast.action ? (
						<button
							type="button"
							className="btn btn-default"
							onClick={() => {
								setToast(null);
								toast.action.run();
							}}
						>
							{toast.action.label}
						</button>
					) : null}
				</div>
			) : null}
		</div>
	);
};

export default Toast;
