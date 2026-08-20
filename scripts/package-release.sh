#!/usr/bin/env bash
set -euo pipefail

version="$(node -p "require('./package.json').version")"

npm run build
mkdir -p release
rm -f "release/quick-tab-switch-chrome-v${version}.zip"
rm -f "release/quick-tab-switch-firefox-v${version}.zip"
7z a -tzip -mx=9 "release/quick-tab-switch-chrome-v${version}.zip" ./dist/chrome/*
7z a -tzip -mx=9 "release/quick-tab-switch-firefox-v${version}.zip" ./dist/firefox/*
