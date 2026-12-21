#!/usr/bin/env bash
# Sequential 20-run benchmark in the pristine logging image, original pipeline.
set -uo pipefail
IMAGE=${IMAGE:-fbdee5b55f65}
CACHE=${CACHE:-/srv/podman/diffmagic/cache}
BASE=${BASE:-/tmp/p009-option1-runs}
PAIRS=${PAIRS:-/tmp/p009-pairs.txt}
INNER=${INNER:-/tmp/p009-inner.sh}
mkdir -p "$BASE"
echo "image=$IMAGE cache=$CACHE base=$BASE started=$(date '+%F %T')"
i=0
while read -r repo after before; do
  [ -n "${repo:-}" ] || continue
  i=$((i+1))
  tag=$(printf '%02d' "$i")
  out="$BASE/${tag}-${repo//\//_}-${after:0:12}"
  mkdir -p "$out"
  echo "[$(date '+%F %T')] $tag $repo $after -> $before start"
  timeout 1200 sudo podman run --rm --network host \
    -e REPO="$repo" -e BEFORE="$before" -e AFTER="$after" \
    -v "$CACHE":/cache/repos \
    -v "$out":/out \
    -v "$INNER":/p009-inner.sh:ro \
    --entrypoint /bin/bash "$IMAGE" /p009-inner.sh
  rc=$?
  echo "[$(date '+%F %T')] $tag $repo $after podman_rc=$rc"
done < "$PAIRS"
echo "ALL_DONE $(date '+%F %T')"
