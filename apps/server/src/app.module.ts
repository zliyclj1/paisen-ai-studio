import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ImagesModule } from './images/images.module';
import { TagsModule } from './tags/tags.module';
import { ImageGenerationModule } from './ai-generation/image-generation.module';
import { XiaohongshuModule } from './xiaohongshu/xiaohongshu.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ImagesModule,
    TagsModule,
    ImageGenerationModule,
    XiaohongshuModule,
  ],
})
export class AppModule {}
