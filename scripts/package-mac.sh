#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
APP="${MUSE_APP:-$HOME/Applications/Muse Infinite.app}"
VERSION="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$APP/Contents/Info.plist")"
OUTPUT="${MUSE_OUTPUT_DIR:-$HOME/Downloads}"
mkdir -p "$OUTPUT"
STAGE="$(mktemp -d "${TMPDIR:-/tmp}/muse-package.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT
codesign --verify --deep --strict "$APP"
ditto "$APP" "$STAGE/Muse Infinite.app"
cp 使用说明.txt 界面检查记录.txt "$STAGE/"
ln -s /Applications "$STAGE/Applications"
NAME="Muse-Infinite-$VERSION-mac-arm64.dmg"
if [ -e "$OUTPUT/$NAME" ]; then echo "Output already exists: $OUTPUT/$NAME" >&2; exit 1; fi
hdiutil create -volname "Muse Infinite $VERSION" -srcfolder "$STAGE" -format UDZO -imagekey zlib-level=9 "$OUTPUT/$NAME"
hdiutil verify "$OUTPUT/$NAME"
(cd "$OUTPUT" && shasum -a 256 "$NAME" > "$NAME.sha256")
echo "Verified installer: $OUTPUT/$NAME"
