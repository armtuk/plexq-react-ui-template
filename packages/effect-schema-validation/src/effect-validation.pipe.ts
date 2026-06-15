import { type ArgumentMetadata, BadRequestException, Injectable, type PipeTransform } from "@nestjs/common"
import { Either, ParseResult, Schema } from "effect"

/** A DTO class (metatype) that carries an Effect `Schema` as a static, i.e. produced by `createEffectDto`. */
interface SchemaCarrier {
  readonly effectSchema: Schema.Schema<unknown, unknown>
}

const carriesSchema = (metatype: ArgumentMetadata["metatype"]): metatype is NonNullable<ArgumentMetadata["metatype"]> & SchemaCarrier =>
  typeof metatype === "function" && "effectSchema" in metatype && Schema.isSchema(metatype.effectSchema)

/** Shape of the `BadRequestException` body this pipe throws on a validation failure. */
export interface EffectValidationError {
  readonly statusCode: number
  readonly error: "Bad Request"
  readonly message: ReadonlyArray<string>
}

/**
 * A NestJS `PipeTransform` that validates the incoming value against the Effect
 * `Schema` carried by the parameter's DTO class (see {@link createEffectDto}).
 *
 * Mirrors `@anatine/zod-nestjs`'s `ZodValidationPipe`:
 * - the schema is recovered from `metadata.metatype` (the DTO class), never injected;
 * - params with no carried schema (primitives, untyped) pass through untouched;
 * - on success the **decoded** value is returned (excess keys dropped, transforms applied);
 * - on failure a `400 Bad Request` is thrown with one `"path: message"` string per issue,
 *   formatted via `ParseResult.ArrayFormatter` (every issue, not just the first).
 *
 * Register it like any pipe — globally (`app.useGlobalPipes(new EffectValidationPipe())`),
 * per-controller/handler (`@UsePipes(EffectValidationPipe)`), or per-param.
 */
@Injectable()
export class EffectValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const { metatype } = metadata
    if (!carriesSchema(metatype)) return value

    const decoded = Schema.decodeUnknownEither(metatype.effectSchema, { errors: "all" })(value)

    return Either.match(decoded, {
      onLeft: (parseError) => {
        const message = ParseResult.ArrayFormatter.formatErrorSync(parseError).map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        throw new BadRequestException({ statusCode: 400, error: "Bad Request", message } satisfies EffectValidationError)
      },
      onRight: (validated) => validated,
    })
  }
}
