import { createHashRouter, redirect } from "react-router";
import native from "./native";
import { isSignedIn } from "./auth";
import App from "./containers/App";
import Modal from "./components/Modal";
import Documents from "./containers/Documents";
import Login from "./containers/Login";
import DocumentDetail from "./containers/DocumentDetail";
import Logs from "./containers/Logs";
import Tags from "./containers/Tags";
import Correspondents from "./containers/Correspondents";
import CorrespondentsAdd from "./containers/CorrespondentsAdd";
import TagsAdd from "./containers/TagsAdd";
import Manage from "./containers/Manage";
import Settings from "./containers/Settings";
import Master from "./containers/Master";
import Reminders from "./containers/Reminders";
import RemindersAdd from "./containers/RemindersAdd";

// Whoever is signed in already (a saved sign in after the start) skips the login. This is done in a
// loader: a page that navigates while it is first shown is ignored by the router.
const skipLoginIfSignedIn = () => {
	if (!isSignedIn()) return null;

	native.send("setSize", { width: 1200, height: 750 });
	return redirect("/documents");
};

// The pages of the app. The address is in the hash of the URL (index.html#/documents).
// the router is created when the saved sign in is known (see main.js), it runs the loaders at once
export default () =>
	createHashRouter([
		{
			path: "/",
			Component: Master,
			children: [
				{ index: true, Component: Login, loader: skipLoginIfSignedIn },
				{ path: "login", Component: Login, loader: skipLoginIfSignedIn },
				{
					// the window with the toolbar and the tabs
					Component: App,
					children: [
						{ path: "documents", Component: Documents },
						{ path: "document/:id", Component: DocumentDetail },
						{ path: "logs", Component: Logs },
						{ path: "tags", Component: Tags },
						{ path: "correspondents", Component: Correspondents },
						{ path: "manage", Component: Manage },
						{ path: "settings", Component: Settings },
						{ path: "reminders", Component: Reminders }
					]
				},
				{
					// the content of the modal windows
					path: "modal",
					Component: Modal,
					children: [
						{ path: "correspondents/add", Component: CorrespondentsAdd },
						{ path: "tags/add", Component: TagsAdd },
						{ path: "reminders/add/:doc", Component: RemindersAdd }
					]
				}
			]
		}
	]);
