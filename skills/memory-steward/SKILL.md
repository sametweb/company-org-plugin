---
name: memory-steward
description: >-
  Manages cross-project institutional memory for all org agents (global,
  director, pm, legal, ux, sales, swe). Use automatically whenever the VP gives
  a durable directive, correction, refusal, or preference, or when the VP asks
  to list, compact, or undo learned rules.
---

# Memory Steward — Auto-Learning & Easy Undo

Persistent memory lives outside the read-only plugin folder at:
`~/.gemini/config/company-org-memory/` (or `$COMPANY_ORG_MEMORY_DIR`).

The CLI tool is located at:
`~/.gemini/config/plugins/company-org/scripts/memory.mjs`

## 1. When to Automatically Persist a Rule
Persist **immediately** (without waiting for the VP to ask) when the VP expresses a durable constraint, preference, refusal, or correction, such as:
- *"Never use X..."* / *"Don't ever do Y..."*
- *"Always include Z..."* / *"From now on..."*
- *"We don't make medical claims in marketing"*
- *"Stop asking me about minor copy details"*

Do **NOT** persist purely one-off task commands (e.g., *"Rename this variable to `foo`"*).

## 2. Persist Procedure (Update-Not-Duplicate)
1. Check existing rules first so you don't create duplicates or contradictions:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs list --json
   ```
2. Classify the primary `--dept` (`global`, `director`, `pm`, `legal`, `ux`, `sales`, `swe`) and any secondary departments via `--also dept1,dept2`.
3. If the new directive overrides an existing rule, pass `--supersedes <OLD_ID>`.
4. If the directive is a strict **hard ban** that can be checked mechanically on shell commands, file paths, or written content (e.g., banning a package, command, or forbidden marketing phrase), also pass `--ban-pattern "<regex>" --ban-scope "<command|file_content|file_path|all>"`.
5. Run:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs add \
     --dept <dept> \
     [--also <dept2,dept3>] \
     --rule "<clear, concise imperative rule>" \
     --rationale "<brief why>" \
     [--supersedes <OLD_ID>] \
     [--ban-pattern "<regex>" --ban-scope "<command|file_content|file_path|all>"]
   ```
6. Always output a **1-line confirmation** to the VP:
   > Learned `[ID]` (`scope`): `<rule>` — say `undo ID` or `undo last rule` to revert.

## 3. Easy Undo Procedure
Whenever the VP says `undo <RULE_ID>`, `undo last rule`, `forget <RULE_ID>`, or `revert that policy`:
```bash
node ~/.gemini/config/plugins/company-org/scripts/memory.mjs undo <RULE_ID|last>
```
Confirm in 1 line what was reverted (and note that any superseded older rule or hard ban was automatically restored/removed).

## 4. Inspect & Budget Hygiene
- List active policies:
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs list`
- Check file sizes against Antigravity's 24 KB rule cap:
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs budget`
- If any department file exceeds 16 KB, merge redundant entries (using `--supersedes`) and run:
  `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs compact`
