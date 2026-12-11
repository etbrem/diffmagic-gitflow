#!/usr/bin/env bash
# Pin and refresh vendored browser libraries for the report viewer (offline Docker image).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VER="${HIGHLIGHTJS_VERSION:-11.10.0}"
DEST="$ROOT/app/vendor/highlight.js"
mkdir -p "$DEST"
base="https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@${VER}"
for file in highlight.min.js languages/java.min.js styles/github.min.css styles/github-dark.min.css; do
  curl -fsSL "$base/${file}" -o "$DEST/$(basename "$file")"
done
printf '%s\n' "$VER" >"$DEST/VERSION"
wc -c "$DEST"/* | tee "$DEST/SIZES.txt"