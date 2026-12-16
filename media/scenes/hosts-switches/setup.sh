#!/usr/bin/env bash
# buildbox, a linked machine with tuios and its daemon, on one sshd in the
# container.
source "$MEDIA/lib/sshd.sh"
mkdir -p "$remote/.local/bin"
cp "$(command -v tuios)" "$remote/.local/bin/tuios"
timeout 20 ssh -n buildbox '~/.local/bin/tuios daemon start </dev/null >/dev/null 2>&1' || true
