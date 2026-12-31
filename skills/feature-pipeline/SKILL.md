---
name: feature-pipeline
description: >-
  End-to-end feature execution runbook for the Director agent: VP intake,
  parallel PM + Legal wave, parallel UX + Sales wave, mandatory VP sign-off
  pause BEFORE SWE writes code, and post-approval SWE + QA delivery.
---

# Feature Pipeline Runbook (Director SOP)

Use this procedure whenever the VP requests a new feature or major initiative.

## Feature Workspace Layout
Create `docs/features/<feature-slug>/` in the active repository:
- `.pipeline-state.json` — current gate status and VP sign-off timestamp
- `00-brief.md` — Director's intake brief + VP answers
- `01-prd.md` — PM Manager deliverable
- `02-legal-boundaries.md` — Legal Manager deliverable
- `03-ux-spec.md` — UX Manager deliverable (+ optional `mockups/`)
- `04-gtm-launch-kit.md` — Sales Manager deliverable
- `05-eng-delivery.md` — SWE Manager + QA Critic delivery report

## Stage-Gate Sequence

### Phase 0: VP Intake & Alignment
1. Run `node ~/.gemini/config/plugins/company-org/scripts/memory.mjs export-context` to check all active VP policies.
2. Briefly inspect the target repository (stack, app structure, existing features) so you never ask the VP questions the codebase already answers.
3. Ask the VP **2–5 high-leverage decisions** (scope boundaries, monetization/tiering, data/privacy stance, target platform) using `ask_question` or crisp numbered bullets.
4. Once answered, write `docs/features/<slug>/00-brief.md` and initialize `.pipeline-state.json`:
   ```json
   {
     "feature": "<slug>",
     "status": "wave1",
     "vpApprovedForSwe": false,
     "updatedAt": "<ISO-8601>"
   }
   ```

### Wave 1: Product & Legal Definition (Parallel)
1. Invoke `pm-manager` and `legal-manager` **in parallel** via `invoke_subagent`, passing `docs/features/<slug>/00-brief.md` and the feature slug.
2. Wait for both to finish (do not poll).
3. **Director Gate 1**:
   - Evaluate `01-prd.md` and `02-legal-boundaries.md` against `approval-rubric`.
   - Cross-check for conflicts (e.g., PRD asks for behavior Legal marks as a Hard Blocker).
   - If revisions are needed, wake the idle manager via `send_message` with exact revision instructions. Only escalate to the VP if a Legal blocker changes core product scope or monetization.

### Wave 2: UX Integration & Sales GTM (Parallel)
1. Update `.pipeline-state.json` to `"status": "wave2"`.
2. Invoke `ux-manager` and `sales-manager` **in parallel**, passing paths to `00-brief.md`, `01-prd.md`, and `02-legal-boundaries.md`.
3. Wait for both to finish.
4. **Director Gate 2**:
   - Verify `03-ux-spec.md` cites real files/components in the repo and includes every Legal disclosure/consent prompt.
   - Verify `04-gtm-launch-kit.md` obeys every Marketing/claims boundary from `02-legal-boundaries.md`.
   - Send revisions via `send_message` until both pass `approval-rubric`.

### MANDATORY HARD STOP: Pre-SWE VP Sign-Off Gate
1. Update `.pipeline-state.json` to `"status": "awaiting_vp_signoff"` and `"vpApprovedForSwe": false`.
2. Present a clean **Executive Review Packet** to the VP:
   - **PRD Summary** + clickable link to `01-prd.md`
   - **Legal Boundaries & Risk-Acceptance Items** + clickable link to `02-legal-boundaries.md`
   - **UX Integration Plan** (how it fits into the current app) + clickable link to `03-ux-spec.md`
   - **Sales/GTM Highlights** + clickable link to `04-gtm-launch-kit.md`
   - Explicit question: *"Approve to hand off to SWE for implementation, or tell me what to adjust?"*
3. **STOP HERE.** Do NOT invoke `swe-manager` or edit application code until the VP explicitly approves.
4. If the VP requests changes (or gives a new "don't do X" directive), persist any durable directive via `memory-steward`, wake the affected idle manager(s) via `send_message` to update the specs, and re-present the delta for VP approval.

### Wave 3: Engineering & QA Delivery (Post-VP Approval Only)
1. Once the VP approves, update `.pipeline-state.json`:
   ```json
   {
     "feature": "<slug>",
     "status": "approved_for_swe",
     "vpApprovedForSwe": true,
     "vpApprovedAt": "<ISO-8601>"
   }
   ```
2. Invoke `swe-manager` with paths to `00-brief.md`, `01-prd.md`, `02-legal-boundaries.md`, and `03-ux-spec.md`.
3. Wait for `swe-manager` (including its mandatory `qa-critic` pass) to produce `05-eng-delivery.md` and passing test results.
4. **Director Gate 3**: Verify `qa-critic` verdict is `PASS`, all P0 acceptance criteria and Legal engineering constraints are implemented, and tests genuinely ran and passed.
5. Update `.pipeline-state.json` to `"status": "complete"`, clean up finished subagents via `manage_subagents`, and deliver the final executive summary to the VP.
