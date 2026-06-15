import "reflect-metadata"
import { type ArgumentMetadata, BadRequestException } from "@nestjs/common"
import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import { createEffectDto } from "./create-effect-dto.ts"
import { type EffectValidationError, EffectValidationPipe } from "./effect-validation.pipe.ts"

const CreateCat = Schema.Struct({ name: Schema.NonEmptyString, age: Schema.Int })
class CreateCatDto extends createEffectDto(CreateCat) {}

const bodyMeta = (metatype: ArgumentMetadata["metatype"]): ArgumentMetadata => ({ type: "body", metatype, data: undefined })

const pipe = new EffectValidationPipe()

describe("EffectValidationPipe", () => {
  it("returns the decoded value and drops excess keys on valid input", () => {
    const result = pipe.transform({ name: "Tom", age: 3, mischief: "high" }, bodyMeta(CreateCatDto))
    expect(result).toEqual({ name: "Tom", age: 3 })
  })

  it("throws a 400 with one formatted message per issue on invalid input", () => {
    let thrown: BadRequestException | undefined
    try {
      pipe.transform({ name: "", age: 1.5 }, bodyMeta(CreateCatDto))
    } catch (error) {
      thrown = error as BadRequestException
    }

    expect(thrown).toBeInstanceOf(BadRequestException)
    const response = thrown?.getResponse() as EffectValidationError
    expect(response.statusCode).toBe(400)
    expect(response.message).toHaveLength(2)
    expect(response.message.some((m) => m.startsWith("name:"))).toBe(true)
    expect(response.message.some((m) => m.startsWith("age:"))).toBe(true)
  })

  it("passes the value through untouched when the metatype carries no schema", () => {
    expect(pipe.transform("hello", bodyMeta(String))).toBe("hello")
    expect(pipe.transform(42, bodyMeta(undefined))).toBe(42)
  })
})
