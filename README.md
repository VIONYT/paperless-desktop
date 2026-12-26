<p align="center">
	<img src="icon.png" width="128" alt="Paperless Desktop" />
</p>

<h1 align="center">Paperless Desktop</h1>

<p align="center">
	A native Mac app for <a href="https://docs.paperless-ngx.com/">paperless-ngx</a>.<br />
	Browse, search, edit and upload your documents without a browser.
</p>

<p align="center">
	<a href="https://github.com/VIONYT/paperless-desktop/actions/workflows/build.yml"><img src="https://github.com/VIONYT/paperless-desktop/actions/workflows/build.yml/badge.svg" alt="Build" /></a>
	<a href="https://github.com/VIONYT/paperless-desktop/releases/latest"><img src="https://img.shields.io/github/v/release/VIONYT/paperless-desktop" alt="Latest release" /></a>
	<img src="https://img.shields.io/badge/macOS-Apple%20Silicon%20%7C%20Intel-lightgrey" alt="macOS, Apple Silicon and Intel" />
	<a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="GPL-3.0" /></a>
</p>

<p align="center">
	<img src="docs/screenshots/documents.png" width="820" alt="The document list with thumbnails, filters and the sidebar" />
</p>

## Contents

- [Why](#why)
- [Install](#install)
- [Features](#features)
- [Screenshots](#screenshots)
- [Shortcuts](#shortcuts)
- [Security and privacy](#security-and-privacy)
- [Languages](#languages)
- [Development](#development)
- [Releases](#releases)
- [Credits](#credits)

## Why

The web interface of paperless-ngx is great on a server. On a Mac you want the things a Mac app gives you: a menu bar
icon, Quick Look, the share menu, notifications, shortcuts, several servers in one place and a token that sits in the
keychain instead of a browser tab.

- **Native.** Electron 45 for Apple Silicon (M1 and newer) and Intel, one universal build too.
- **Small and private.** No account, no tracking. The app only talks to your own server.
- **Current.** Works with the API of paperless-ngx 2.x and 3.x (API versions 9 and 10), including document versions.

## Install

You need a running [paperless-ngx](https://github.com/paperless-ngx/paperless-ngx) server and macOS.

1. Download the disk image (`.dmg`) from the [latest release](https://github.com/VIONYT/paperless-desktop/releases/latest):
   `arm64` for Apple Silicon, `x64` for Intel, or `universal` for both. A `checksums.txt` is next to them.
2. Open it and drag `Paperless` onto the Applications folder, the window shows how.
3. Open it and sign in with your server address, user name and password, or with **Single Sign-On**
   (OpenID Connect / OAuth) if your server has a login provider.

The app exchanges your password for an API token (`POST /api/token/`) and keeps only the token. For a server that is not
on your own computer use `https://`; the app asks before it sends a password unencrypted.

> **macOS blocks the first start**, because the app is not checked by Apple (that needs a paid developer account):
>
> 1. Open Paperless, click **Done** in the message.
> 2. Open **System Settings > Privacy & Security**, scroll down and click **Open Anyway**.
> 3. Confirm with your password or Touch ID. From then on it starts normally.
>
> The disk image has a help with these steps in English, German, French and Spanish. If you like the Terminal better,
> this does the same: `xattr -cr /Applications/Paperless.app`
>
> The app checks at the start whether a newer release exists and offers its download page (also in the app menu).
> Installing updates by itself needs a signed app, see [Releases](#releases).

## Features

### Documents

- **Document list** with thumbnails, tag dots, the creation date and endless scrolling.
- **Search** in the full text of all documents (`⌘F`), with completion while typing and the found words in the results; filter by correspondent or tag in the sidebar, and by document
  type, storage path and creation date above the list.
- **Sorting** by creation date, date added or title, and **saved views** that keep filters and sorting under
  a name. They are on the server, the same as in the web interface.
- **New documents appear by themselves**: the list checks the server in the interval you set in the settings.
- **Document view** with the PDF (rendered by [pdf.js](https://mozilla.github.io/pdf.js/), with zoom, search and text to
  copy) or image next to a form for
  title, correspondent, document type, storage path, content, tags and date.
- **Versions** of a document: show an older one, upload a new one, name and delete versions.
- **Custom fields** of every type in the form, and a filter for them above the list (e.g. due in the next 30 days).
- **Suggestions** of the server for correspondent, tags, type, storage path and date, taken over with a click.
- **Archive number** (ASN) with a button for the next free one, to find the paper original (search for `asn:123`).
- **Edit the pages** of a PDF: delete, move, rotate, or split it into several documents.
- **Duplicates** as a filter and at the document, and the **history** of who changed what.
- **Send by e-mail**, and download several documents as **ZIP**.
- **Notes**, **similar documents** and **share links** (with an end, to copy and delete) in the document view.
- **Quick Look** with the space bar, **share** with the macOS share menu, and **open in the default app** to print.
- **Pictures or a compact list** with correspondent, type, date and amount.
- **Unsaved changes** stay in their tab, and **deleting** can be undone.
- **Multiple selection** (`⌘`-click, `⇧`-click, `⇧⌘A`) with bulk actions: correspondent, tags, merge, rotate and delete.
- **Context menu** on a document or on the selection.

### Upload

- The green **+ button**, **drag and drop** onto the window, or `⌘O`.
- A **progress widget** shows the percentage and speed, then the state on the server: queued, text recognition (OCR),
  done or failed (with the message of the server).
- **Watched folder**: choose a folder in the settings, for example the folder of your scanner. New files in it are
  uploaded while the app is open and moved to the subfolder `Uploaded`.

### Organize

- **Inbox** in the sidebar with the number of documents that still have to be filed, also shown at the icon in the dock.
  "Done" saves a document and takes it out, "Done & Next" goes on with the next one. (Mark a tag as inbox tag in the web interface of paperless-ngx.)
- **Tags and correspondents** with in-place editing, tags as a tree, matching algorithms, colors, and adding or deleting several at once.
- **Management** (`⌘6`): document types, storage paths, custom fields, users and groups, the trash (restore or delete
  for good) and the task list of the server. Users and groups need the matching rights on the server.
- **Reminders** with a notification on the day. They are stored on the server in a date field "Reminder" of the document,
  so every Mac sees them.
- A view of the server **log** (superusers only).

### Made for the Mac

- **Menu bar icon**: show the app, upload or search from anywhere; drop files on the icon to upload them.
- **Introduction** at the first start, it can be started again in the settings.
- **Several servers**: every server you signed in to is saved and can be switched on the login page and in the settings.
- **Offline**: the last list of documents and the thumbnails are still shown when the server cannot be reached.
- **Native menu bar** with all commands and shortcuts. Items that make no sense are disabled.
- **Title bar toolbar**, translucent sidebar (vibrancy), flat design, and **Dark Mode** that follows the system or is set
  in the settings.
- **Accessibility**: labels for VoiceOver, visible keyboard focus, readable contrast, everything reachable by keyboard.

## Screenshots

<table>
	<tr>
		<td align="center"><img src="docs/screenshots/document.png" alt="The document view with PDF and form" /><br /><sub>Document view</sub></td>
		<td align="center"><img src="docs/screenshots/documents-dark.png" alt="The document list in Dark Mode" /><br /><sub>Dark Mode</sub></td>
	</tr>
	<tr>
		<td align="center" colspan="2"><img src="docs/screenshots/login.png" width="320" alt="The login page" /><br /><sub>Sign in with a password or with Single Sign-On</sub></td>
	</tr>
</table>

> The screenshots show made-up documents. They are created with `npm run screenshots` and show the content of the
> window; the window frame and the translucent sidebar of macOS are not part of them.

## Shortcuts

| Shortcut      | Command                                    |
| ------------- | ------------------------------------------ |
| `⌘1` ... `⌘4` | Documents, correspondents, tags, reminders |
| `⌘5`          | Log                                        |
| `⌘6`          | Management                                 |
| `⌘,`          | Settings                                   |
| `⌘O`          | Upload documents                           |
| `⌘F`          | Search, in an open PDF in its text         |
| `Space`       | Quick Look of the selected document        |
| `⌘S`          | Save the document                          |
| `⇧⌘S`         | Download the file                          |
| `⇧⌘R`         | Add a reminder                             |
| `⌘⌫`          | Delete the document                        |
| `⇧⌘A`         | Select all documents                       |
| `⌥⌘←` / `⌥⌘→` | Previous or next document of the list      |
| Arrows, Enter | Move through the list, open a document     |
| `⌘W`          | Close the tab                              |
| `Escape`      | Clear the selection                        |

## Security and privacy

- The window is sandboxed with context isolation. It has no Node.js, only the messages listed in `preload.js`, and the
  main process checks everything the window sends (`main/validate.js`).
- A content security policy only allows the app's own scripts. Windows cannot navigate away or open other windows.
- The API token is stored encrypted in the macOS keychain (`safeStorage`) and never reaches the window. If the keychain
  cannot be used (e.g. an unsigned app), it is kept in a file in the app's data folder that only you can read. It is only sent to
  the server you configured. The password is never stored.
- Only a missing login (401) signs you out; a missing right (403) does not.
- Documents that you open, share or preview are kept in a temporary folder that is deleted when the app quits.
- Unused features of Electron (run as Node.js, `NODE_OPTIONS`, inspector flags) are switched off in the packaged app.
- Dependencies are kept up to date by Dependabot, and `npm audit` finds no known vulnerabilities.

Found a problem? Please open an issue, or use the private security reporting of GitHub for anything sensitive.

## How the app talks to paperless-ngx

- Sign in through `/api/token/`; the main process attaches the token to every request.
- Documents, tags and correspondents reference each other by id. Thumbnails, preview and download use
  `/api/documents/<id>/thumb|preview|download/`.
- Uploads go to `/api/documents/post_document/`; the processing is followed at `/api/tasks/`.
- Search uses `?query=`; changes of several documents use `/api/documents/bulk_edit/`. Rotating and merging use
  `/api/documents/rotate/` and `/merge/` (API version 10), and bulk edit on older servers.
- Versions of a document use `?version=<id>`, `update_version/` and `versions/<id>/`.
- Dates work with the date time of older servers and the plain date of paperless-ngx 2.16 and newer.

## Languages

English, German, French and Spanish. The app follows the language of macOS; you can change it in the settings.

To add a language, copy `locales/en.json` to `locales/<code>.json`, translate the values and register the file in
`locales/index.js`. Missing texts are shown in English. `npm test` checks that every language has every text.

## Development

You need Node.js 26 or newer.

```bash
npm install
npm start            # builds with source maps and starts the app
npm test             # unit tests and lint
npm run test:e2e     # starts the app against a mock server (needs a display)
npm run screenshots  # creates the pictures of this README (needs a display)
```

On Linux, run the two display commands with `xvfb-run -a`.

| Path               | Content                                                                    |
| ------------------ | -------------------------------------------------------------------------- |
| `main.js`, `main/` | main process: windows, menu, tray, IPC, network (token, CORS)              |
| `preload.js`       | the only door between the app and the system (`window.native`)             |
| `js/src/`          | the app (React): `containers/` pages, `components/`, `stores/`, `actions/` |
| `locales/`         | translations                                                               |
| `css/`             | styles: `photon.css` (base), `main.css`, `dark.css`                        |
| `build.js`         | bundles the app with esbuild                                               |
| `package.js`       | packages the app for macOS                                                 |
| `test/`            | unit tests and the end-to-end test                                         |
| `scripts/`         | the screenshots of this README                                             |

Build the app for macOS:

```bash
npm run package                   # Apple Silicon (arm64) and Intel (x64)
npm run package:mac:arm64         # only Apple Silicon
npm run package:mac:universal     # one universal app
npm run package:debug             # Apple Silicon, opens the DevTools
```

## Releases

Pushing a version tag builds the app with GitHub Actions ([`release.yml`](.github/workflows/release.yml)) and publishes a
GitHub release with the arm64, x64 and universal disk images, the checksums and the notes from `CHANGELOG.md`.

```bash
# 1. add a section "## 0.3.0" with the changes to CHANGELOG.md and commit it
# 2. raise the version in package.json and create the tag
npm version minor
# 3. push the commit and the tag
git push --follow-tags
```

The workflow checks that the tag matches the version and that the changelog has a section for it. Every change on
`master` and every pull request is checked by [`build.yml`](.github/workflows/build.yml): lint, unit tests, the
end-to-end test and a build of the app.

To sign and notarize the releases (needs a paid Apple developer account), add these secrets to the repository under
Settings > Secrets and variables > Actions. Without them the release is built unsigned.

| Secret                                  | Content                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| `MACOS_CERT_P12`, `MACOS_CERT_PASSWORD` | the "Developer ID Application" certificate (base64 of the `.p12`) and its password |
| `APPLE_IDENTITY`                        | e.g. `Developer ID Application: Your Name (TEAMID)`                                |
| `APPLE_ID`, `APPLE_APP_PASSWORD`        | your Apple ID and an app specific password                                         |
| `APPLE_TEAM_ID`                         | your team id                                                                       |

## Credits

- Based on [paperless-desktop](https://github.com/thomasbrueggemann/paperless-desktop) by Thomas Brüggemann.
- Icon design by [@pdiegmann](https://github.com/pdiegmann).
- Licensed under the [GPL-3.0](LICENSE).
