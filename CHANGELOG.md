# Changelog

## 0.3.0

### New

- Custom fields: add them to a document, change and remove their values (text, date, yes/no, number, money, choice, link to other documents).
- Filter the list by a custom field, e.g. a date in the next 30 days. The filter is also kept in saved views.
- Suggestions of the server for correspondent, tags, document type, storage path and date, a click takes them over. For documents in the inbox they are there from the start, for the others with the button "Suggest".
- Inbox in the sidebar: the documents with an inbox tag, with their number there and at the icon in the dock. "Done" saves a document and takes it out of the inbox.
- Archive number (ASN) with a button for the next free number. The search finds it with `asn:123`.
- Search: the server completes the words while you type, and every result shows the text around the found words.
- Saved views are kept on the server, so they are the same on every Mac and in the web interface. Views of older versions of the app are moved there at the first start. Views made in the web interface work, also with filters the app does not have.
- Tags are shown as a tree. Where a tag belongs can be changed in the list of tags (paperless-ngx 2.19 and newer).
- Duplicates: a filter above the list (paperless-ngx 3.2 and newer), and a document shows others with the same file (version 3 and newer).
- Edit the pages of a PDF: delete, move and rotate them, or split the document. The result is a new version or new documents.
- Send documents by e-mail (if it is set up on the server), and download the selected ones as ZIP.
- The history of a document: who changed what and when.
- The disk image shows what to do: drag the app onto the folder, and a help for the first start that macOS blocks (in four languages, without the Terminal).
- A short introduction at the first start shows the most important things, it can be started again in the settings.
- What is not saved stays when you switch to another tab, a dot marks the tab. Closing the tab or the app asks first.
- "Done & Next" files a document and opens the next one in the inbox in the same tab, "Done" only files the open one.
- Go to the previous or next document of the list (`⌥⌘←`, `⌥⌘→`), move through the list with the arrow keys, open with Enter, Quick Look with the space bar.
- The PDF has zoom, text that can be selected and copied, and a search (`⌘F`).
- The documents can be shown as a compact list with correspondent, type, date and amount.
- A message tells that a document is saved, and an empty list says why it is empty.

### Fixed

- After saving a document the form showed the old values again, and saving once more would have written them back.
- A save that fails keeps what was typed. If the server does not accept a value, the message says why, e.g. an archive number that is already used.

- Rotating and merging did not work with servers before version 3.
- The sorting shows "Best match" for a search, as it is sorted.

- Saving only sends what you changed, so changes of others at the same document are not overwritten.
- Closing a tab in the background no longer leaves the open one.

### Changed

- Deleting does not ask anymore, it can be undone for a few seconds. The documents go to the trash of the server (servers before version 2.13 have none, there the app still asks).
- The list is where it was when you come back from a document.
- The filters above the list are behind the button "Filter", the active ones are shown and removed with a click.
- The content of a document is further down in the form, below the tags, the date and the custom fields.

## 0.2.5

### Fixed

- Search: scrolling down loads more results of the search, no longer other documents. The search also stays when you come back from a document (the search field shows it), and the filters above the list and in the sidebar narrow it down.
- The list no longer skips a page of documents when you scroll down after coming back from a document.
- Changes of several documents (tags, correspondent, rotate, merge, delete) wait until the server is done, paperless-ngx 3.5 and newer make them in the background. The list no longer shows the old state, and a failed change is reported.
- A new share link is really copied. The app had blocked its own access to the clipboard and said "copied" anyway.

### Changed

- Share links end after 7 days, you can also choose 1 day, 30 days or no end. The links of a document are listed under the form and can be copied and deleted.

## 0.2.4

### Fixed

- The app is signed ad hoc in the build, so macOS on Apple Silicon no longer ends it at the start ("Code Signature Invalid"). The build starts the packaged app once to check this. The command `codesign` is not needed anymore, only `xattr -cr` once.

## 0.2.3

### Fixed

- The buttons of the toolbar no longer jump into a second row and back when the window is made smaller or bigger. They stay in one row, and the window cannot be made narrower than the toolbar needs (840 pixels).

## 0.2.2

### Fixed

- The sign in is still there after quitting the app (`⌘Q`) and starting it again. The saved sign in was loaded, but the login page did not move on to the documents.
- Without access to the keychain (e.g. an unsigned app) the token is kept in a file that only you can read, so the sign in is not lost. With the keychain it stays encrypted.

## 0.2.1

### Changed

- The releases contain disk images (`.dmg`) instead of zip files: open the image and drag the app onto the Applications folder.

## 0.2.0

### New

- Sign in with Single Sign-On (OpenID Connect / OAuth) at the login, if the server offers a provider.
- Document types: filter the list by type and choose the type of a document in the form.
- Sorting of the list (creation date, added, title) and a filter for the creation date.
- Watched folder: documents in a folder (e.g. from a scanner) are uploaded and moved to the subfolder "Uploaded".
- Check for updates at the start and in the app menu, with a link to the download of the new release.
- Management page (`⌘6`): document types, storage paths, custom fields, users and groups (add, edit in place, delete),
  and the list of the tasks of the server. Users and groups need the rights on the server.

- Several servers: every signed in server is saved (token in the keychain) and can be chosen on the login page and in the
  settings, where servers can also be added and forgotten.
- Icon in the menu bar of macOS: show the app, upload, search, and files can be dropped on the icon to upload them.
- Offline: the last list of documents is shown when the server can not be reached, thumbnails are cached for a week.
- Document versions (paperless-ngx with API version 10): show an older version, upload a new one, name versions and delete
  them. Servers without versions do not show the section.
- Storage paths: filter the list and choose the path of a document.
- Saved views: the filters and the sorting of the list can be saved under a name (per server).
- Notes on documents, similar documents and a share link (copied to the clipboard) in the document view.
- Merge and rotate the selected documents.
- Quick Look: the space bar shows the selected document. In the document view: share (macOS share menu) and open in the
  default app to print it.
- The trash of paperless-ngx (2.15 and newer) in the management page: restore or delete for good.
- French and Spanish.
- The release also contains a universal zip (one app for Apple Silicon and Intel).
- An end-to-end test (`npm run test:e2e`) starts the real app against a mock server.

### Fixed

- A missing right (403) no longer signs the user out and removes the saved server, only 401 does. This also protects users
  who may not see custom fields (reminders).

### Changed

- pdf.js is loaded when the first PDF is shown, the app starts with 610 KB of code instead of 1 MB.
- Reading requests are tried again (twice) when the network or the server fails for a moment; without a network a banner says
  so, and everything loads again when the network is back.
- Labels for VoiceOver on the buttons that only have an icon, the toolbar marks the current page.
- Works with the tasks of the current API (version 10: paginated, lower case status, file name and result in
  `input_data` and `result_data`) as well as the old ones, so the upload widget follows the processing again.
- Rotating and merging use their own endpoints (API version 10) and the bulk edit endpoint on older servers.
- Reminders are stored on the server in a date field "Reminder" of the document, so every Mac sees them (one reminder per
  document, due in the morning of the day, no note). Reminders that older versions stored in the app are not moved.

### Security

- The API token is kept encrypted in the keychain of the system (Electron `safeStorage`), no longer in the storage of the app.
  A token of an older version is moved there once.
- Documents that were opened, shared or shown with Quick Look are removed from the temporary folder when the app quits.

## 0.1.0

The first release of the new Paperless Desktop: a native Mac app for paperless-ngx.

### New

- Runs natively on Apple Silicon (arm64) and on Intel (x64), built with Electron 45.
- Works with the API of paperless-ngx: sign in with an API token, documents, tags and correspondents by id,
  upload, search, bulk edit and the log.
- Document list with thumbnails, search, filters by correspondent and tag, and endless scrolling.
- Document view with the PDF (pdf.js) or image, and a form for title, correspondent, content, tags and date.
- Multiple selection (`⌘`/`⇧`-click, check mark) with bulk actions, and a context menu on documents.
- Upload with the + button, drag & drop (with an overlay) or `⌘O`, a widget with progress, speed and the OCR state.
- Tags and correspondents with in-place editing, reminders with notifications, settings and a log view.
- Native menu bar with shortcuts (items that make no sense are disabled), toolbar in the title bar,
  translucent sidebar, Dark Mode, banners with "Try Again" for failed loads.
- English and German, more languages can be added in `locales/`.
- Automatic releases: a pushed version tag builds the app and publishes a GitHub release.

### Security

- Sandboxed window with context isolation and a preload script, web security on, content security policy,
  checked messages, token only sent to the configured server, unused Electron features switched off.
- A confirmation before the password is sent over an unencrypted connection.

### Changed

- Dependencies are up to date and `npm audit` finds no vulnerabilities: React 19, ESLint 10, Prettier 3, husky 9.
  The in-place editing and the endless scrolling of the lists do not need extra packages anymore.
- The reminders of the old version are stored in the app, paperless-ngx has no reminders. They are shown as a list.
- The build uses esbuild instead of gulp, browserify and Babel 5.

### Removed

- The support for the original paperless (before paperless-ngx).
