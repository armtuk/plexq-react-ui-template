# 5. CircleCI for continuous integration

- **Status:** Accepted — 2026-06-11
- **Deciders:** Alex Turner.
- **Scope:** CI provider and pipeline shape.

## Context

GitHub Actions is the path-of-least-resistance default for a GitHub-hosted repo. CircleCI
was chosen to match the owner's existing tooling, hooks, and operational experience across
projects; the pipeline itself is provider-portable (install → lint → typecheck → build).

## Decision

Use **CircleCI** (`.circleci/config.yml`, config v2.1). One `ci` workflow: `lint` and
`typecheck` run in parallel, `build` runs after both pass. The `cimg/node:24` image has no
native pnpm, so pnpm is enabled via corepack and the **pnpm store** (not `node_modules`) is
cached, keyed on the `pnpm-lock.yaml` checksum. `pnpm install --frozen-lockfile` keeps CI
honest against the lockfile. Status checks report to GitHub and gate Renovate automerge.

## Consequences

- **Positive:** matches the owner's established CI operations; clean job-level parallelism;
  store-level caching is robust against dependency tree changes.
- **Negative (accepted):** a second service to connect for a GitHub repo; smaller
  marketplace than GitHub Actions; contributors are less likely to know the config format.
- **Neutral:** the pipeline is three shell commands — migrating providers later is cheap.

## Links

- [CircleCI config reference](https://circleci.com/docs/configuration-reference/)
- Decision record: `.claude/cache/decisions.md` (user chose CircleCI over the GitHub Actions recommendation)
