#!/bin/bash
# Signs the packaged apps in build/ and checks the signature. Needs macOS (codesign).
#
# package.js switches off features of Electron, that changes the Electron binary and breaks its
# signature. Apple Silicon kills an app with a broken signature at the start ("Code Signature
# Invalid"), so an app without a Developer ID is signed ad hoc ("-"). With APPLE_IDENTITY set,
# package.js signs the app itself and it is only checked here.
set -euo pipefail

for app in build/Paperless-darwin-*/Paperless.app; do
	if [ -z "${APPLE_IDENTITY:-}" ]; then
		codesign --force --deep --sign - "$app"
	fi
	codesign --verify --deep --strict --verbose=2 "$app"
done
