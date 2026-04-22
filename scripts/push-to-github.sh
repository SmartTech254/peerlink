#!/usr/bin/env bash
# One-time push when HTTPS cached login is the wrong GitHub user.
# 1) GitHub (account that can push to the repo) → Settings → Developer settings
#    → Personal access tokens → Generate: classic, scope: repo
# 2) In this terminal (do not commit the token):
#    export GITHUB_TOKEN=ghp_yourTokenHere
# 3) From repo root:
#    bash scripts/push-to-github.sh
#
# Or: clear Windows saved GitHub password (Credential Manager → remove git:https://github.com)
#     then: git push -u origin main  (sign in as SmartTech254 when prompted)

set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ -z "${GITHUB_TOKEN:-}" ] && [ -z "${GH_TOKEN:-}" ]; then
  echo "Set GITHUB_TOKEN (or GH_TOKEN) to a PAT with repo access for SmartTech254/peerlink, then re-run."
  echo "Example:  export GITHUB_TOKEN=ghp_...."
  exit 1
fi

TK="${GITHUB_TOKEN:-$GH_TOKEN}"
REMOTE="https://${TK}@github.com/SmartTech254/peerlink.git"
git push -u "$REMOTE" main:main
echo "Done. If you use a token URL, next normal git push may still use cache — clear Credential Manager for github.com if needed."
