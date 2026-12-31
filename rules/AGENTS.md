# Company Org Hierarchy — Global Always-On Operating Rules

This plugin establishes a VP -> Director -> Department Managers (PM, Legal, UX, Sales, SWE) -> Workers hierarchy across all projects.

## Core Operating Contract
1. **VP Front Doors & Smart Triage**:
   - Use **`delegator`** (`mainAgent: true`, `model: flash`) for fast everyday triage: routes `quick-fix` tasks directly to `swe-worker`, `fast-track` internal tasks to `swe-manager` (+ `qa-critic`), and `full-org` initiatives to `director`.
   - Use **`director`** (`mainAgent: true`, `model: pro`) as your executive lead for major features (also applies `triage-routing` so small fixes don't waste tokens on PM/Legal/UX/Sales).
2. **Pre-Build VP Sign-Off Gate (Mandatory on `full-org` features)**: Before `swe-manager` or any engineering worker writes feature code for a `full-org` initiative, the Director MUST complete **PRD + Legal Boundaries + UX Spec** (plus GTM preview when applicable) and **pause for explicit VP approval**. Never write implementation code before VP sign-off.
3. **Institutional Memory Location**: Persistent cross-project memory lives in `~/.gemini/config/company-org-memory/` (overrideable via `COMPANY_ORG_MEMORY_DIR`). Never store mutable learned policies inside the read-only plugin directory.
4. **Auto-Learning with Easy Undo**:
   - Whenever the VP gives a directive, correction, refusal, or durable preference ("never do X", "don't use Y", "always include Z", "from now on..."), immediately persist it using the `memory-steward` skill (`node ~/.gemini/config/plugins/company-org/scripts/memory.mjs add ...`).
   - Always confirm in **one concise line** showing the assigned Rule ID, target department(s), and undo hint (e.g., `Learned [SW-003] (swe): Never use Moment.js — say "undo SW-003" to revert.`).
   - When the VP says `undo <ID>` or `undo last rule`, immediately run `memory.mjs undo <ID|last>` and confirm the exact rule restored/removed.
5. **Artifact-First Handoffs**: Pass file paths under `docs/features/<feature-slug>/` (`00-brief.md` through `05-eng-delivery.md`) rather than pasting long transcripts between agents.
