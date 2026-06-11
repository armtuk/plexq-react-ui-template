# 6. React Compiler deliberately omitted

- **Status:** Accepted — 2026-06-11
- **Deciders:** Alex Turner.
- **Scope:** build pipeline; memoization discipline across the codebase.

## Context

React Compiler 1.0 auto-memoizes components at build time and is increasingly common in new
React 19 projects. This template, however, is a **teaching artifact**: it exists to
demonstrate judgment, including when memoization is and is not worth writing. Auto-memoization
hides exactly the decisions the template is meant to teach, masks the cost of incorrect
dependencies, and constrains library choices (e.g. react-hook-form v7 breaks under the
compiler — moot here, but indicative).

## Decision

Do **not** enable React Compiler. The template demonstrates manual memoization discipline:
derive-in-render first, `useMemo`/`useCallback` only where measurably warranted, and
component decomposition (variant primitives, slot composition) as the primary performance
tool. `@vitejs/plugin-react` v6 (Oxc, no Babel) keeps the build pipeline compiler-free.

## Consequences

- **Positive:** render behavior is explicit and inspectable; the guidance "compute during
  render, memoize only when measured" stays observable in the code; no Babel stage in an
  otherwise Babel-free Vite 8/Oxc pipeline.
- **Negative (accepted):** forgoes free re-render elimination; contributors must exercise
  the discipline the template documents.
- **Revisit if:** the template's scope changes from teaching artifact to product baseline.

## Links

- Decision record: `.claude/cache/decisions.md` (user chose omission)
