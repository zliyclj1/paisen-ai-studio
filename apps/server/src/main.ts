import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get('PORT', 3001);
  const apiPrefix = configService.get('API_PREFIX', 'api');
  const corsOrigin = configService.get('CORS_ORIGIN', 'http://localhost:3000');

  // 配置静态文件服务 - 提供上传的图片
  // 从 apps/server 向上2级到项目根目录，再进入 uploads
  const uploadsPath = join(process.cwd(), '..', '..', 'uploads');
  app.useStaticAssets(uploadsPath, {
    prefix: '/uploads/',
  });

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // CORS 配置
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  // API 前缀
  app.setGlobalPrefix(apiPrefix);

  await app.listen(port);
  console.log(`🚀 服务器启动成功: http://localhost:${port}/${apiPrefix}`);
  console.log(`📁 静态文件目录: ${uploadsPath}`);
  console.log(`✨ 后端服务器已启动并监听端口 ${port}`);
}

bootstrap();
