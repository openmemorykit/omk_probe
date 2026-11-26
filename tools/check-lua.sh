#!/bin/sh
set -eu
cd "$(dirname "$0")/../../.."
docker compose run --rm -T --user root node sh -c '
  set -eu
  apk add --no-cache lua5.4 >/dev/null
  cd probe/omk_probe
  luac5.4 -p omk_probe/fxmanifest.lua omk_probe_b/fxmanifest.lua omk_probe_b/lua/exports.lua omk_probe_c/fxmanifest.lua omk_probe_c/hijack.lua
  echo "Lua : syntaxe correcte"
'
