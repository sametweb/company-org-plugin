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

## Auto-Learning Institutional Memory with Easy Undo

Persistent memory lives outside the read-only plugin folder at `~/.gemini/config/company-org-memory/` so it survives plugin updates and applies across every project:

- **Automatic Capture**: Say *"Never push to GitHub without my consent"* or *"Never claim guaranteed weight loss in marketing copy"*. Lifecycle hooks (`PreInvocation` + `Stop`) trigger `memory-steward`, persisting the rule to the scoped department(s) and replying in one line:
  > `Learned [LG-001] (legal, sales): Never claim guaranteed weight loss — say "undo LG-001" to revert.`
- **Deterministic Hard Bans**: Strict rules registered with `--ban-pattern` are enforced mechanically by the `PreToolUse` hook (`hard-bans.json`), blocking violating commands or file writes before they happen.
- **Instant Atomic Undo**: Say **`undo LG-001`** or **`undo last rule`** (or run `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs undo last`). Snapshots restore prior state and lift matching hard bans cleanly.

## Included Components

| Type | Count | Names |
| :--- | :---: | :--- |
| **Primary Agents (`mainAgent: true`)** | 2 | `delegator` (`flash`), `director` (`pro`) |
| **Department Managers** | 5 | `pm-manager`, `legal-manager`, `ux-manager`, `sales-manager`, `swe-manager` (`pro`) |
| **Workers & QA** | 4 | `research-worker`, `content-worker`, `swe-worker` (`flash`), `qa-critic` (`pro`) |
| **Skills** | 4 | `triage-routing`, `feature-pipeline`, `memory-steward`, `approval-rubric` |
| **Always-On Rules** | 1 | `rules/AGENTS.md` |
| **Lifecycle Hooks** | 4 | `SessionStart`, `PreInvocation`, `PreToolUse`, `Stop` (`hooks.json`) |
