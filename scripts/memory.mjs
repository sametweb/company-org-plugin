#!/usr/bin/env node
/**
 * Company Org Institutional Memory & Department Knowledge Engine (v1.1.0)
 *
 * Two-Tier Memory Architecture:
 *   1. Global:  ~/.gemini/config/company-org-memory/ (or $COMPANY_ORG_MEMORY_DIR)
 *               Rule IDs: G-001, DIR-001, PM-001, LG-001, UX-001, SL-001, SW-001
 *   2. Project: <repo-root>/.agents/company-org-memory/ (team-shared via Git)
 *               Rule IDs: P-G-001, P-DIR-001, P-PM-001, P-LG-001, P-UX-001, P-SL-001, P-SW-001
 *
 * Two-Tier Department Knowledge Discovery:
 *   - Global:  <GLOBAL_MEMORY_DIR>/knowledge/<dept>/
 *   - Project: <repo-root>/.agents/knowledge/<dept>/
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

/**
 * Walk upward from startDir looking for .git or .agents to identify project root.
 * Falls back to resolved startDir if neither marker is found.
 */
export function findProjectRoot(startDir = process.cwd()) {
  if (!startDir) return null;
  let dir = path.resolve(startDir);
  const home = path.resolve(os.homedir());
  while (true) {
    if (
      fs.existsSync(path.join(dir, '.git')) ||
      fs.existsSync(path.join(dir, '.agents', 'company-org-memory')) ||
      fs.existsSync(path.join(dir, '.agents', 'knowledge'))
    ) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir || dir === home) {
      return path.resolve(startDir);
    }
    dir = parent;
  }
}

export function getProjectMemoryDir(cwd = process.cwd()) {
  const root = findProjectRoot(cwd);
  if (!root) return null;
  return path.join(root, '.agents', 'company-org-memory');
}

export function getKnowledgeDirs(cwd = process.cwd()) {
  const globalKnowledge = path.join(getMemoryDir(), 'knowledge');
  const root = findProjectRoot(cwd);
  const projectKnowledge = root ? path.join(root, '.agents', 'knowledge') : null;
  return { globalKnowledge, projectKnowledge, projectRoot: root };
}

function resolveScopeDir(scope = 'global', cwd = process.cwd()) {
  const norm = (scope || 'global').toLowerCase();
  if (norm === 'project' || norm === 'local' || norm === 'repo') {
    const dir = getProjectMemoryDir(cwd);
    if (!dir) throw new Error('Could not resolve project memory directory.');
    return { scope: 'project', dir };
  }
  if (norm === 'global') {
    return { scope: 'global', dir: getMemoryDir() };
  }
  throw new Error(`Invalid --scope "${scope}". Use "global" or "project".`);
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

export function loadStoreIfExists(memDir) {
  if (!memDir) return null;
  const storePath = path.join(memDir, 'store.json');
  if (!fs.existsSync(storePath)) return null;
  return JSON.parse(fs.readFileSync(storePath, 'utf8'));
}

export function loadStore(memDir = getMemoryDir()) {
  ensureInitialized(memDir);
  const storePath = path.join(memDir, 'store.json');
  return JSON.parse(fs.readFileSync(storePath, 'utf8'));
}

function saveSnapshot(store, memDir, meta) {
  const histDir = path.join(memDir, 'history');
  fs.mkdirSync(histDir, { recursive: true });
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
      '> To revert any rule, tell the Director/Delegator `undo <RULE_ID>` or `undo last rule`.',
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

function addRule(opts) {
  const { scope, dir: memDir } = resolveScopeDir(opts.scope || 'global', opts.cwd || process.cwd());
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
  saveSnapshot(store, memDir, { action: 'before_add', scope, dept, rule: ruleText });

  const prefix = DEPT_PREFIX[dept];
  store.counters[prefix] = (store.counters[prefix] || 0) + 1;
  const rawId = `${prefix}-${String(store.counters[prefix]).padStart(3, '0')}`;
  const id = scope === 'project' ? `P-${rawId}` : rawId;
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
    tier: scope,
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
    scope: `${scope}:${[dept, ...also].join(',')}`,
    summary: ruleText,
  });

  saveStoreAndRender(store, memDir);
  return { record, scope, memoryDir: memDir };
}

function getLatestSnapshotInfo(memDir) {
  if (!memDir) return null;
  const histDir = path.join(memDir, 'history');
  if (!fs.existsSync(histDir)) return null;
  const snaps = fs.readdirSync(histDir).filter((f) => f.endsWith('.json')).sort();
  if (snaps.length === 0) return null;
  const latestPath = path.join(histDir, snaps[snaps.length - 1]);
  const stat = fs.statSync(latestPath);
  return { latestPath, mtimeMs: stat.mtimeMs, memDir };
}

function undoRule(target = 'last', opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const explicitScope = opts.scope ? opts.scope.toLowerCase() : null;

  if (!target || target.toLowerCase() === 'last') {
    let chosen;
    if (explicitScope === 'global' || explicitScope === 'project') {
      const { scope, dir } = resolveScopeDir(explicitScope, cwd);
      const info = getLatestSnapshotInfo(dir);
      if (!info) throw new Error(`No history snapshots available in ${scope} memory.`);
      chosen = { ...info, scope };
    } else {
      // Auto-pick whichever tier (global vs project) has the most recent snapshot
      const gInfo = getLatestSnapshotInfo(getMemoryDir());
      const pDir = getProjectMemoryDir(cwd);
      const pInfo = pDir && path.resolve(pDir) !== path.resolve(getMemoryDir()) ? getLatestSnapshotInfo(pDir) : null;
      if (!gInfo && !pInfo) throw new Error('No history snapshots available to undo.');
      if (gInfo && (!pInfo || gInfo.mtimeMs >= pInfo.mtimeMs)) {
        chosen = { ...gInfo, scope: 'global' };
      } else {
        chosen = { ...pInfo, scope: 'project' };
      }
    }

    const snap = JSON.parse(fs.readFileSync(chosen.latestPath, 'utf8'));
    const restored = snap.store;
    restored.log = restored.log || [];
    restored.log.push({
      timestamp: new Date().toISOString(),
      action: 'UNDO_LAST',
      ruleId: '-',
      scope: `${chosen.scope}:${snap.meta?.dept || 'all'}`,
      summary: `Reverted action: ${snap.meta?.action || 'unknown'} (${snap.meta?.rule || ''})`,
    });
    fs.unlinkSync(chosen.latestPath);
    saveStoreAndRender(restored, chosen.memDir);
    return { mode: 'last', scope: chosen.scope, revertedMeta: snap.meta };
  }

  const ruleId = target.trim().toUpperCase();
  const inferredScope = explicitScope || (ruleId.startsWith('P-') ? 'project' : 'global');
  const { scope, dir: memDir } = resolveScopeDir(inferredScope, cwd);
  const store = loadStore(memDir);

  const idx = store.rules.findIndex((r) => r.id === ruleId);
  if (idx === -1) {
    throw new Error(`Rule ID "${ruleId}" not found in ${scope} memory (${memDir}).`);
  }
  const existing = store.rules[idx];
  if (existing.status === 'reverted') {
    throw new Error(`Rule ID "${ruleId}" is already reverted.`);
  }

  saveSnapshot(store, memDir, { action: 'before_undo_id', scope, ruleId, rule: existing.rule });
  const now = new Date().toISOString();
  existing.status = 'reverted';
  existing.revertedAt = now;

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
    scope: `${scope}:${existing.department}`,
    summary: `Reverted rule: ${existing.rule}`,
  });

  saveStoreAndRender(store, memDir);
  return { mode: 'id', scope, rule: existing };
}

function listRules(opts) {
  const cwd = opts.cwd || process.cwd();
  const scopeFilter = (opts.scope || 'all').toLowerCase();
  const dept = opts.dept ? opts.dept.toLowerCase() : null;
  const includeAll = Boolean(opts.all);
  const results = [];

  const collect = (tier, dir) => {
    const store = loadStoreIfExists(dir);
    if (!store) return;
    for (const r of store.rules) {
      if (!includeAll && r.status !== 'active') continue;
      if (dept && r.department !== dept && !(r.alsoAppliesTo || []).includes(dept)) continue;
      results.push({ ...r, tier: r.tier || tier });
    }
  };

  if (scopeFilter === 'all' || scopeFilter === 'global') {
    collect('global', getMemoryDir());
  }
  if (scopeFilter === 'all' || scopeFilter === 'project') {
    const pDir = getProjectMemoryDir(cwd);
    if (pDir && path.resolve(pDir) !== path.resolve(getMemoryDir())) {
      collect('project', pDir);
    }
  }
  return results;
}

export function listKnowledge(dept = null, cwd = process.cwd()) {
  const { globalKnowledge, projectKnowledge } = getKnowledgeDirs(cwd);
  const deptsToScan = dept ? ['global', dept.toLowerCase()] : DEPARTMENTS;
  const uniqueDepts = [...new Set(deptsToScan)];
  const items = [];

  const scanRoot = (tier, rootDir) => {
    if (!rootDir || !fs.existsSync(rootDir)) return;
    for (const d of uniqueDepts) {
      const dirPath = path.join(rootDir, d);
      if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) continue;
      const files = fs
        .readdirSync(dirPath)
        .filter((f) => !f.startsWith('.'))
        .sort();
      if (files.length === 0) continue;
      const indexFile = path.join(dirPath, 'INDEX.md');
      let indexPreview = null;
      if (fs.existsSync(indexFile)) {
        indexPreview = fs.readFileSync(indexFile, 'utf8').slice(0, 1500).trim();
      }
      items.push({
        tier,
        department: d,
        dir: dirPath,
        files: files.map((f) => path.join(dirPath, f)),
        indexPreview,
      });
    }
  };

  scanRoot('project', projectKnowledge);
  scanRoot('global', globalKnowledge);
  return items;
}

function initKnowledge(opts) {
  const scope = (opts.scope || 'project').toLowerCase();
  const cwd = opts.cwd || process.cwd();
  const { globalKnowledge, projectKnowledge } = getKnowledgeDirs(cwd);
  const baseDir = scope === 'global' ? globalKnowledge : projectKnowledge;
  if (!baseDir) throw new Error('Could not resolve knowledge base directory.');

  const targetDepts = opts.dept ? [opts.dept.toLowerCase()] : ['global', 'pm', 'legal', 'ux', 'sales', 'swe'];
  const created = [];
  for (const d of targetDepts) {
    if (!DEPARTMENTS.includes(d)) throw new Error(`Invalid department "${d}".`);
    const dir = path.join(baseDir, d);
    fs.mkdirSync(dir, { recursive: true });
    const indexPath = path.join(dir, 'INDEX.md');
    if (!fs.existsSync(indexPath)) {
      fs.writeFileSync(
        indexPath,
        [
          `# ${d.toUpperCase()} Authoritative Knowledge Index (${scope})`,
          '',
          '> Add product/company documents (Markdown, PDF, text) to this folder or list live Google Doc / Confluence / Notion links below.',
          '> Keep this index concise (< 2 KB) so agents load only the exact documents needed for each feature.',
          '',
          '| Source (File or Live URL) | Covers | Last Reviewed |',
          '| :--- | :--- | :--- |',
          '',
        ].join('\n'),
        'utf8'
      );
      created.push(indexPath);
    }
  }
  return { scope, knowledgeDir: baseDir, createdIndexes: created };
}

function showBudget(opts) {
  const { scope, dir: memDir } = resolveScopeDir(opts.scope || 'global', opts.cwd || process.cwd());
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
  return { scope, memoryDir: memDir, files: report };
}

function compactMemory(opts) {
  const { scope, dir: memDir } = resolveScopeDir(opts.scope || 'global', opts.cwd || process.cwd());
  const store = loadStore(memDir);
  const inactive = store.rules.filter((r) => r.status !== 'active');
  if (inactive.length > 0) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archivePath = path.join(memDir, 'archive', `inactive-rules-${stamp}.json`);
    fs.writeFileSync(archivePath, JSON.stringify(inactive, null, 2) + '\n', 'utf8');
    store.rules = store.rules.filter((r) => r.status === 'active');
    saveStoreAndRender(store, memDir);
  }
  const histDir = path.join(memDir, 'history');
  const snaps = fs.readdirSync(histDir).filter((f) => f.endsWith('.json')).sort();
  let prunedSnaps = 0;
  if (snaps.length > 100) {
    for (const f of snaps.slice(0, snaps.length - 100)) {
      fs.unlinkSync(path.join(histDir, f));
      prunedSnaps++;
    }
  }
  return { scope, archivedRules: inactive.length, prunedSnapshots: prunedSnaps };
}

export function exportContext(dept = null, maxBytes = 12000, cwd = process.cwd()) {
  const sections = [];
  let usedBytes = 0;
  const appendLine = (line) => {
    const b = Buffer.byteLength(line + '\n', 'utf8');
    if (usedBytes + b > maxBytes) return false;
    sections.push(line);
    usedBytes += b;
    return true;
  };

  const filterRules = (rules) =>
    rules.filter(
      (r) =>
        r.status === 'active' &&
        (!dept ||
          r.department === 'global' ||
          r.department === dept ||
          (r.alsoAppliesTo || []).includes(dept))
    );

  // Project-local rules first (higher precedence for product-specific policies)
  const pDir = getProjectMemoryDir(cwd);
  const pStore =
    pDir && path.resolve(pDir) !== path.resolve(getMemoryDir()) ? loadStoreIfExists(pDir) : null;
  const pRules = pStore ? filterRules(pStore.rules) : [];

  const gStore = loadStoreIfExists(getMemoryDir());
  const gRules = gStore ? filterRules(gStore.rules) : [];

  if (pRules.length > 0) {
    appendLine(`Project-Specific Policies (${pRules.length} rules from ${pDir} — overrides global on conflict):`);
    for (const r of pRules) {
      const scopes = [r.department, ...(r.alsoAppliesTo || [])].join(',');
      const banTag = r.banPattern ? ' [HARD-BAN]' : '';
      if (!appendLine(`- [${r.id}] (${scopes})${banTag} ${r.rule}`)) break;
    }
    appendLine('');
  }

  if (gRules.length > 0) {
    appendLine(`Global Company Policies (${gRules.length} rules from ${getMemoryDir()}):`);
    for (const r of gRules) {
      const scopes = [r.department, ...(r.alsoAppliesTo || [])].join(',');
      const banTag = r.banPattern ? ' [HARD-BAN]' : '';
      if (!appendLine(`- [${r.id}] (${scopes})${banTag} ${r.rule}`)) break;
    }
    appendLine('');
  }

  // Discovered Department Knowledge Docs (project + global)
  const knowledge = listKnowledge(dept, cwd);
  if (knowledge.length > 0) {
    appendLine('Authoritative Department Knowledge Docs (read relevant files on demand before making decisions):');
    for (const k of knowledge) {
      if (!appendLine(`- [${k.tier.toUpperCase()} | ${k.department}] ${k.dir}: ${k.files.map((f) => path.basename(f)).join(', ')}`)) {
        break;
      }
    }
  }

  return sections.join('\n').trim();
}

export function getAllHardBans(cwd = process.cwd()) {
  const bans = [];
  const loadBans = (dir) => {
    if (!dir) return;
    const fp = path.join(dir, 'hard-bans.json');
    if (!fs.existsSync(fp)) return;
    try {
      const parsed = JSON.parse(fs.readFileSync(fp, 'utf8'));
      if (Array.isArray(parsed.bans)) bans.push(...parsed.bans);
    } catch {
      // ignore malformed
    }
  };
  const pDir = getProjectMemoryDir(cwd);
  if (pDir && path.resolve(pDir) !== path.resolve(getMemoryDir())) {
    loadBans(pDir);
  }
  loadBans(getMemoryDir());
  return bans;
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

if (import.meta.url === `file://${process.argv[1]}`) {
  const { positional, opts } = parseArgs(process.argv.slice(2));
  const cmd = positional[0];
  try {
    switch (cmd) {
      case 'init': {
        const { scope, dir } = resolveScopeDir(opts.scope || 'global', opts.cwd || process.cwd());
        ensureInitialized(dir);
        console.log(JSON.stringify({ ok: true, scope, memoryDir: dir }, null, 2));
        break;
      }
      case 'init-knowledge': {
        console.log(JSON.stringify({ ok: true, ...initKnowledge(opts) }, null, 2));
        break;
      }
      case 'add': {
        const { record, scope, memoryDir } = addRule(opts);
        console.log(
          JSON.stringify(
            {
              ok: true,
              scope,
              memoryDir,
              rule: record,
              confirmation: `Learned [${record.id}] (${scope} | ${[record.department, ...record.alsoAppliesTo].join(', ')}): ${record.rule} — say "undo ${record.id}" to revert.`,
            },
            null,
            2
          )
        );
        break;
      }
      case 'undo': {
        const res = undoRule(positional[1] || 'last', opts);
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
            console.log(`[${r.id}] (${r.tier} | ${scopes}) ${r.rule}${ban}`);
          }
        }
        break;
      }
      case 'list-knowledge': {
        const items = listKnowledge(opts.dept || null, opts.cwd || process.cwd());
        if (opts.json) {
          console.log(JSON.stringify({ ok: true, count: items.length, knowledge: items }, null, 2));
        } else if (items.length === 0) {
          console.log('No department knowledge folders found.');
        } else {
          for (const k of items) {
            console.log(`[${k.tier} | ${k.department}] ${k.dir}: ${k.files.map((f) => path.basename(f)).join(', ')}`);
          }
        }
        break;
      }
      case 'budget': {
        console.log(JSON.stringify({ ok: true, ...showBudget(opts) }, null, 2));
        break;
      }
      case 'compact': {
        console.log(JSON.stringify({ ok: true, ...compactMemory(opts) }, null, 2));
        break;
      }
      case 'export-context': {
        const text = exportContext(
          opts.dept || null,
          Number(opts['max-bytes'] || 12000),
          opts.cwd || process.cwd()
        );
        console.log(text);
        break;
      }
      default: {
        console.error(
          'Usage: node memory.mjs <init|init-knowledge|add|undo|list|list-knowledge|budget|compact|export-context> [options]'
        );
        process.exit(1);
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ ok: false, error: err.message }));
    process.exit(1);
  }
}
