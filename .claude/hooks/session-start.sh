#!/usr/bin/env bash
# Declaring a marketplace/plugin in .claude/settings.json only registers intent;
# a fresh container (e.g. a new Claude Code on the web session) has never fetched
# the marketplace or installed the plugin, so its skills/commands are "unknown"
# until this runs. This makes that fetch+install idempotent and non-interactive
# so it self-heals on every session start instead of only printing a status line.
set -uo pipefail

ensure_plugin() {
  local marketplace_repo="$1" plugin_id="$2"
  claude plugin marketplace add "$marketplace_repo" >/dev/null 2>&1
  claude plugin install "$plugin_id" --scope project -y >/dev/null 2>&1
}

ensure_plugin "obra/superpowers-marketplace" "superpowers@superpowers-marketplace"
ensure_plugin "thedotmack/claude-mem" "claude-mem@thedotmack"

INSTALLED="$(claude plugin list 2>/dev/null | grep -oE '[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+' | paste -sd ', ' -)"
echo "{\"systemMessage\": \"Plugins ensured for this session: ${INSTALLED:-none available (marketplace fetch failed, check network)}\"}"
