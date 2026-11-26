#!/bin/sh
set -eu
unset CDPATH
repo=$(cd -- "$(dirname -- "$0")/.." && pwd)
docker run --rm --user root -v "$repo":/w -w /w node:22-alpine sh -c '
  set -eu
  apk add --no-cache lua5.4 >/dev/null
  luac5.4 -p omk_probe/fxmanifest.lua omk_probe_b/fxmanifest.lua omk_probe_b/lua/exports.lua omk_probe_c/fxmanifest.lua omk_probe_c/hijack.lua
  echo "Lua : syntaxe correcte"
'
