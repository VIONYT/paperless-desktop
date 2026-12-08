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
rm -f "$out"
hdiutil create -volname "$name" -srcfolder "$stage" -fs HFS+ -format UDZO -ov "$out"
