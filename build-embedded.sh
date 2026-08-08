#!/usr/bin/env bash
# LOCAL DEV PREVIEW ONLY: build the RaamCode docs and drop the bundle into
# workspace-ui/public/raamcode/docs so the Vite dev server serves them at
# /raamcode/docs (see the serve-raamcode-docs plugin in workspace-ui/vite.config.ts).
# The output is gitignored — production builds the docs INSIDE the frontend
# image (workspace-ui/Dockerfile docs-build stage); nothing here ships.
# For docs authoring, prefer the standalone dev server: `bun run dev`.
set -euo pipefail
cd "$(dirname "$0")"
bun run build
DEST=../workspace-ui/public/raamcode/docs
rm -rf "$DEST" && mkdir -p "$DEST"
cp -R .vitepress/dist/. "$DEST/"
find "$DEST" -name "*.map" -delete
echo "→ embedded docs preview rebuilt into $DEST (gitignored)"
