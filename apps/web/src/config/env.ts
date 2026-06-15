import { Either, ParseResult, Schema } from "effect"

/**
 * Every environment variable the app reads, validated in one place at boot.
 * Optional variables use `Schema.optionalWith(…, { default })` — never
 * `Schema.optional` (TanStack/form#1735). Document each variable in .env.example.
 */
const Env = Schema.Struct({
  VITE_API_URL: Schema.optionalWith(Schema.String, { default: () => "/api" }),
  VITE_APP_NAME: Schema.optionalWith(Schema.String, { default: () => "plexq-template" }),
  VITE_API_MOCK: Schema.optionalWith(Schema.BooleanFromString, { default: () => import.meta.env.DEV }),
})
export type Env = typeof Env.Type

export class EnvValidationError extends Error {
  name = "EnvValidationError"

  constructor(issues: string) {
    super(`Invalid environment configuration: ${issues}. Define the variable(s) in your .env file — see .env.example for documentation.`)
  }
}

const formatIssues = (error: ParseResult.ParseError): string =>
  ParseResult.ArrayFormatter.formatErrorSync(error)
    .map((issue) => `${issue.path.join(".")} — ${issue.message}`)
    .join("; ")

const decodeEnv = (raw: unknown): Env =>
  Either.match(Schema.decodeUnknownEither(Env)(raw, { errors: "all" }), {
    onLeft: (error) => {
      throw new EnvValidationError(formatIssues(error))
    },
    onRight: (env) => env,
  })

export const env = decodeEnv(import.meta.env)
