#!/usr/bin/env node
/**
 * SessionStart Hook (v1.1.0)
 * - Ensures global ~/.gemini/config/company-org-memory/ is initialized.
 * - Injects merged Project-Local + Global policies AND discovered Department
 *   Knowledge Docs into every new conversation automatically.
 */

import { ensureInitialized, exportContext, getMemoryDir } from './memory.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  try {
    const event = raw ? JSON.parse(raw) : {};
    ensureInitialized();
    const workspaceCwd = event.cwd || (Array.isArray(event.workspacePaths) ? event.workspacePaths[0] : process.cwd());
    const policies = exportContext(null, 10000, workspaceCwd);
    if (!policies) {
      console.log(JSON.stringify({}));
      return;
    }
    const msg = [
      `[Company Org Institutional Memory & Knowledge Loaded — Global: ${getMemoryDir()} | Workspace: ${workspaceCwd}]`,
      policies,
      'Remember: All departments must obey these learned policies and consult listed Knowledge Docs on demand. To revert any rule when asked, run scripts/memory.mjs undo <ID|last>.',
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
