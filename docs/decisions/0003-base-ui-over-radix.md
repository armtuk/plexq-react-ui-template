# 3. Base UI over Radix as the shadcn/ui primitive layer

- **Status:** Accepted — 2026-06-11
- **Deciders:** Alex Turner.
- **Scope:** the unstyled primitive library under shadcn/ui components.

## Context

shadcn/ui supports two primitive libraries: Radix (the historical default) and **Base UI**
(`@base-ui/react`, GA v1.x since Dec 2025 — MUI-backed, built by ex-Radix/Floating-UI
authors). Radix's maintenance cadence has slowed since the WorkOS acquisition, while Base UI
ships actively and carries first-class `Field`/form primitives Radix never grew.
`pingdotgg/t3code` — the highest-signal full-scale reference for this stack — runs shadcn on
Base UI with the `base-mira` style.

## Decision

Initialize shadcn/ui on **Base UI** primitives (`components.json` `"style": "base-mira"`).
Components carry the `data-slot` attribute convention, compose classes through `cn`
(clsx + tailwind-merge), and use no `forwardRef` (React 19 ref-as-prop) and no `asChild`
(Base UI uses `render` props instead).

## Consequences

- **Positive:** actively maintained primitives; native `Field` primitives that pair with
  TanStack Form; explicit render-prop composition; t3code as a proven full-scale reference.
- **Negative:** the community example pool is still Radix-flavored, so snippets need
  translation (e.g. `asChild` → `render`); Base UI is younger than Radix in the wild.
- **Fallback:** shadcn supports Radix from the same CLI — if Base UI stalls, components can
  be re-generated on Radix and diffed; the `data-slot`/`cn`/CVA conventions are identical.

## Links

- [shadcn Base UI changelog](https://ui.shadcn.com/docs/changelog/2026-01-base-ui)
- [Base UI releases](https://base-ui.com/react/overview/releases)
- Decision record: `.claude/cache/decisions.md` (2026-06-10 round)
