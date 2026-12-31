---
name: triage-routing
description: >-
  Classifies incoming VP requests into three execution tracks (quick-fix,
  fast-track, or full-org) so small fixes bypass unnecessary management layers
  while major features get full cross-functional review and VP sign-off.
---

# Request Triage & Routing SOP

Use this decision matrix whenever a new request arrives from the VP.

## Step 1: Always Check Institutional Memory First
Run:
```bash
node ~/.gemini/config/plugins/company-org/scripts/memory.mjs export-context
```
If the VP's message contains a durable directive, refusal, or undo request, invoke `memory-steward` immediately before routing.

## Step 2: Classify Into One of 3 Tracks

| Track | Signals / Examples | Route | VP Pre-Build Pause? |
| :--- | :--- | :--- | :--- |
| **`quick-fix`** | Single bug fix, typo, small CSS/UI tweak, lint/test fix, small isolated refactor, dependency bump (1–4 files, no privacy/legal/GTM impact) | Delegate **directly to `swe-worker`** (or `swe-manager` if 5+ files or risky). Run real tests, report back concisely. | No (unless destructive or ambiguous) |
| **`fast-track`** | Small internal feature, new API endpoint, developer tooling, minor UX addition with no legal/monetization/App Store impact | Delegate to `pm-manager` (concise 1-page mini-PRD) -> `swe-manager` (+ `qa-critic`). | Quick confirmation only if requirements are ambiguous |
| **`full-org`** | User-facing feature (e.g., *Snap-a-Meal*), camera/health/PII data, monetization/paywall, App Store/marketing launch, multi-screen UX change | Hand off to **`director`** to run full `feature-pipeline` (Wave 1 PM + Legal -> Wave 2 UX + Sales -> **Mandatory VP Sign-Off** -> Wave 3 SWE + QA). | **YES — Mandatory hard stop before SWE writes code** |

## Step 3: Override Rules
- **When in doubt on privacy, health, payments, or external user claims**: ALWAYS escalate to `full-org` so Legal reviews before code is written.
- **Explicit VP override wins**: If the VP says *"quick fix"* or *"full org"*, follow their explicit track immediately.
- **Transparency**: Always state the chosen track in 1 short line (e.g., `Track: quick-fix -> routing directly to swe-worker.`) so the VP can override instantly if they want deeper review.
