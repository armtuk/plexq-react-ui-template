# src/config/

Boot-time configuration. `env.ts` validates `import.meta.env` with Effect Schema at module
load — the app fails loudly, before any render, on a missing or invalid variable, with an
error that names it.

Adding a variable:

1. Add it to the `Env` struct (`Schema.optionalWith(…, { default })` if optional — never
   `Schema.optional`, see TanStack/form#1735).
2. Document it in `.env.example`.
3. Read it via `import { env } from "~/config/env.ts"` — never touch `import.meta.env`
   anywhere else.
