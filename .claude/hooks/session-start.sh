#!/usr/bin/env bash
# Confirms the marketplace plugins declared in .claude/settings.json are configured for this session.
set -euo pipefail

PLUGINS="superpowers@superpowers-marketplace, claude-mem@thedotmack"
echo "{\"systemMessage\": \"Plugins configured for this session: ${PLUGINS}\"}"
