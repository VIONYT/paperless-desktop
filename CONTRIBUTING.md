# Contributing

Thanks for helping. Small, focused pull requests are the easiest to review.

## Set up

You need Node.js 22.22 or newer.

```bash
npm install
npm start        # builds and starts the app
npm test         # unit tests and lint
npm run test:e2e # starts the app against a mock server (needs a display; on Linux use xvfb-run -a)
```

## Rules

- Code is formatted by Prettier and checked by ESLint (`npm test` runs the lint). A hook formats files on commit.
- New logic gets a test in `test/`. The main process is tested with a fake `electron` (see `test/main.test.js`).
- Every text the user sees goes into all files of `locales/`; `npm test` checks that none is missing.
- The window never gets more rights than it needs: new messages to the main process go through `preload.js` and are
  checked in `main/validate.js`.
- Write user visible changes into `CHANGELOG.md` under the next version.
- No tokens, passwords or private documents in code, tests, logs or screenshots.

## Pull requests

Open the pull request against `master` and fill in the template. The build must be green: lint, unit tests, the
end-to-end test and a build of the app for macOS.
