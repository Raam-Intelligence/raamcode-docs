#!/usr/bin/env bash
# Sync the public GitHub docs mirror (Raam-Intelligence/raamcode-docs) from the
# monorepo's raamcode-docs/ — the ONLY sanctioned way content reaches GitHub.
#
# Direction is strictly monorepo → mirror. The mirror is a publish target, not a
# fork: PRs opened against it are ported into the monorepo BY HAND and land here
# on the next sync (2026-08-08 hardening campaign — the mirror had drifted six
# weeks and taught an indicator that does not exist).
#
# Manual, per docs release. No cron. Usage:
#   scripts/sync-github-mirror.sh <path-to-mirror-clone> [--push]
#
# Without --push it rsyncs + commits locally and prints the diff summary, so the
# publish itself stays a deliberate second step.
set -euo pipefail

MIRROR="${1:?usage: sync-github-mirror.sh <path-to-mirror-clone> [--push]}"
PUSH="${2:-}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"          # raamcode-docs/
MONO_SHA="$(git -C "$HERE" rev-parse --short=12 HEAD)"

[ -d "$MIRROR/.git" ] || { echo "not a git clone: $MIRROR" >&2; exit 1; }

# Refuse to sync from a dirty docs tree — the stamp must name a real commit.
if ! git -C "$HERE" diff --quiet -- .; then
  echo "raamcode-docs/ has uncommitted changes — commit first so the stamp is honest" >&2
  exit 1
fi

# Excludes: VCS + deps, and the mirror-side files the monorepo does not carry —
# LICENSE (deleting it would strip the public license) and .github/ (the
# mirror's Pages deploy workflow; deleting it would silently kill the public
# site on the next push).
RSYNC_EXCLUDES=(--exclude .git --exclude node_modules --exclude LICENSE --exclude .github)

rsync -a --delete "${RSYNC_EXCLUDES[@]}" "$HERE/" "$MIRROR/"

if git -C "$MIRROR" status --porcelain | grep -q .; then
  git -C "$MIRROR" add -A
  git -C "$MIRROR" commit -m "sync: raamtrade monorepo raamcode-docs @ ${MONO_SHA}"
  echo "committed: sync @ ${MONO_SHA}"
else
  echo "mirror already up to date with ${MONO_SHA}"
fi

# Verification the sync CAN be trusted: content-identical minus excludes.
if diff -r "$HERE" "$MIRROR" -x .git -x node_modules -x LICENSE -x .github >/dev/null; then
  echo "verify: diff -r clean"
else
  echo "verify FAILED: mirror differs from source after sync" >&2
  exit 1
fi

if [ "$PUSH" = "--push" ]; then
  git -C "$MIRROR" push origin HEAD
  echo "pushed to GitHub"
else
  echo "not pushed (pass --push to publish)"
fi
