import { createEffectDto } from "@plexq/effect-schema-validation"
import { CreateCat } from "./cat.schema.ts"

/**
 * The DTO the controller annotates its `@Body()` with. Extending `createEffectDto`
 * plants `CreateCat` as a static on the class so `EffectValidationPipe` can recover
 * and apply it; the instance type is the decoded `CreateCat`.
 */
export class CreateCatDto extends createEffectDto(CreateCat) {}
