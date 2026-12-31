#!/usr/bin/env node
/**
 * Stop Hook (v1.1.0)
 * - Checks BOTH global and project-local store.json mtimes to verify whether a
 *   detected VP directive was persisted before ending the turn.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getMemoryDir, getProjectMemoryDir } from './memory.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  try {
    const event = raw ? JSON.parse(raw) : {};
    if (event.continuationActive || event.terminationReason !== 'NO_TOOL_CALL') {
      console.log(JSON.stringify({}));
      return;
    }

    if (!event.artifactDirectoryPath || !event.conversationId) {
      console.log(JSON.stringify({}));
      return;
    }

    const stateFile = path.join(event.artifactDirectoryPath, 'scratch', '.company_org_hook_state.json');
    if (!fs.existsSync(stateFile)) {
      console.log(JSON.stringify({}));
      return;
    }

    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const convState = state[event.conversationId];
    if (!convState || !convState.pendingDirective) {
      console.log(JSON.stringify({}));
      return;
    }

    const workspaceCwd =
      convState.workspaceCwd ||
      event.cwd ||
      (Array.isArray(event.workspacePaths) ? event.workspacePaths[0] : process.cwd());

    const getMtime = (dir) => {
      if (!dir) return 0;
      const fp = path.join(dir, 'store.json');
      return fs.existsSync(fp) ? fs.statSync(fp).mtimeMs : 0;
    };

    const gMtime = getMtime(getMemoryDir());
    const pMtime = getMtime(getProjectMemoryDir(workspaceCwd));

    // Clear flag so we never prompt twice for the same turn
    convState.pendingDirective = false;
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf8');

    if (
      gMtime > (convState.globalMtimeBefore || 0) ||
      pMtime > (convState.projectMtimeBefore || 0)
    ) {
      console.log(JSON.stringify({}));
      return;
    }

    const pluginRoot = process.env.PLUGIN_ROOT || process.cwd();
    const cliPath = path.join(pluginRoot, 'scripts', 'memory.mjs');
    console.log(
      JSON.stringify({
        decision: 'continue',
        reason: `Before concluding: a potential VP policy/correction was detected earlier in this turn, and neither global nor project institutional memory was updated. If it represents a durable preference or constraint, persist it now with \`node "${cliPath}" add --scope <global|project> --cwd "${workspaceCwd}" ...\` and confirm with the Rule ID; otherwise confirm briefly why it was one-off and finish.`,
      })
    );
  } catch {
    console.log(JSON.stringify({}));
  }
});
