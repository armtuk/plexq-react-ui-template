import { Body, Controller, Get, Param, ParseIntPipe, Post } from "@nestjs/common"
import type { Cat } from "./cat.schema.ts"
import { CatsService } from "./cats.service.ts"
import { CreateCatDto } from "./create-cat.dto.ts"

@Controller("cats")
export class CatsController {
  constructor(readonly cats: CatsService) {}

  // `body` arrives already decoded by EffectValidationPipe: validated, excess keys
  // dropped, the `breed` default applied — so the handler sees a clean CreateCat.
  @Post()
  create(@Body() body: CreateCatDto): Cat {
    return this.cats.create(body)
  }

  @Get()
  findAll(): ReadonlyArray<Cat> {
    return this.cats.findAll()
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number): Cat {
    return this.cats.findOne(id)
  }
}
