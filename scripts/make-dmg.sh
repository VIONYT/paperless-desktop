#!/bin/bash
# Packs an app into a disk image (.dmg) with a window that shows what to do: drag the app onto the Applications
# folder, and a help for the first start (see scripts/dmg). Then checks the image. Needs macOS.
#
#   scripts/make-dmg.sh build/Paperless-darwin-arm64/Paperless.app release/Paperless-arm64.dmg
set -euo pipefail

app="$1"
out="$2"
name="$(basename "$app" .app)"
here="$(cd "$(dirname "$0")" && pwd)"
# dmgbuild writes the layout of the window into the image, Finder does not have to run for it
tools="${TMPDIR:-/tmp}/paperless-dmgbuild"
[ -x "$tools/bin/dmgbuild" ] || { python3 -m venv "$tools" && "$tools/bin/pip" install --quiet dmgbuild==2.0.0; }

mkdir -p "$(dirname "$out")"

# hdiutil sometimes fails with "Resource busy" when images are made one after the other, so it is tried again
for attempt in 1 2 3 4 5; do
	rm -f "$out"
	"$tools/bin/dmgbuild" -s "$here/dmg/settings.py" -D app="$app" -D here="$here/dmg" "$name" "$out" && break
	[ "$attempt" -lt 5 ] || exit 1
	echo "dmgbuild failed (attempt $attempt of 5), trying again in 10 seconds"
	sleep 10
done

mount="$(mktemp -d)"
hdiutil attach -nobrowse -readonly -mountpoint "$mount" "$out" > /dev/null
trap 'hdiutil detach -force "$mount" > /dev/null' EXIT
codesign --verify --deep --strict "$mount/$name.app"
[ "$(readlink "$mount/Applications")" = "/Applications" ]
[ -f "$mount/.DS_Store" ] && [ -f "$mount/.background.tiff" ] && [ -f "$mount/Hilfe - Help.html" ]
echo "created and checked: $out"
