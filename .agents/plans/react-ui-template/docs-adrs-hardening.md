---
id: RUT-96
title: Documentation, ADRs & Hardening
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-10
---

# Story: Documentation, ADRs & Hardening

## Definition

### User story
As a developer adopting the template
I want the rationale behind every major choice written down, and confidence the whole codebase passes its own bar
So that the template teaches judgment (not just code) and stays trustworthy as a reference.

### Acceptance criteria
- `docs/` suite (bulletproof-react model): structure, routing+data-loading, auth, forms, i18n, a11y, testing, error-handling, mock-API, upgrades — each short, linking to the in-repo example that demonstrates it.
- `docs/decisions/` complete: ADRs (Nygard format: context/decision/consequences/alternatives) for every researched choice — Base UI over Radix, Lexical over Plate/TipTap, TanStack Form over RHF, i18next retained, Playwright + Vitest browser mode over Cypress/jsdom, Biome over ESLint, Zustand, mock-first auth, MSW+@mswjs/data, CircleCI, React Compiler omitted, dnd-kit/Recharts/xyflow picks.
- Upgrade playbook: how Renovate is configured, how to evaluate major-version PRs, known pinned/ignored packages and why; verified by a dry-run `renovate-config-validator`.
- Hardening sweep with documented results: knip (no dead code/deps), full axe audit across every route, i18n completeness check (no missing keys in any locale; no hardcoded strings — pseudo-locale or lint pass), bundle-size report with per-route code-splitting verified, Lighthouse a11y score recorded.
- README finalized: what/why/quickstart, page tour with screenshots, decision-matrix table linking to ADRs, "using this as your starter" guide.
- Failure modes: each audit is wired into CI where feasible (axe in E2E already; knip and i18n checks as CI steps) so regressions fail builds after this story.

### Notes / Open questions
- ADRs should be drafted incrementally in earlier stories (seeded in RUT-86); this story consolidates, fills gaps, and cross-links — it must not be the first time rationale is written.
- Decide at /plan-story whether a deployed demo (static build with MSW, e.g. CloudFront per react.md) is in scope here or a follow-up feature.
