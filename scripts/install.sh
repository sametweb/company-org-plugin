#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
TARGET_PLUGIN_DIR="${HOME}/.gemini/config/plugins/company-org"
MEMORY_DIR="${COMPANY_ORG_MEMORY_DIR:-${HOME}/.gemini/config/company-org-memory}"

echo "Installing Company Org Hierarchy plugin globally..."
mkdir -p "$(dirname "${TARGET_PLUGIN_DIR}")"
rm -rf "${TARGET_PLUGIN_DIR}"
cp -R "${PLUGIN_ROOT}" "${TARGET_PLUGIN_DIR}"
rm -rf "${TARGET_PLUGIN_DIR}/.git"

# Ensure executable permissions on scripts
chmod +x "${TARGET_PLUGIN_DIR}/scripts/"*.mjs "${TARGET_PLUGIN_DIR}/scripts/install.sh"

# Initialize persistent writable memory outside the plugin directory (survives plugin updates)
node "${TARGET_PLUGIN_DIR}/scripts/memory.mjs" init

echo ""
echo "Installed plugin to:   ${TARGET_PLUGIN_DIR}"
echo "Initialized memory at: ${MEMORY_DIR}"
echo ""
echo "Next steps:"
echo "  1. Start a new Antigravity session (App, CLI, or IDE)."
echo "  2. Select 'delegator' (fast everyday triage) or 'director' (executive feature launches)."
echo "  3. Describe a task — quick fixes go straight to SWE; major features run PM, Legal, UX, Sales"
echo "     and pause for your VP sign-off before SWE writes any code."
