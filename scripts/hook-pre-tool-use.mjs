#!/usr/bin/env node
/**
 * PreToolUse Hook (v1.1.0)
 * - Enforces machine-readable hard bans from BOTH Project-Local and Global hard-bans.json.
 * - Never blocks memory CLI or edits inside global/project memory directories.
 */

import path from 'node:path';
import { getAllHardBans, getMemoryDir, getProjectMemoryDir } from './memory.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  try {
    const event = raw ? JSON.parse(raw) : {};
    const workspaceCwd = event.cwd || (Array.isArray(event.workspacePaths) ? event.workspacePaths[0] : process.cwd());
    const bans = getAllHardBans(workspaceCwd);

    if (!Array.isArray(bans) || bans.length === 0) {
      console.log(JSON.stringify({ decision: 'allow' }));
      return;
    }

    const toolName = String(event.toolCall?.name || '').toLowerCase();
    const args = event.toolCall?.args || {};
    const cmdLine = String(args.CommandLine || args.command || '');
    const targetFile = String(args.Path || args.TargetFile || args.AbsolutePath || args.path || '');
    const content = String(
      args.Content || args.Replacement || args.CodeContent || args.ReplacementContent || args.content || ''
    );

    const globalMemDir = path.resolve(getMemoryDir());
    const projectMemDir = getProjectMemoryDir(workspaceCwd)
      ? path.resolve(getProjectMemoryDir(workspaceCwd))
      : null;

    // Never block memory management CLI or edits inside global/project memory directories
    if (cmdLine.includes('scripts/memory.mjs')) {
      console.log(JSON.stringify({ decision: 'allow' }));
      return;
    }
    if (targetFile) {
      const resolvedTarget = path.resolve(targetFile);
      if (
        resolvedTarget.startsWith(globalMemDir) ||
        (projectMemDir && resolvedTarget.startsWith(projectMemDir))
      ) {
        console.log(JSON.stringify({ decision: 'allow' }));
        return;
      }
    }

    for (const ban of bans) {
      if (!ban.pattern) continue;
      let re;
      try {
        re = new RegExp(ban.pattern, 'i');
      } catch {
        continue;
      }

      const scope = (ban.scope || 'all').toLowerCase();
      let matched = false;
      let matchedSurface = '';

      if ((scope === 'command' || scope === 'all') && toolName === 'run_command' && cmdLine && re.test(cmdLine)) {
        matched = true;
        matchedSurface = `command "${cmdLine.slice(0, 80)}"`;
      } else if ((scope === 'file_path' || scope === 'all') && targetFile && re.test(targetFile)) {
        matched = true;
        matchedSurface = `file path "${targetFile}"`;
      } else if ((scope === 'file_content' || scope === 'all') && content && re.test(content)) {
        matched = true;
        matchedSurface = `file content written to "${targetFile || 'target file'}"`;
      }

      if (matched) {
        console.log(
          JSON.stringify({
            decision: 'deny',
            reason: `Blocked by VP Hard-Ban Policy [${ban.id}] (${ban.department}): ${ban.reason} — matched ${matchedSurface}. Say "undo ${ban.id}" to lift this restriction.`,
          })
        );
        return;
      }
    }

    console.log(JSON.stringify({ decision: 'allow' }));
  } catch {
    console.log(JSON.stringify({ decision: 'allow' }));
  }
});
