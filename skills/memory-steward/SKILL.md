---
name: memory-steward
description: >-
  Manages two-tier institutional memory (global + project-local) and department
  knowledge discovery for all org agents. Use automatically whenever the VP
  gives a durable directive, correction, refusal, or preference, or asks to
  list, compact, or undo learned rules.
---

# Memory Steward — Two-Tier Auto-Learning & Easy Undo

Memory is separated into **two isolated tiers** outside the read-only plugin folder:
1. **Project-Local Tier (`--scope project`)**: `<repo-root>/.agents/company-org-memory/`
   - Rule IDs: `P-G-001`, `P-LG-001`, `P-UX-001`, `P-SW-001`, etc.
   - Best for product-specific legal, UX, architecture, or GTM rules shared with the team via Git (zero leakage into unrelated projects).
   - Overrides Global rules when both apply.
2. **Global Tier (`--scope global`)**: `~/.gemini/config/company-org-memory/` (or `$COMPANY_ORG_MEMORY_DIR`)
   - Rule IDs: `G-001`, `LG-001`, `UX-001`, `SW-001`, etc.
   - Best for personal preferences or company-wide defaults across all repositories.

CLI path: `~/.gemini/config/plugins/company-org/scripts/memory.mjs`

## 1. When to Automatically Persist a Rule
Persist **immediately** when the VP expresses a durable constraint, preference, refusal, or correction (*"Never do X"*, *"Don't use Y"*, *"Always include Z"*, *"From now on..."*).
- Choose `--scope project` when the rule is clearly specific to the current product/repo (or when the VP says *"in this repo/project"*).
- Choose `--scope global` when the rule applies across all projects (e.g., *"Never push to GitHub without consent"*).
- Do **NOT** persist one-off task instructions (*"Rename this variable to `foo`"*).

## 2. Persist Procedure (Update-Not-Duplicate)
1. Check existing rules first:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs list --cwd "$PWD" --json
   ```
2. Persist with `--scope <global|project>`, `--cwd "$PWD"`, primary `--dept`, optional `--also`, `--supersedes <OLD_ID>`, and optional deterministic `--ban-pattern`:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs add \
     --scope <global|project> \
     --cwd "$PWD" \
     --dept <global|director|pm|legal|ux|sales|swe> \
     [--also <dept2,dept3>] \
     --rule "<clear, concise imperative rule>" \
     --rationale "<brief why>" \
     [--supersedes <OLD_ID>] \
     [--ban-pattern "<regex>" --ban-scope "<command|file_content|file_path|all>"]
   ```
3. Always output a **1-line confirmation** to the VP:
   > Learned `[ID]` (`scope | depts`): `<rule>` — say `undo ID` or `undo last rule` to revert.

## 3. Easy Undo Procedure
Whenever the VP says `undo <RULE_ID>`, `undo last rule`, `forget <RULE_ID>`, or `revert that policy`:
```bash
node ~/.gemini/config/plugins/company-org/scripts/memory.mjs undo <RULE_ID|last> --cwd "$PWD"
```
- `P-*` IDs automatically target project-local memory; non-prefixed IDs target global memory; `last` automatically reverts whichever tier was changed most recently.
- Confirm in 1 line what was reverted (including any restored superseded rule or lifted hard ban).

## 4. Knowledge & Budget Hygiene
- List active policies across both tiers:
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs list --cwd "$PWD"`
- List discovered department knowledge folders (`.agents/knowledge/<dept>/` + global):
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs list-knowledge --cwd "$PWD"`
- Check file sizes against Antigravity's 24 KB rule cap & compact if needed:
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs budget --scope <global|project> --cwd "$PWD"`
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs compact --scope <global|project> --cwd "$PWD"`
