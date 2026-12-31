# Company Org Hierarchy — Google Antigravity Plugin

Run a structured, Google-style engineering organization inside **Google Antigravity** (App, CLI, and IDE extensions)—with **smart triage for small fixes**, a **mandatory VP sign-off gate before SWE writes feature code**, and **deterministic, undoable cross-project learning**.

```text
                             ┌──────────────────────────┐
                             │       VP (You)           │
                             └────────────┬─────────────┘
                                          │
                 ┌────────────────────────┴────────────────────────┐
                 ▼                                                 ▼
      ┌────────────────────┐                            ┌────────────────────┐
      │ Delegator (flash)  │ ── quick-fix (1-4 files) ──┼──► SWE Worker      │
      │ Fast Triage Router │ ── fast-track (internal) ──┼──► SWE Mgr + QA    │
      └─────────┬──────────┘                            └────────────────────┘
                │ full-org (user-facing features)
                ▼
      ┌──────────────────────────────────────────────────────────────────────┐
      │ Director (pro) — Approval Gates + Mandatory Pre-SWE VP Sign-Off      │
      └───┬─────────────┬─────────────┬─────────────┬────────────────────┬───┘
          ▼             ▼             ▼             ▼                    ▼
     PM Manager    Legal Manager   UX Manager   Sales Manager       SWE Manager
     (01-prd.md)   (02-legal.md)   (03-ux.md)   (04-gtm-kit.md)     (post-signoff)
                                                                         │
       [Workers: research-worker · content-worker · swe-worker · qa-critic]
```

## Prerequisites
- **Google Antigravity** (App, CLI `agy`, or IDE extension)
- **Node.js 18+** (used by zero-dependency cross-platform memory & lifecycle hook scripts)
- No API keys, OAuth apps, or external databases required.

## Install Globally (All Projects)

### Option 1: Antigravity CLI (recommended)
```bash
agy plugin install https://github.com/sametweb/company-org-plugin
```

### Option 2: From a local clone
```bash
git clone https://github.com/sametweb/company-org-plugin.git
agy plugin validate --strict ./company-org-plugin
agy plugin install ./company-org-plugin
# Or copy directly into ~/.gemini/config/plugins/company-org:
./company-org-plugin/scripts/install.sh
```

## How It Works: Two Front Doors & 3 Execution Tracks

Select **`delegator`** (`agy --agent delegator`) for fast daily work, or **`director`** (`agy --agent director`) for major launches:

| Track | Examples | What Runs | Pre-Build VP Pause? |
| :--- | :--- | :--- | :--- |
| **`quick-fix`** | Bugfix, typo, small CSS/UI tweak, lint fix | `delegator` → `swe-worker` directly (+ tests) | No |
| **`fast-track`** | Internal API endpoint, small internal tool | `pm-manager` (mini-brief) → `swe-manager` + `qa-critic` | Only if ambiguous |
| **`full-org`** | User-facing feature (e.g., *Snap-a-Meal*), PII/health/payments, App Store launch | `director` → Wave 1 (`PM` + `Legal`) → Wave 2 (`UX` + `Sales`) → **VP Sign-Off Pause** → Wave 3 (`SWE` + `QA Critic`) | **YES (Mandatory)** |

## Example Walkthrough: "Add Snap-a-Meal to My Fitness App"

1. **VP Intake**: Tell `delegator` or `director`: *"Add a snap-a-meal feature to our fitness app."* Director asks 2–5 high-leverage decisions (cloud vs. on-device vision, free vs. Pro tier) and writes `docs/features/snap-a-meal/00-brief.md`.
2. **Wave 1 (Parallel)**:
   - `pm-manager` → `01-prd.md` (P0/P1 stories, acceptance criteria, KPIs, edge cases)
   - `legal-manager` → `02-legal-boundaries.md` (camera consent, photo retention limits, "estimates only — not medical advice" disclaimers, App Store rules)
   - **Director Gate 1** resolves any PM vs. Legal conflicts.
3. **Wave 2 (Parallel)**:
   - `ux-manager` → `03-ux-spec.md` (fits into existing app nav/components, includes Legal disclaimers)
   - `sales-manager` → `04-gtm-launch-kit.md` (App Store/Play Store copy, screenshot storyboards, social posts obeying Legal boundaries)
   - **Director Gate 2** verifies UX & Sales compliance.
4. **Mandatory VP Sign-Off Pause**: Director presents an Executive Review Packet with links to PRD + Legal + UX + GTM and **stops before SWE writes any code** so there is zero wasted effort.
5. **Wave 3 (Post-Approval)**: You reply *"Approved, build it."* `swe-manager` splits code into non-overlapping `swe-worker` tracks, runs `qa-critic` (tests + security/privacy/telemetry audit), and delivers `05-eng-delivery.md` + tested code.

## Two-Tier Institutional Memory & `/teach` Department Knowledge

Memory and authoritative docs are split into **two isolated tiers** so product/enterprise rules never leak across unrelated repositories:

| Tier | Location | Rule IDs | Best For |
| :--- | :--- | :--- | :--- |
| **Project-Local** (Team-shared via Git) | `<repo>/.agents/company-org-memory/`<br>`<repo>/.agents/knowledge/<dept>/` | `P-G-001`, `P-LG-001`, `P-UX-001`, ... | Product-specific legal docs, UX design systems, SWE RFCs, and team rules (overrides Global on conflict). |
| **Global** (Cross-project) | `~/.gemini/config/company-org-memory/`<br>`~/.gemini/config/company-org-memory/knowledge/<dept>/` | `G-001`, `LG-001`, `UX-001`, ... | Personal/company-wide defaults across all repos (survives plugin updates). |

### Teach Any Department From Company / Product Docs (`/teach`)
Onboard Legal, UX, PM, Sales, or SWE onto PDFs, Markdown handbooks, or live Google Docs / Confluence / Notion URLs (via connected MCP plugins) without hitting Antigravity's 24 KB rule cap:
```text
/teach legal ./docs/privacy-handbook.pdf
/teach ux https://docs.google.com/document/d/...
/teach swe ./docs/architecture-standards.md --global
```
`/teach` automatically updates a concise `<dept>/INDEX.md` (with file or live-URL pointers), distills enforceable red lines into memory, and registers optional mechanical hard bans.

### Automatic Learning & Instant Undo
- **Auto-Capture**: Say *"Never push to GitHub without my consent"* or *"In this repo, never store meal photos over 24h"*. Lifecycle hooks (`PreInvocation` + `Stop`) trigger `memory-steward`, persisting the rule and replying in one line:
  > `Learned [P-LG-001] (project | legal, swe): Never store meal photos over 24h — say "undo P-LG-001" to revert.`
- **Deterministic Hard Bans**: Strict rules with `--ban-pattern` are enforced across **both** project and global tiers by `PreToolUse` (`hard-bans.json`).
- **Instant Atomic Undo**: Say **`undo P-LG-001`**, **`undo LG-001`**, or **`undo last rule`**. `P-*` IDs automatically revert from project memory; non-prefixed IDs revert from global memory; `last` reverts whichever tier changed most recently.

## Included Components

| Type | Count | Names |
| :--- | :---: | :--- |
| **Primary Agents (`mainAgent: true`)** | 2 | `delegator` (`flash`), `director` (`pro`) |
| **Department Managers** | 5 | `pm-manager`, `legal-manager`, `ux-manager`, `sales-manager`, `swe-manager` (`pro`) |
| **Workers & QA** | 4 | `research-worker`, `content-worker`, `swe-worker` (`flash`), `qa-critic` (`pro`) |
| **Skills** | 5 | `triage-routing`, `feature-pipeline`, `memory-steward`, `teach`, `approval-rubric` |
| **Always-On Rules** | 1 | `rules/AGENTS.md` |
| **Lifecycle Hooks** | 4 | `SessionStart`, `PreInvocation`, `PreToolUse`, `Stop` (`hooks.json`) |
