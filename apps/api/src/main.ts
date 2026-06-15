import "reflect-metadata"
import { NestFactory } from "@nestjs/core"
import { EffectValidationPipe } from "@plexq/effect-schema-validation"
import { AppModule } from "./app.module.ts"

const bootstrap = async (): Promise<void> => {
  const app = await NestFactory.create(AppModule)
  // One global pipe validates every DTO-annotated body/param/query against its Effect Schema.
  app.useGlobalPipes(new EffectValidationPipe())
  const port = process.env.PORT ?? 3000
  await app.listen(port)
}

void bootstrap()
