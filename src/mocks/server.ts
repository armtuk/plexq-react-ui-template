import { setupServer } from "msw/node"
import { handlers } from "~/mocks/handlers/index.ts"

/** Node-side mock API (vitest unit project). Lifecycle lives in src/test/setup.node.ts. */
export const server = setupServer(...handlers)
