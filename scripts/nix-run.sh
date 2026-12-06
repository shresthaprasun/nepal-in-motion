#!/usr/bin/env bash
set -euo pipefail

# Ensure standard Nix profile directories are on PATH (handles non-login /bin/sh subshells on macOS/Linux)
export PATH="/nix/var/nix/profiles/default/bin:${HOME}/.nix-profile/bin:/run/current-system/sw/bin:${PATH}"

if ! command -v nix >/dev/null 2>&1; then
  echo "Error: 'nix' was not found on PATH." >&2
  echo "Install Nix (https://nixos.org/download/) or source /nix/var/nix/profiles/default/etc/profile.d/nix-daemon.sh." >&2
  exit 127
fi

if [[ $# -lt 1 ]]; then
  echo "Usage: scripts/nix-run.sh <flake-app> [args...]" >&2
  echo "Example: scripts/nix-run.sh docker-dev" >&2
  exit 1
fi

APP="$1"
shift

exec nix --extra-experimental-features "nix-command flakes" run ".#${APP}" -- "$@"
