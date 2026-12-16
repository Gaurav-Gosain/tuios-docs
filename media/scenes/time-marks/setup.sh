#!/usr/bin/env bash
source "$MEDIA/lib/project.sh"
# Two project scripts: a test run that passes and a deploy check that fails.
cat >check.sh <<'EOF'
#!/usr/bin/env bash
sleep 1.2
echo "ok   example.com/notes/internal/store  1.204s"
sleep 1.1
echo "ok   example.com/notes/cmd/api         0.912s"
EOF
cat >deploy.sh <<'EOF'
#!/usr/bin/env bash
sleep 0.4
echo "deploy: the staging host is not in hosts.toml" >&2
exit 1
EOF
chmod +x check.sh deploy.sh
# A stand-in for Claude Code. It reports a turn to tuios as the hooks do:
# working when the turn starts, done when it ends.
mkdir -p bin
cat >bin/claude <<'EOF'
#!/usr/bin/env bash
acc=$'\e[38;5;173m' bold=$'\e[1m' grn=$'\e[32m' off=$'\e[0m'
printf '%s* Claude Code%s\n' "$acc$bold" "$off"
printf '%s>%s Make the deploy check name the missing host\n' "$bold" "$off"
tuios set-agent-state working --harness claude-code >/dev/null 2>&1
sleep 2
printf '  %sRead%s deploy.sh\n' "$grn" "$off"
sleep 2
printf '  %sEdit%s deploy.sh\n' "$grn" "$off"
sleep 2
printf '  The check now names the host and the file to add it to.\n'
tuios set-agent-state done --harness claude-code -m 'The check names the host.' >/dev/null 2>&1
# Claude Code stays open after a turn and waits for the next prompt.
exec sleep 100000
EOF
chmod +x bin/claude
mkdir -p ~/.claude && tuios integration install claude-code --no-skill >/dev/null
