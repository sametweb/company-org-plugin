#!/usr/bin/env node
/**
 * PreInvocation Hook (v1.1.0)
 * - Gated strictly on invocationNum === 0 (once per user message).
 * - Detects VP directives/corrections and undo commands (including P-* project rule IDs).
 * - Tracks mtimes of BOTH global and project-local store.json files for Stop hook verification.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getMemoryDir, getProjectMemoryDir } from './memory.mjs';

const UNDO_RE = /\b(undo|revert|forget|remove)\s+(the\s+)?(last\s+rule|last\s+policy|rule\s+(?:p-)?[a-z]{1,4}-\d+|(?:p-)?[a-z]{1,4}-\d+)\b/i;

const DIRECTIVE_PATTERNS = [
  /\b(never|don'?t\s+ever|do\s+not\s+ever|stop\s+doing|stop\s+using)\b/i,
  /\b(from\s+now\s+on|going\s+forward|in\s+the\s+future|remember\s+(that|to|not))\b/i,
  /\b(always\s+(use|include|ask|check|require|avoid|prefer|write|add|keep))\b/i,
  /\b(we\s+never|we\s+don'?t\s+want|make\s+sure\s+you\s+(always|never))\b/i,
  /\b(ban|forbid|prohibit)\b/i,
];

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  try {
    const event = raw ? JSON.parse(raw) : {};
    if (event.invocationNum !== 0) {
      console.log(JSON.stringify({}));
      return;
    }

    const input = String(event.lastUserInput || '').trim();
    if (!input) {
      console.log(JSON.stringify({}));
      return;
    }

    const workspaceCwd = event.cwd || (Array.isArray(event.workspacePaths) ? event.workspacePaths[0] : process.cwd());
    const globalMemDir = getMemoryDir();
    const projectMemDir = getProjectMemoryDir(workspaceCwd);
    const pluginRoot = process.env.PLUGIN_ROOT || process.cwd();
    const cliPath = path.join(pluginRoot, 'scripts', 'memory.mjs');

    const getMtime = (dir) => {
      if (!dir) return 0;
      const fp = path.join(dir, 'store.json');
      return fs.existsSync(fp) ? fs.statSync(fp).mtimeMs : 0;
    };

    const markPendingDirective = (flag) => {
      if (!event.artifactDirectoryPath || !event.conversationId) return;
      try {
        const scratchDir = path.join(event.artifactDirectoryPath, 'scratch');
        fs.mkdirSync(scratchDir, { recursive: true });
        const stateFile = path.join(scratchDir, '.company_org_hook_state.json');
        let state = {};
        if (fs.existsSync(stateFile)) {
          state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        }
        state[event.conversationId] = {
          pendingDirective: flag,
          detectedAt: new Date().toISOString(),
          workspaceCwd,
          globalMtimeBefore: getMtime(globalMemDir),
          projectMtimeBefore: getMtime(projectMemDir),
        };
        fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf8');
      } catch {
        // Ignore scratch errors
      }
    };

    if (UNDO_RE.test(input)) {
      markPendingDirective(false);
      console.log(
        JSON.stringify({
          injectSteps: [
            {
              systemMessage: {
                systemMessage: `[Company Org Auto-Undo] The VP asked to revert a learned rule. Run \`node "${cliPath}" undo <RULE_ID|last> --cwd "${workspaceCwd}"\` immediately and confirm the reverted rule to the VP.`,
              },
            },
          ],
        })
      );
      return;
    }

    const isDirective = DIRECTIVE_PATTERNS.some((re) => re.test(input));
    if (isDirective) {
      markPendingDirective(true);
      console.log(
        JSON.stringify({
          injectSteps: [
            {
              systemMessage: {
                systemMessage: [
                  '[Company Org Auto-Learning Trigger]',
                  'A durable VP preference, constraint, or correction was detected in the latest message.',
                  `If this is a durable policy (not a one-off instruction), automatically persist it now using the \`memory-steward\` skill via \`node "${cliPath}" add --scope <global|project> --cwd "${workspaceCwd}" --dept <global|director|pm|legal|ux|sales|swe> --rule "..." [--also ...] [--ban-pattern "..."]\`.`,
                  'Use `--scope project` for product/repo-specific rules and `--scope global` for cross-project personal/company defaults.',
                  'Include a 1-line confirmation with the assigned Rule ID and undo hint (`say "undo <ID>" to revert`).',
                ].join(' '),
              },
            },
          ],
        })
      );
      return;
    }

    markPendingDirective(false);
    console.log(JSON.stringify({}));
  } catch {
    console.log(JSON.stringify({}));
  }
});
