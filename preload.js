/* The only door between the app (renderer) and the system. It runs in a sandbox and publishes
 * a few functions as `window.native`, a list of messages that are allowed in both directions. */
const { contextBridge, ipcRenderer } = require("electron");

const SEND = [
	"login",
	"leaveAccount",
	"forgetAccount",
	"setTheme",
	"setBadge",
	"setLanguage",
	"modal",
	"closeModal",
	"setSize",
	"openDevTools",
	"focusWindow",
	"openDocument",
	"download",
	"setContext",
	"contextMenu",
	"tagAdd",
	"reminderAdd",
	"correspondentAdd",
	"watchedResult"
];

const RECEIVE = [
	"navigate",
	"command",
	"contextCommand",
	"closeCurrentTab",
	"openDocument",
	"tagAdded",
	"reminderAdded",
	"correspondentAdded",
	"watchedFile"
];

contextBridge.exposeInMainWorld("native", {
	// "darwin" on a Mac
	platform: process.platform,

	send: (channel, data) => {
		if (SEND.includes(channel)) ipcRenderer.send(channel, data);
	},

	// the callback gets the data of the message, returns the function to unsubscribe
	on: (channel, callback) => {
		if (!RECEIVE.includes(channel)) return () => {};

		const listener = (event, data) => callback(data);
		ipcRenderer.on(channel, listener);

		return () => ipcRenderer.removeListener(channel, listener);
	},

	showError: (title, message) => ipcRenderer.invoke("showError", title, message),

	// resolves to true if the user confirmed
	// resolves to the address of the server if a sign in is saved, otherwise to null
	session: () => ipcRenderer.invoke("session"),

	// the watched folder: action is "get", "choose" or "clear", resolves to the folder or null
	watchFolder: (action) => ipcRenderer.invoke("watchFolder", action),

	// the saved servers: { active, hosts }; useAccount switches to one (resolves to it or null)
	accounts: () => ipcRenderer.invoke("accounts"),
	useAccount: (host) => ipcRenderer.invoke("useAccount", host),

	// a document as a file: action is "quicklook", "share" or "open" (the default app, to print it)
	documentFile: (id, action) => ipcRenderer.invoke("documentFile", { id, action }),

	confirm: (args) => ipcRenderer.invoke("confirm", args),

	// opens the sign in page of the server, resolves to an API token (null if the window is closed)
	oauthLogin: (host) => ipcRenderer.invoke("oauthLogin", host)
});
