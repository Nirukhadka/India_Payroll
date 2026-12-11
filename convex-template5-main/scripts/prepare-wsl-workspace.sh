#!/usr/bin/env bash
set -e

SOURCE_DIR="/mnt/c/Users/nirma/Downloads/Indian_payroll_system/convex-template5-main"
TARGET_DIR="$HOME/projects/indiapay"

echo "=== Preparing Linux Workspace ==="
mkdir -p "$HOME/projects"

# Sync source repository to Linux filesystem (excluding heavy node_modules/.cache, .git/objects if unnecessary, but keeping git metadata)
rsync -a --delete \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude '.open-next' \
  --exclude '.wrangler' \
  --exclude 'apps/app/.next' \
  --exclude 'apps/app/.open-next' \
  --exclude 'apps/web/.next' \
  --exclude 'apps/web/out' \
  "$SOURCE_DIR/" "$TARGET_DIR/"

echo "Sync complete to $TARGET_DIR"

cd "$TARGET_DIR"
echo "=== Git Status in Linux Workspace ==="
git status --short
echo "=== Git Log (HEAD) ==="
git log -n 3 --oneline
