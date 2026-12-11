#!/usr/bin/env bash
# Daily backup of the self-hosted Convex deployment (snapshot export). Keeps last 7.
set -euo pipefail
umask 077

BACKUP_DIR="/opt/backups"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
cd /opt/myos/packages/backend

ts=$(date +%Y%m%d-%H%M%S)
TMP_FILE="$BACKUP_DIR/convex-$ts.zip.tmp"
OUT_FILE="$BACKUP_DIR/convex-$ts.zip"

cleanup_on_err() {
  rm -f "$TMP_FILE"
  echo "BACKUP_FAILED: backup aborted at $(date -u +%Y-%m-%dT%H:%M:%SZ)" >&2
  exit 1
}
trap cleanup_on_err ERR

/usr/bin/node /opt/myos/node_modules/convex/bin/main.js export --path "$TMP_FILE"

if [ ! -s "$TMP_FILE" ]; then
  echo "BACKUP_FAILED: exported archive is missing or empty" >&2
  exit 1
fi

mv "$TMP_FILE" "$OUT_FILE"
chmod 600 "$OUT_FILE"
sha256sum "$OUT_FILE" > "${OUT_FILE}.sha256"
chmod 600 "${OUT_FILE}.sha256"
sha256sum -c "${OUT_FILE}.sha256"

ls -1t "$BACKUP_DIR"/convex-*.zip 2>/dev/null | tail -n +8 | xargs -r rm -f
ls -1t "$BACKUP_DIR"/convex-*.zip.sha256 2>/dev/null | tail -n +8 | xargs -r rm -f
echo "backup verified: $OUT_FILE"
