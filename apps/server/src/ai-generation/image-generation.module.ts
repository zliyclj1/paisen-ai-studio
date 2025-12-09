import { Module } from '@nestjs/common';
import { ImageGenerationController } from './image-generation.controller';
import { ImageGenerationService } from './image-generation.service';
import { PromptBuilderService } from './prompt-builder.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ImageGenerationController],
  providers: [ImageGenerationService, PromptBuilderService],
  exports: [ImageGenerationService, PromptBuilderService],
})
export class ImageGenerationModule {}
