#!/bin/sh
set -eu
unset CDPATH  # every cd below must go where it says
target="${1:?usage : export-build.sh <dossier du dépôt de déploiement>}"
test -f "$target/.gitlab-ci.yml" || { echo "$target : pas le dépôt de déploiement de la sonde." >&2; exit 1; }
target=$(cd -- "$target" && pwd)
cd "$(dirname "$0")/.."
resources="omk_probe_c omk_probe_b omk_probe"
for built in omk_probe/dist/client.js omk_probe/dist/server.js omk_probe/web/page.js omk_probe_b/dist/client.js omk_probe_b/web/page.js; do
  test -f "$built" || { echo "$built absent : lancer npm run check d'abord." >&2; exit 1; }
done
for resource in $resources; do
  rm -rf "${target:?}/$resource"
  cp -R "$resource" "$target/$resource"
done
git -C "$target" status --short
