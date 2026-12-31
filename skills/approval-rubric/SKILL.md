---
name: approval-rubric
description: >-
  Director and Manager quality-gate checklists for approving PM PRDs, Legal
  boundaries, UX specs, Sales GTM kits, and SWE engineering deliveries.
---

# Department Approval Rubric

Used by Department Managers to self-check before submission and by the Director at Gates 1, 2, and 3.

## Gate 1A: PM Deliverable (`01-prd.md`)
- [ ] Aligns with `00-brief.md` and every active Global + PM institutional policy.
- [ ] Clear separation of `P0` (must-have), `P1` (nice-to-have), and explicit **Non-Goals**.
- [ ] Every `P0` requirement has objective, testable acceptance criteria.
- [ ] Edge cases covered (offline, permissions denied, invalid inputs, empty states, errors).
- [ ] Zero unresolved contradictions with `02-legal-boundaries.md`.

## Gate 1B: Legal Deliverable (`02-legal-boundaries.md`)
- [ ] Aligns with every active Global + Legal institutional policy.
- [ ] Clearly distinguishes **Hard Blockers** from **Mitigable Risks** (with compliant alternatives).
- [ ] Explicit, actionable requirements split by downstream owner: **UX**, **Sales**, and **SWE**.
- [ ] Privacy, consent, data retention, platform store rules, IP/licensing, and domain-specific claims addressed.
- [ ] Any VP business-risk acceptance items clearly flagged.

## Gate 2A: UX Deliverable (`03-ux-spec.md`)
- [ ] Aligns with every active Global + UX institutional policy.
- [ ] Cites real existing files, navigation patterns, and design tokens from the current codebase (not a generic greenfield mockup).
- [ ] Covers happy path + loading, empty, error, and permission-denied states.
- [ ] Incorporates every UX consent prompt, disclaimer, and opt-out mandated by `02-legal-boundaries.md`.
- [ ] Actionable enough that SWE can build without guessing layout or microcopy.

## Gate 2B: Sales / GTM Deliverable (`04-gtm-launch-kit.md`)
- [ ] Aligns with every active Global + Sales institutional policy.
- [ ] Includes App Store / Play Store updates, screenshot storyboards, in-app/lifecycle promo copy, and social posts.
- [ ] Screenshot storyboards accurately reflect `03-ux-spec.md` (never advertising unbuilt features).
- [ ] Passes 100% of Marketing/claims restrictions from `02-legal-boundaries.md`.

## Gate 3: SWE Delivery (`05-eng-delivery.md`) — Post-VP Sign-Off Only
- [ ] `.pipeline-state.json` confirms `vpApprovedForSwe: true` prior to code edits (for `full-org` features).
- [ ] All `P0` acceptance criteria and KPI telemetry events from `01-prd.md` implemented cleanly.
- [ ] All Legal engineering constraints (retention, consent, disclaimers, privacy) verified in code.
- [ ] Security audit clean: no hardcoded secrets, proper auth/authorization, validated inputs, no PII leaks.
- [ ] Matches `03-ux-spec.md` flows, states, and microcopy.
- [ ] Independent `qa-critic` ran real build/lint/test commands and returned `VERDICT: PASS`.
