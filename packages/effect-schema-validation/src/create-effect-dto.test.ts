import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import { createEffectDto } from "./create-effect-dto.ts"

const CreateCat = Schema.Struct({ name: Schema.NonEmptyString, age: Schema.Int })

describe("createEffectDto", () => {
  it("carries the schema as a static field the pipe can recover", () => {
    class CreateCatDto extends createEffectDto(CreateCat) {}
    expect(CreateCatDto.effectSchema).toBe(CreateCat)
  })

  it("exposes the static on subclasses (inheritance survives `extends`)", () => {
    class CreateCatDto extends createEffectDto(CreateCat) {}
    expect("effectSchema" in CreateCatDto).toBe(true)
    expect(Schema.isSchema(CreateCatDto.effectSchema)).toBe(true)
  })
})
