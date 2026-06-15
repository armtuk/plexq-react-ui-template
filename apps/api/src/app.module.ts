import { Module } from "@nestjs/common"
import { CatsController } from "./cats/cats.controller.ts"
import { CatsService } from "./cats/cats.service.ts"

@Module({
  controllers: [CatsController],
  providers: [CatsService],
})
export class AppModule {}
