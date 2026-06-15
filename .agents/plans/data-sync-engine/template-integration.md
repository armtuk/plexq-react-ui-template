---
id: SYN-136
title: "Template integration — sync library as the template's default data layer"
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recHUN95gFvYL7ewY
created: 2026-06-14
updated: 2026-06-14
---

# Story: Template Integration

## Definition

### User story
As a developer scaffolding a new project from plexq-react-ui-template
I want the sync library wired in as the default data layer with a worked example
So that I inherit the partial-replica pattern by default instead of re-deriving data loading per project

### Acceptance criteria
- The template build depends on and initializes the sync library (SYN-135) as its default data layer: cursor persistence, slice subscription, bootstrap on load, live convergence via the changefeed.
- At least one **worked slice/aggregate view** in the template demonstrates the full lifecycle: bootstrap snapshot → render from the replica → converge on changefeed updates → soft-delete pruning → reconciliation — without re-fetching the whole aggregate set on navigation.
- The integration is documented in the template (an ADR / README section) so a new project understands how to declare slices and read from the replica.
- Failure modes shown/handled in the example: offline/disconnected → reads from the last replica state; far-behind cursor → re-bootstrap; transport fallback (websocket → HTTP sync block) is transparent to components.

### Notes / Open questions
- Depends on **SYN-135** (the library) and the back-end protocol (**SYN-133**) for an end-to-end demo; can demo against a mock transport if the live back-end is not yet available.
- Open: which existing template view becomes the worked example (data-tables feature is the natural fit) — decide at `/plan-story`.
- Open: how this composes with the template's current TanStack-Query-based data loading — replace vs layer; decide at `/plan-story`.
- This is the proof that the library is genuinely reusable; the first *production* consumer (the soulofyoga admin) is a separate downstream follow-on, not part of this story.

<!-- ## Plan is filled in later by /plan-story when this story is about to be worked. -->
