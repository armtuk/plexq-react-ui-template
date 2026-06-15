import { Injectable, NotFoundException } from "@nestjs/common"
import type { Cat, CreateCat } from "./cat.schema.ts"

/** In-memory cat store — the template demonstrates the validation pipe, not persistence. */
@Injectable()
export class CatsService {
  readonly #cats: Cat[] = []
  #nextId = 1

  create(input: CreateCat): Cat {
    const cat: Cat = { id: this.#nextId++, ...input }
    this.#cats.push(cat)
    return cat
  }

  findAll(): ReadonlyArray<Cat> {
    return this.#cats
  }

  findOne(id: number): Cat {
    const cat = this.#cats.find((candidate) => candidate.id === id)
    if (cat === undefined) throw new NotFoundException(`Cat ${id} not found`)
    return cat
  }
}
