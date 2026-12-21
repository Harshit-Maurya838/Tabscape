#!/bin/sh
# Builds the Chrome Web Store package: the same files as a GitHub release, minus the self-updater.
# The store doesn't allow extensions that replace their own code; it updates store installs itself.
# Usage: scripts/store-zip.sh [git ref, default HEAD]  ->  Tabscape-store-<version>.zip
set -e
cd "$(dirname "$0")/.."
ref=${1:-HEAD}
v=$(git show "$ref:manifest.json" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).version))")
out="Tabscape-store-$v.zip"
rm -f "$out"
git archive --format=zip -o "$out" "$ref"
zip -q -d "$out" js/updater.js js/unzip.js
# Only the updater downloads from githubusercontent.com: don't ask store users for that permission.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git show "$ref:manifest.json" | grep -v 'githubusercontent' > "$tmp/manifest.json"
node -e "JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'))" "$tmp/manifest.json"
zip -q -j "$out" "$tmp/manifest.json"
unzip -l "$out" | grep -q ' manifest.json$'
if unzip -l "$out" | grep -q 'js/updater.js\|js/unzip.js'; then echo "updater still in $out" >&2; exit 1; fi
echo "$out"
