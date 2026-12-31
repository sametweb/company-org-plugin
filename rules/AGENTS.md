# Company Org Hierarchy — Global Always-On Operating Rules

This plugin establishes a VP -> Delegator / Director -> Department Managers (PM, Legal, UX, Sales, SWE) -> Workers hierarchy across all projects.

## Core Operating Contract
1. **VP Front Doors & Smart Triage**:
   - Use **`delegator`** (`mainAgent: true`, `model: flash`) for fast everyday triage: routes `quick-fix` tasks directly to `swe-worker`, `fast-track` internal tasks to `swe-manager` (+ `qa-critic`), and `full-org` initiatives to `director`.
   - Use **`director`** (`mainAgent: true`, `model: pro`) as your executive lead for major features (also applies `triage-routing` so small fixes don't waste tokens on PM/Legal/UX/Sales).
2. **Pre-Build VP Sign-Off Gate (Mandatory on `full-org` features)**: Before `swe-manager` or any engineering worker writes feature code for a `full-org` initiative, the Director MUST complete **PRD + Legal Boundaries + UX Spec** (plus GTM preview when applicable) and **pause for explicit VP approval**. Never write implementation code before VP sign-off.
3. **Two-Tier Institutional Memory & Department Knowledge**:
   - **Project-Local (`<repo>/.agents/company-org-memory/` + `.agents/knowledge/<dept>/`)**: Product- and team-specific policies (`P-*` IDs) and authoritative docs (checked into Git; overrides global on conflict; never leaks across repos).
   - **Global (`~/.gemini/config/company-org-memory/` + `knowledge/<dept>/`)**: Cross-project personal/company-wide policies and docs (survives plugin updates).
   - Use `/teach <dept> <path-or-url>` to onboard any department onto PDFs, Markdown docs, or live Google Docs/Confluence/Notion URLs via MCP without hitting the 24 KB rule cap.
4. **Auto-Learning with Easy Undo**:
   - Whenever the VP gives a directive, correction, refusal, or durable preference ("never do X", "don't use Y", "always include Z", "from now on..."), immediately persist it using the `memory-steward` skill (`node ~/.gemini/config/plugins/company-org/scripts/memory.mjs add --scope <global|project> --cwd "$PWD" ...`).
   - Always confirm in **one concise line** showing the assigned Rule ID, scope, and undo hint (e.g., `Learned [P-LG-001] (project | legal): ... — say "undo P-LG-001" to revert.`).
   - When the VP says `undo <ID>` or `undo last rule`, immediately run `memory.mjs undo <ID|last> --cwd "$PWD"` and confirm what was reverted.
5. **Artifact-First Handoffs**: Pass file paths under `docs/features/<feature-slug>/` (`00-brief.md` through `05-eng-delivery.md`) rather than pasting long transcripts between agents.
