import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { ImagesService } from './images.service';
import { ImagesController } from './images.controller';
import { v4 as uuidv4 } from 'uuid';
import { existsSync, mkdirSync } from 'fs';

@Module({
  imports: [
    MulterModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        storage: diskStorage({
          destination: (req: any, file, cb) => {
            const userId = req.user?.id || 'anonymous';
            const taskId = uuidv4();
            const uploadDir = join(
              process.cwd(),
              configService.get('UPLOAD_DIR', '../../uploads'),
              userId,
              'original',
              taskId,
            );

            if (!existsSync(uploadDir)) {
              mkdirSync(uploadDir, { recursive: true });
            }

            req['taskId'] = taskId;
            cb(null, uploadDir);
          },
          filename: (req, file, cb) => {
            const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
            cb(null, uniqueName);
          },
        }),
        limits: {
          fileSize: configService.get('MAX_FILE_SIZE', 10485760), // 10MB
        },
        fileFilter: (req, file, cb) => {
          const allowedMimes = configService
            .get('ALLOWED_MIME_TYPES', 'image/jpeg,image/png,image/webp,image/gif')
            .split(',');

          if (allowedMimes.includes(file.mimetype)) {
            cb(null, true);
          } else {
            cb(new Error('不支持的文件类型'), false);
          }
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ImagesController],
  providers: [ImagesService],
})
export class ImagesModule {}
