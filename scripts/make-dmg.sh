#!/bin/bash
# Packs an app into a disk image (.dmg) with a link to the Applications folder, so it can be dragged there.
# Needs macOS (hdiutil).
#
#   scripts/make-dmg.sh build/Paperless-darwin-arm64/Paperless.app release/Paperless-arm64.dmg
set -euo pipefail

app="$1"
out="$2"
name="$(basename "$app" .app)"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

ditto "$app" "$stage/$name.app"
ln -s /Applications "$stage/Applications"

mkdir -p "$(dirname "$out")"

# hdiutil sometimes fails with "Resource busy" when images are made one after the other, so it is tried again
for attempt in 1 2 3 4 5; do
	rm -f "$out"
	hdiutil create -volname "$name" -srcfolder "$stage" -fs HFS+ -format UDZO -ov "$out" && exit 0
	echo "hdiutil failed (attempt $attempt of 5), trying again in 10 seconds"
	sleep 10
done

exit 1
