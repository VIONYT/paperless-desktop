import React from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import createRouter from "./routes";
import { applyTheme } from "./theme";
import { applyLanguage, t } from "./i18n";
import { restoreSignIn } from "./auth";
import bus from "./bus";

// a file that is dropped somewhere else must not be opened by the window
["dragover", "drop"].forEach((name) =>
	window.addEventListener(name, (event) => event.preventDefault())
);

// on a Mac the sidebar is translucent (see "vibrancy" in css/main.css)
if (window.native.platform === "darwin") document.documentElement.classList.add("vibrancy");

// without a network the banner says so, when it is back everything is loaded again
const showOffline = () => bus.trigger("banner", { message: t("common.offline") });
window.addEventListener("offline", showOffline);
window.addEventListener("online", () => {
	bus.trigger("banner", { message: null });
	bus.trigger("retry");
});

applyTheme();
applyLanguage();
// the router starts when it is known whether the user is signed in
restoreSignIn().finally(() =>
	createRoot(document.getElementById("app")).render(<RouterProvider router={createRouter()} />)
);
