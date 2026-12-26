#!/bin/bash
# Starts the packaged app for Apple Silicon for a few seconds: it must not quit or crash at the start.
# Needs an Apple Silicon Mac with a display (a GitHub runner has one).
set -euo pipefail

app="build/Paperless-darwin-arm64/Paperless.app"
[ -d "$app" ] || { echo "No $app, nothing to start"; exit 0; }

"$app/Contents/MacOS/Paperless" --user-data-dir="$(mktemp -d)" --use-mock-keychain > /dev/null 2>&1 &
pid=$!
sleep 10

if ! kill -0 "$pid" 2>/dev/null; then
	echo "The packaged app quit or crashed at the start"
	exit 1
fi

kill "$pid"
echo "The packaged app starts"
