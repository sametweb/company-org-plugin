# Company Org Hierarchy — Antigravity Plugin

A global, cross-project multi-agent engineering organization for Google Antigravity (AGY):

- **VP (You)** talks only to **Director** (`director`, `mainAgent: true`).
- **Director** scopes decisions with you, dispatches **PM**, **Legal**, **UX**, **Sales**, and **SWE** managers, enforces quality gates, and **pauses for your VP sign-off on PRD + Legal + UX before SWE writes any code**.
- **Department Managers** deploy specialized Level-2 workers (`research-worker`, `content-worker`, `swe-worker`, `qa-critic`) in parallel with strict boundaries.
- **Auto-Learning Institutional Memory with Easy Undo** lives in `~/.gemini/config/company-org-memory/` (survives plugin updates and applies across every project).

## Install Globally (All Projects)

### Option 1: One-line install from GitHub via Antigravity CLI (recommended)
```bash
agy plugin install https://github.com/sametweb/company-org-plugin
```

### Option 2: Install from a local clone
```bash
git clone https://github.com/sametweb/company-org-plugin.git
agy plugin validate --strict ./company-org-plugin
agy plugin install ./company-org-plugin
# Or use the direct installer script:
./company-org-plugin/install.sh
```

## Using Your Org
1. Open any project in Antigravity and select the **`director`** agent (`agy --agent director`, `/agents` in CLI, or the agent selector in the Antigravity App).
2. Briefly describe a feature (e.g., *"Add a snap-a-meal feature to our fitness app"*).
3. Answer the Director's 2–5 high-leverage VP questions.
4. Director runs **Wave 1 (PM + Legal)** and **Wave 2 (UX + Sales)**, then **pauses for your sign-off** with clickable links to:
   - `docs/features/<slug>/01-prd.md`
   - `docs/features/<slug>/02-legal-boundaries.md`
   - `docs/features/<slug>/03-ux-spec.md`
   - `docs/features/<slug>/04-gtm-launch-kit.md`
5. Reply *"Approved, build it"* to launch **Wave 3 (SWE + QA Critic)** -> `05-eng-delivery.md` + tested code.

## Auto-Learning & Easy Undo
- Anytime you tell the Director *"never do X"*, *"don't use Y"*, or *"always include Z"*, it automatically saves the rule to the appropriate department(s) and replies in one line with its Rule ID:
  > `Learned [LG-001] (legal, swe): Never store raw meal photos longer than 24h without opt-in — say "undo LG-001" to revert.`
- To revert instantly, just say **`undo LG-001`** or **`undo last rule`** (or run `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs undo last`).
- Hard-ban rules are enforced deterministically via the `PreToolUse` hook (`hard-bans.json`), so workers cannot accidentally violate them.
