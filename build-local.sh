#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
APP="${MUSE_APP:-$HOME/Applications/Muse Infinite.app}"
if [ ! -d "$APP/Contents/Resources/Runtime" ]; then
  echo "请先从私有 Release 安装应用，或设置 MUSE_APP 指向包含 Runtime 的应用。" >&2
  exit 1
fi
APP="$(cd "$(dirname "$APP")" && pwd)/$(basename "$APP")"
STAGE_ROOT="$(mktemp -d "$(dirname "$APP")/.muse-build.XXXXXX")"
STAGE="$STAGE_ROOT/Muse Infinite.app"
BACKUP_ROOT="${MUSE_BACKUP_DIR:-$HOME/Library/Application Support/Muse Infinite/Build Backups}"
mkdir -p "$BACKUP_ROOT"
BACKUP="$BACKUP_ROOT/Muse Infinite-$(date +%Y%m%d-%H%M%S).app"
cleanup() {
  if [ ! -d "$APP" ] && [ -d "$BACKUP" ]; then mv "$BACKUP" "$APP"; fi
  rm -rf "$STAGE_ROOT"
}
trap cleanup EXIT
ditto "$APP" "$STAGE"
export MUSE_APP="$STAGE"
if [ -n "${MUSE_UPSTREAM_ZIP:-}" ]; then python3 scripts/sync-upstream.py; fi
node patch.cjs
node experience.cjs
node library_patch.cjs
node workspace.cjs
node polish.cjs
node reliability.cjs
cp desktop.css web/desktop.css
python3 pool_patch.py
node scripts/verify-build.cjs "$STAGE/Contents/Resources/Runtime/pool/_internal/admin.html"
npm test
ditto web "$STAGE/Contents/Resources/Runtime/web"
cp clean.js "$STAGE/Contents/Resources/clean.js"
cp MuseInfinite.icns "$STAGE/Contents/Resources/MuseInfinite.icns"
cp Info.plist "$STAGE/Contents/Info.plist"
xcrun swiftc -O -target arm64-apple-macos13.5 Main.swift -o "$STAGE/Contents/MacOS/MuseCanvas" -framework Cocoa -framework WebKit
cp MUSE-INFINITE-BUILD.json "$STAGE/Contents/Resources/MUSE-INFINITE-BUILD.json"
cp 使用说明.txt 界面检查记录.txt "$STAGE/Contents/Resources/"
codesign --force --sign - "$STAGE"
codesign --verify --deep --strict "$STAGE"
mv "$APP" "$BACKUP"
mv "$STAGE" "$APP"
echo "Muse Infinite build verified. Previous app preserved at: $BACKUP"
