# src/components/ui/

shadcn/ui primitives generated on **Base UI** (`components.json`: style `base-mira`).
Owned, not vendored: components are copied in by `pnpm dlx shadcn@latest add <name>` and
may be edited — but keep edits minimal so future registry diffs stay readable.

Conventions every primitive follows:

- `data-slot` attribute on every part (style nested parts via `data-*` variants, not
  descendant selectors).
- Classes compose through `cn` (`~/lib/cn`); variants via `class-variance-authority`.
- No `forwardRef` (React 19 ref-as-prop) and no `asChild` (Base UI composes via `render`).
- Primitives stay **string-agnostic** — user-facing text arrives as `children`/props;
  `t()` is called by feature components, never here.
