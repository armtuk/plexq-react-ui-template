---
id: RUT-90
title: Auth Flows & Account Pages
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Story: Auth Flows & Account Pages

## Definition

### User story
As a user managing my account
I want complete register / recover / verify flows and a place to view and change my account details
So that the template demonstrates the full credible auth surface, not just a login form.

### Acceptance criteria
- Register page: TanStack Form + **Effect Schema** (password rules surfaced as live hints, not just errors), async username/email-taken validation (debounced, MSW-backed), success → email-verify step.
- Email verify: code-entry page fed by a mock "sent" code (MSW exposes it deterministically for tests/demo); resend with cooldown; wrong/expired code sad paths localized.
- Forgot password: request page (always-success response to avoid account enumeration — documented) and token-gated reset page; invalid/expired token sad path; successful reset lands on login with toast.
- Profile page (gated): displays user info from Query (loader-fed); avatar placeholder, roles visible.
- Account settings (gated, multi-section): change email (re-verify flow) and change password (current-password check, MSW sad path for wrong password); sections navigable and individually savable with dirty tracking.
- All five surfaces: localized, axe-clean, behavior-tested (happy + sad paths) in browser mode; one E2E journey covers register → verify → login.
- Failure modes per page enumerated in tests: invalid token, expired code, wrong current password, taken email, network 500 (toast + preserved input).

### Notes / Open questions
- These flows exercise forms heavily by design — they are the template's reference examples of TanStack Form patterns beyond login. Validators are Effect Schema via `Schema.standardSchemaV1` (ADR 0001; use `optionalWith`).
- Distinct from RUT-95 (client/org settings JSON editor) — this is per-user account management.
- Email "sending" is mock-only; the docs page should map each flow to its real-provider equivalent (Clerk/OIDC).
