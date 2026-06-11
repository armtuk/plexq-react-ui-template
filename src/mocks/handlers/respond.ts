import { Either, ParseResult, Schema } from "effect"
import { HttpResponse } from "msw"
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
