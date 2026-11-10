#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
APP="${MUSE_APP:-$HOME/Applications/Muse Infinite.app}"
export MUSE_APP="$APP"
if [ ! -d "$APP/Contents/Resources/Runtime" ]; then
  echo "请先从私有 Release 安装应用，或设置 MUSE_APP 指向包含 Runtime 的应用。" >&2
  exit 1
fi
node patch.cjs
node experience.cjs
node library_patch.cjs
node workspace.cjs
node polish.cjs
cp desktop.css web/desktop.css
python3 pool_patch.py
ditto web "$APP/Contents/Resources/Runtime/web"
cp clean.js "$APP/Contents/Resources/clean.js"
cp MuseInfinite.icns "$APP/Contents/Resources/MuseInfinite.icns"
cp Info.plist "$APP/Contents/Info.plist"
xcrun swiftc -O -target arm64-apple-macos13.5 Main.swift -o "$APP/Contents/MacOS/MuseCanvas" -framework Cocoa -framework WebKit
cp MUSE-INFINITE-BUILD.json "$APP/Contents/Resources/MUSE-INFINITE-BUILD.json"
cp 使用说明.txt 界面检查记录.txt "$APP/Contents/Resources/"
codesign --force --sign - "$APP"
codesign --verify --deep --strict "$APP"
echo 'Muse Infinite local build verified.'
