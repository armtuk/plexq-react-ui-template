import { Either, ParseResult, Schema } from "effect"
import { HttpResponse } from "msw"
import { decodeMockJwt, isTokenFresh, type MockJwtClaims } from "~/features/auth/jwt.ts"
import { mockApiLog } from "~/mocks/log.ts"

/**
 * Shared persist-side helpers for every handler: the error envelope (mirrors
 * the client's ApiError shape — errors are response values, never throws) and
 * request-body decoding that turns a ParseError into a readable 400.
 */

export const errorResponse = (status: number, message: string): Response => HttpResponse.json({ status, message }, { status })

export interface DecodeRequestSuccess<A> {
  status: "success"
  value: A
}

export interface DecodeRequestFailure {
  status: "failure"
  response: Response
}

export type DecodeRequestResult<A> = DecodeRequestSuccess<A> | DecodeRequestFailure

export const decodeRequestBody =
  <A, I>(schema: Schema.Schema<A, I, never>) =>
  async (request: Request): Promise<DecodeRequestResult<A>> => {
    const body = await request.json().catch(() => undefined)
    return Either.match(Schema.decodeUnknownEither(schema)(body, { errors: "all" }), {
      onLeft: (error) => ({ status: "failure" as const, response: badRequestResponse(body, error) }),
      onRight: (value) => ({ status: "success" as const, value }),
    })
  }

export interface RequireAuthSuccess {
  status: "success"
  claims: MockJwtClaims
}

export interface RequireAuthFailure {
  status: "failure"
  response: Response
}

export type RequireAuthResult = RequireAuthSuccess | RequireAuthFailure

/** Bearer gate for protected endpoints — mirrors DecodeRequestResult: failures are response values, never throws. */
export const requireAuth = (request: Request): RequireAuthResult => {
  const token = bearerTokenOf(request)
  const claims = token === undefined ? undefined : decodeMockJwt(token)
  if (claims === undefined) {
    return { status: "failure", response: errorResponse(401, "Missing or invalid bearer token — obtain one via /api/auth/login") }
  }
  if (!isTokenFresh(claims, Date.now())) {
    return { status: "failure", response: errorResponse(401, "The access token has expired — rotate it via /api/auth/refresh") }
  }
  return { status: "success", claims }
}

const bearerTokenOf = (request: Request): string | undefined => {
  const header = request.headers.get("Authorization")
  return header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined
}

const badRequestResponse = (body: unknown, error: ParseResult.ParseError): Response => {
  const message = `Invalid request body ${truncate(JSON.stringify(body))}: ${formatIssues(error)}`
  mockApiLog("warn", message)
  return errorResponse(400, message)
}

const formatIssues = (error: ParseResult.ParseError): string =>
  ParseResult.ArrayFormatter.formatErrorSync(error)
    .map((issue) => `${issue.path.join(".")} — ${issue.message}`)
    .join("; ")

const truncate = (value: string | undefined, maxLength = 200): string =>
  value === undefined ? "<unparseable JSON>" : value.length <= maxLength ? value : `${value.slice(0, maxLength)}…`
