#!/usr/bin/env node
/**
 * Stop Hook
 * - If PreInvocation flagged a VP directive in this turn and store.json has NOT been updated,
 *   asks the agent ONCE (respecting continuationActive) to double-check whether a durable
 *   VP rule should be persisted before ending the turn.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getMemoryDir } from './memory.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  try {
    const event = raw ? JSON.parse(raw) : {};
    // Only check normal completions and never loop when already continuing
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

    const storeFile = path.join(getMemoryDir(), 'store.json');
    const currentMtime = fs.existsSync(storeFile) ? fs.statSync(storeFile).mtimeMs : 0;

    // Clear flag so we never prompt twice for the same turn
    convState.pendingDirective = false;
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf8');

    if (currentMtime > (convState.memoryMtimeBefore || 0)) {
      // Memory was already updated this turn
      console.log(JSON.stringify({}));
      return;
    }

    const pluginRoot = process.env.PLUGIN_ROOT || process.cwd();
    const cliPath = path.join(pluginRoot, 'scripts', 'memory.mjs');
    console.log(
      JSON.stringify({
        decision: 'continue',
        reason: `Before concluding: a potential VP policy/correction was detected earlier in this turn, and institutional memory (${getMemoryDir()}) was not updated. If it represents a durable preference or constraint, persist it now with \`node "${cliPath}" add ...\` and confirm with the Rule ID; otherwise confirm briefly why it was one-off and finish.`,
      })
    );
  } catch {
    console.log(JSON.stringify({}));
  }
});
