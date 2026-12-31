#!/usr/bin/env node
/**
 * SessionStart Hook
 * - Ensures ~/.gemini/config/company-org-memory/ is initialized.
 * - Injects active institutional policies into every new conversation automatically.
 */

import { ensureInitialized, exportContext, getMemoryDir } from './memory.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  try {
    const memDir = ensureInitialized();
    const policies = exportContext(null, 10000, memDir);
    if (!policies) {
      console.log(JSON.stringify({}));
      return;
    }
    const msg = [
      `[Company Org Institutional Memory Loaded — ${getMemoryDir()}]`,
      policies,
      'Remember: All departments must obey these learned VP policies. To revert any rule when asked, run scripts/memory.mjs undo <ID|last>.',
    ].join('\n\n');

    console.log(
      JSON.stringify({
        injectSteps: [
          {
            systemMessage: {
              systemMessage: msg,
            },
          },
        ],
      })
    );
  } catch {
    console.log(JSON.stringify({}));
  }
});
