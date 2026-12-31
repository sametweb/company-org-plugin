---
name: teach
description: >-
  Teaches any org department (legal, pm, ux, sales, swe, director, or global)
  from authoritative product/company documents (Markdown, PDFs, folders, or
  live Google Docs / Confluence / Notion URLs via MCP). Indexes source docs
  without hitting the 24 KB rule cap, distills enforceable rules into
  project-local or global memory, and registers optional hard bans with easy
  undo. Invoke with /teach <dept> <path-or-url> [--global].
---

# Teach Department Knowledge (`/teach`)

Use this skill whenever the VP or a team member wants to onboard an agent/department onto authoritative product or company documents—such as legal compliance handbooks, privacy policies, UX design systems, brand voice guides, or engineering RFC standards.

## 1. Choose the Right Tier (Default: `project`)
- **`--scope project` (DEFAULT — safest for product/enterprise docs)**:
  - Stores distilled rules in `<repo>/.agents/company-org-memory/` (`P-*` Rule IDs, Git-trackable and shared with the team; zero leakage into other products or personal repos).
  - Stores doc pointers/index in `<repo>/.agents/knowledge/<dept>/INDEX.md`.
- **`--scope global` (only when the user explicitly says `global`, `all projects`, or `--global`)**:
  - Stores company-wide/personal rules in `~/.gemini/config/company-org-memory/`.
  - Stores doc index in `~/.gemini/config/company-org-memory/knowledge/<dept>/INDEX.md`.

## 2. Ingest & Index Source Document(s)
1. Initialize the target knowledge directory if it does not exist:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs init-knowledge \
     --scope <project|global> --dept <dept> --cwd "$PWD"
   ```
2. Read the source material:
   - **Local file or PDF**: Use `read_file` on the exact path(s) (or scan a directory).
   - **Live URL (Google Doc, Drive, Confluence, Notion, web)**: Fetch via connected MCP / Workspace plugins (`gdocs`, `gdrive`, etc.) or `search_web`—do **not** duplicate massive living corporate docs into git; record a live pointer instead.
3. Update `<knowledge-dir>/<dept>/INDEX.md` (keep it concise, **< 2 KB**):
   - Add a table row with: **Source (relative file path or live URL)** | **What it covers** | **Date reviewed**.
   - Never copy 50 pages of raw prose into `INDEX.md` or rule files (Antigravity caps rule files at 24 KB).

## 3. Distill Enforceable Guardrails ("Read Once, Remember Forever")
1. Inspect existing rules first to avoid duplicates:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs list --scope <project|global> --dept <dept> --cwd "$PWD" --json
   ```
2. Extract **5–15 concrete, high-signal, enforceable rules** from the source document (red lines, mandatory disclaimers, data retention limits, approved libraries, required copy rules, escalation triggers).
3. Persist each rule using `memory.mjs add`:
   ```bash
   node ~/.gemini/config/plugins/company-org/scripts/memory.mjs add \
     --scope <project|global> \
     --cwd "$PWD" \
     --dept <dept> \
     [--also <other-depts>] \
     --source "Doc: <filename-or-url>" \
     --rule "<concise, actionable imperative rule>" \
     --rationale "<section/clause reference in source doc>" \
     [--ban-pattern "<regex>" --ban-scope "<command|file_content|file_path|all>"]
   ```
4. Always include a **1-line source pointer rule** so the department knows where to look up edge cases (e.g., *"Consult `.agents/knowledge/legal/INDEX.md` and `<source>` for full clause details when edge cases arise."*).

## 4. Report Back Clearly (With Easy Undo)
Present a crisp summary table:
- **Tier & Index Updated**: `<path-to-INDEX.md>`
- **Distilled Rules**: Table of `Rule ID` (`P-LG-001`, etc.) | `Departments` | `Rule` | `Hard Ban?`
- **Undo Hint**: Remind the user they can revert any single rule (`undo P-LG-003`) or re-run `/teach` whenever the authoritative document updates.
