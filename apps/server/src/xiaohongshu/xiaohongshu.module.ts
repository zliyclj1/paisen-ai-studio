import { Module } from '@nestjs/common';
import { XiaohongshuController } from './xiaohongshu.controller';
import { XiaohongshuService } from './xiaohongshu.service';
import { McpClientService } from './mcp-client.service';
import { PlaywrightPublisherService } from './playwright-publisher.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ImageUploadModule } from '../image-upload/image-upload.module';

@Module({
  imports: [PrismaModule, ImageUploadModule],
  controllers: [XiaohongshuController],
  providers: [XiaohongshuService, McpClientService, PlaywrightPublisherService],
  exports: [XiaohongshuService, McpClientService, PlaywrightPublisherService],
})
export class XiaohongshuModule {}
