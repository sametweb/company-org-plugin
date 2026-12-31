#!/usr/bin/env node
/**
 * Company Org Institutional Memory Engine
 *
 * Single source of truth: <MEMORY_DIR>/store.json
 * Auto-rendered Markdown: global-policies.md, director.md, pm.md, legal.md,
 *                         ux.md, sales.md, swe.md, decisions-log.md
 * Deterministic bans:     hard-bans.json (read by hook-pre-tool-use.mjs)
 * Atomic undo history:    history/<seq>-<timestamp>.json
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DEPARTMENTS = ['global', 'director', 'pm', 'legal', 'ux', 'sales', 'swe'];

const DEPT_PREFIX = {
  global: 'G',
  director: 'DIR',
  pm: 'PM',
  legal: 'LG',
  ux: 'UX',
  sales: 'SL',
  swe: 'SW',
};

const DEPT_FILE = {
  global: 'global-policies.md',
  director: 'director.md',
  pm: 'pm.md',
  legal: 'legal.md',
  ux: 'ux.md',
  sales: 'sales.md',
  swe: 'swe.md',
};

const DEPT_TITLE = {
  global: 'Global Company Policies (VP Mandates — Applies to ALL Agents)',
  director: 'Director Institutional Memory',
  pm: 'Product Management (PM) Institutional Memory',
  legal: 'Legal & Compliance Institutional Memory',
  ux: 'UX & Design Institutional Memory',
  sales: 'Sales, ASO & Marketing Institutional Memory',
  swe: 'Software Engineering (SWE) Institutional Memory',
};

export function getMemoryDir() {
  return (
    process.env.COMPANY_ORG_MEMORY_DIR ||
    path.join(os.homedir(), '.gemini', 'config', 'company-org-memory')
  );
}

function emptyStore() {
  return {
    version: 1,
    counters: { G: 0, DIR: 0, PM: 0, LG: 0, UX: 0, SL: 0, SW: 0 },
    rules: [],
    log: [],
  };
}

export function ensureInitialized(memDir = getMemoryDir()) {
  fs.mkdirSync(memDir, { recursive: true });
  fs.mkdirSync(path.join(memDir, 'history'), { recursive: true });
  fs.mkdirSync(path.join(memDir, 'archive'), { recursive: true });
  const storePath = path.join(memDir, 'store.json');
  if (!fs.existsSync(storePath)) {
    const store = emptyStore();
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2) + '\n', 'utf8');
    renderAll(store, memDir);
  }
  return memDir;
}

export function loadStore(memDir = getMemoryDir()) {
  ensureInitialized(memDir);
  const storePath = path.join(memDir, 'store.json');
  return JSON.parse(fs.readFileSync(storePath, 'utf8'));
}

function saveSnapshot(store, memDir, meta) {
  const histDir = path.join(memDir, 'history');
  const existing = fs.readdirSync(histDir).filter((f) => f.endsWith('.json')).sort();
  const seq = String(existing.length + 1).padStart(5, '0');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const snapFile = path.join(histDir, `${seq}-${stamp}.json`);
  fs.writeFileSync(
    snapFile,
    JSON.stringify({ meta, createdAt: new Date().toISOString(), store }, null, 2) + '\n',
    'utf8'
  );
  return snapFile;
}

function saveStoreAndRender(store, memDir) {
  const storePath = path.join(memDir, 'store.json');
  const tmpPath = `${storePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, storePath);
  renderAll(store, memDir);
}

export function renderAll(store, memDir = getMemoryDir()) {
  const activeRules = store.rules.filter((r) => r.status === 'active');

  for (const dept of DEPARTMENTS) {
    const rulesForDept = activeRules.filter(
      (r) => r.department === dept || (Array.isArray(r.alsoAppliesTo) && r.alsoAppliesTo.includes(dept))
    );
    const lines = [
      `# ${DEPT_TITLE[dept]}`,
      '',
      `> Auto-managed by Company Org Memory Engine (\`${memDir}\`).`,
      '> To revert any rule, tell the Director `undo <RULE_ID>` or `undo last rule`.',
      '',
    ];
    if (rulesForDept.length === 0) {
      lines.push('_No learned policies recorded yet._', '');
    } else {
      for (const r of rulesForDept) {
        const scopes = [r.department, ...(r.alsoAppliesTo || [])].join(', ');
        const banNote = r.banPattern ? ` **[HARD BAN: \`${r.banPattern}\` on ${r.banScope || 'all'}]**` : '';
        lines.push(`- **[${r.id}]** (${r.createdAt.slice(0, 10)} | ${r.source} | Scope: ${scopes}) ${r.rule}${banNote}`);
        if (r.rationale) {
          lines.push(`  - _Rationale_: ${r.rationale}`);
        }
      }
      lines.push('');
    }
    fs.writeFileSync(path.join(memDir, DEPT_FILE[dept]), lines.join('\n'), 'utf8');
  }

  // Render hard-bans.json for deterministic PreToolUse enforcement
  const hardBans = activeRules
    .filter((r) => r.banPattern)
    .map((r) => ({
      id: r.id,
      department: r.department,
      alsoAppliesTo: r.alsoAppliesTo || [],
      pattern: r.banPattern,
      scope: r.banScope || 'all',
      reason: r.rule,
      createdAt: r.createdAt,
    }));
  fs.writeFileSync(
    path.join(memDir, 'hard-bans.json'),
    JSON.stringify({ version: 1, bans: hardBans }, null, 2) + '\n',
    'utf8'
  );

  // Render decisions-log.md (most recent 200 entries)
  const logLines = [
    '# Company Org Decisions & Auto-Learning Audit Log',
    '',
    '| Timestamp (UTC) | Action | Rule ID | Scope | Summary |',
    '| :--- | :--- | :--- | :--- | :--- |',
  ];
  const recentLog = store.log.slice(-200).reverse();
  for (const entry of recentLog) {
    const safeSummary = String(entry.summary || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    logLines.push(`| ${entry.timestamp} | ${entry.action} | ${entry.ruleId || '-'} | ${entry.scope || '-'} | ${safeSummary} |`);
  }
  logLines.push('');
  fs.writeFileSync(path.join(memDir, 'decisions-log.md'), logLines.join('\n'), 'utf8');
}

function addRule(opts, memDir = getMemoryDir()) {
  const dept = (opts.dept || 'global').toLowerCase();
  if (!DEPARTMENTS.includes(dept)) {
    throw new Error(`Invalid department "${dept}". Must be one of: ${DEPARTMENTS.join(', ')}`);
  }
  const ruleText = (opts.rule || '').trim();
  if (!ruleText) {
    throw new Error('Missing required --rule "<text>"');
  }
  const also = (opts.also || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && s !== dept);
  for (const d of also) {
    if (!DEPARTMENTS.includes(d)) {
      throw new Error(`Invalid department in --also: "${d}"`);
    }
  }

  if (opts['ban-pattern']) {
    try {
      new RegExp(opts['ban-pattern'], 'i');
    } catch (e) {
      throw new Error(`Invalid regex in --ban-pattern: ${e.message}`);
    }
  }

  const store = loadStore(memDir);
  saveSnapshot(store, memDir, { action: 'before_add', dept, rule: ruleText });

  const prefix = DEPT_PREFIX[dept];
  store.counters[prefix] = (store.counters[prefix] || 0) + 1;
  const id = `${prefix}-${String(store.counters[prefix]).padStart(3, '0')}`;
  const now = new Date().toISOString();

  if (opts.supersedes) {
    const targetIds = opts.supersedes.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    for (const tid of targetIds) {
      const existing = store.rules.find((r) => r.id === tid && r.status === 'active');
      if (existing) {
        existing.status = 'superseded';
        existing.supersededBy = id;
        existing.supersededAt = now;
      }
    }
  }

  const record = {
    id,
    department: dept,
    alsoAppliesTo: also,
    rule: ruleText,
    rationale: (opts.rationale || '').trim(),
    source: (opts.source || 'VP Directive').trim(),
    banPattern: opts['ban-pattern'] || null,
    banScope: opts['ban-scope'] || (opts['ban-pattern'] ? 'all' : null),
    supersedes: opts.supersedes || null,
    status: 'active',
    createdAt: now,
  };

  store.rules.push(record);
  store.log.push({
    timestamp: now,
    action: opts.supersedes ? `ADD (supersedes ${opts.supersedes})` : 'ADD',
    ruleId: id,
    scope: [dept, ...also].join(','),
    summary: ruleText,
  });

  saveStoreAndRender(store, memDir);
  return record;
}

function undoRule(target = 'last', memDir = getMemoryDir()) {
  const store = loadStore(memDir);
  const histDir = path.join(memDir, 'history');
  const snapshots = fs.readdirSync(histDir).filter((f) => f.endsWith('.json')).sort();

  if (!target || target.toLowerCase() === 'last') {
    if (snapshots.length === 0) {
      throw new Error('No history snapshots available to undo.');
    }
    const latestFile = snapshots[snapshots.length - 1];
    const latestPath = path.join(histDir, latestFile);
    const snap = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
    const restored = snap.store;
    restored.log = restored.log || [];
    restored.log.push({
      timestamp: new Date().toISOString(),
      action: 'UNDO_LAST',
      ruleId: '-',
      scope: snap.meta?.dept || 'all',
      summary: `Reverted action: ${snap.meta?.action || 'unknown'} (${snap.meta?.rule || ''})`,
    });
    fs.unlinkSync(latestPath);
    saveStoreAndRender(restored, memDir);
    return { mode: 'last', revertedMeta: snap.meta };
  }

  const ruleId = target.trim().toUpperCase();
  const idx = store.rules.findIndex((r) => r.id === ruleId);
  if (idx === -1) {
    throw new Error(`Rule ID "${ruleId}" not found.`);
  }
  const existing = store.rules[idx];
  if (existing.status === 'reverted') {
    throw new Error(`Rule ID "${ruleId}" is already reverted.`);
  }

  saveSnapshot(store, memDir, { action: 'before_undo_id', ruleId, rule: existing.rule });
  const now = new Date().toISOString();
  existing.status = 'reverted';
  existing.revertedAt = now;

  // If this rule had superseded an older rule, restore that older rule!
  if (existing.supersedes) {
    for (const oldId of existing.supersedes.split(',').map((s) => s.trim().toUpperCase())) {
      const older = store.rules.find((r) => r.id === oldId && r.supersededBy === ruleId);
      if (older) {
        older.status = 'active';
        delete older.supersededBy;
        delete older.supersededAt;
      }
    }
  }

  store.log.push({
    timestamp: now,
    action: 'UNDO',
    ruleId,
    scope: existing.department,
    summary: `Reverted rule: ${existing.rule}`,
  });

  saveStoreAndRender(store, memDir);
  return { mode: 'id', rule: existing };
}

function listRules(opts, memDir = getMemoryDir()) {
  const store = loadStore(memDir);
  const dept = opts.dept ? opts.dept.toLowerCase() : null;
  const includeAll = Boolean(opts.all);
  return store.rules.filter((r) => {
    if (!includeAll && r.status !== 'active') return false;
    if (dept) {
      return r.department === dept || (r.alsoAppliesTo || []).includes(dept);
    }
    return true;
  });
}

function showBudget(memDir = getMemoryDir()) {
  ensureInitialized(memDir);
  const limit = 24000;
  const report = [];
  for (const dept of DEPARTMENTS) {
    const fp = path.join(memDir, DEPT_FILE[dept]);
    const bytes = fs.existsSync(fp) ? fs.statSync(fp).size : 0;
    report.push({
      department: dept,
      file: DEPT_FILE[dept],
      bytes,
      percentOf24KBCap: Number(((bytes / limit) * 100).toFixed(1)),
      needsCompaction: bytes > 16000,
    });
  }
  return report;
}

function compactMemory(memDir = getMemoryDir()) {
  const store = loadStore(memDir);
  const inactive = store.rules.filter((r) => r.status !== 'active');
  if (inactive.length > 0) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archivePath = path.join(memDir, 'archive', `inactive-rules-${stamp}.json`);
    fs.writeFileSync(archivePath, JSON.stringify(inactive, null, 2) + '\n', 'utf8');
    store.rules = store.rules.filter((r) => r.status === 'active');
    saveStoreAndRender(store, memDir);
  }
  // Keep latest 100 undo snapshots
  const histDir = path.join(memDir, 'history');
  const snaps = fs.readdirSync(histDir).filter((f) => f.endsWith('.json')).sort();
  let prunedSnaps = 0;
  if (snaps.length > 100) {
    for (const f of snaps.slice(0, snaps.length - 100)) {
      fs.unlinkSync(path.join(histDir, f));
      prunedSnaps++;
    }
  }
  return { archivedRules: inactive.length, prunedSnapshots: prunedSnaps };
}

export function exportContext(dept = null, maxBytes = 12000, memDir = getMemoryDir()) {
  const store = loadStore(memDir);
  const active = store.rules.filter((r) => r.status === 'active');
  const filtered = dept
    ? active.filter(
        (r) =>
          r.department === 'global' ||
          r.department === dept ||
          (r.alsoAppliesTo || []).includes(dept)
      )
    : active;

  if (filtered.length === 0) {
    return '';
  }

  const lines = [
    `Active Company Org Policies (${filtered.length} rules from ${memDir}):`,
  ];
  let totalBytes = Buffer.byteLength(lines[0], 'utf8');
  for (const r of filtered) {
    const scopes = [r.department, ...(r.alsoAppliesTo || [])].join(',');
    const banTag = r.banPattern ? ' [HARD-BAN]' : '';
    const line = `- [${r.id}] (${scopes})${banTag} ${r.rule}`;
    const lineBytes = Buffer.byteLength(line + '\n', 'utf8');
    if (totalBytes + lineBytes > maxBytes) {
      lines.push(`... (truncated at ${maxBytes}B budget; read full files in ${memDir})`);
      break;
    }
    lines.push(line);
    totalBytes += lineBytes;
  }
  return lines.join('\n');
}

function parseArgs(argv) {
  const positional = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        opts[key] = true;
      } else {
        opts[key] = next;
        i++;
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, opts };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const { positional, opts } = parseArgs(process.argv.slice(2));
  const cmd = positional[0];
  try {
    switch (cmd) {
      case 'init': {
        const dir = ensureInitialized();
        console.log(JSON.stringify({ ok: true, memoryDir: dir }, null, 2));
        break;
      }
      case 'add': {
        const rec = addRule(opts);
        console.log(
          JSON.stringify(
            {
              ok: true,
              rule: rec,
              confirmation: `Learned [${rec.id}] (${[rec.department, ...rec.alsoAppliesTo].join(', ')}): ${rec.rule} — say "undo ${rec.id}" to revert.`,
            },
            null,
            2
          )
        );
        break;
      }
      case 'undo': {
        const res = undoRule(positional[1] || 'last');
        console.log(JSON.stringify({ ok: true, ...res }, null, 2));
        break;
      }
      case 'list': {
        const rules = listRules(opts);
        if (opts.json) {
          console.log(JSON.stringify({ ok: true, count: rules.length, rules }, null, 2));
        } else if (rules.length === 0) {
          console.log('No active learned rules.');
        } else {
          for (const r of rules) {
            const scopes = [r.department, ...(r.alsoAppliesTo || [])].join(', ');
            const ban = r.banPattern ? ` [HARD BAN: ${r.banPattern}]` : '';
            console.log(`[${r.id}] (${scopes}) ${r.rule}${ban}`);
          }
        }
        break;
      }
      case 'budget': {
        console.log(JSON.stringify({ ok: true, memoryDir: getMemoryDir(), files: showBudget() }, null, 2));
        break;
      }
      case 'compact': {
        console.log(JSON.stringify({ ok: true, ...compactMemory() }, null, 2));
        break;
      }
      case 'export-context': {
        const text = exportContext(opts.dept || null, Number(opts['max-bytes'] || 12000));
        console.log(text);
        break;
      }
      default: {
        console.error(
          'Usage: node memory.mjs <init|add|undo|list|budget|compact|export-context> [options]'
        );
        process.exit(1);
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ ok: false, error: err.message }));
    process.exit(1);
  }
}
