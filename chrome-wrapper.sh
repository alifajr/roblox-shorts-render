#!/bin/bash
# Chrome wrapper for Remotion renders on headless CI runners.
# Finds the Chrome Headless Shell binary that Remotion downloaded and runs it
# with the flags that enable software WebGL (SwiftShader). Without
# --enable-unsafe-swiftshader, recent Chrome Headless Shell builds refuse to
# create a WebGL context (GL_VENDOR/GL_RENDERER = Disabled), which makes
# three.js scenes fail at frame 0 with "Error creating WebGL context".
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
BIN=""
for candidate in \
  "$ROOT"/node_modules/.remotion/chrome-headless-shell/linux64/chrome-headless-shell-linux64/chrome-headless-shell \
  "$ROOT"/node_modules/.remotion/chrome-headless-shell/*/chrome-headless-shell-linux64/chrome-headless-shell; do
  if [ -x "$candidate" ]; then
    BIN="$candidate"
    break
  fi
done
if [ -z "$BIN" ]; then
  BIN="$(find "$ROOT/node_modules/.remotion" -name 'chrome-headless-shell' -type f 2>/dev/null | head -n 1)"
fi
if [ -z "$BIN" ]; then
  echo "chrome-wrapper: chrome-headless-shell binary not found under node_modules/.remotion" >&2
  exit 1
fi
exec "$BIN" --enable-unsafe-swiftshader --use-angle=swiftshader --disable-gpu-sandbox --no-sandbox "$@"
