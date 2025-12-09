import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ImagesService, ImageListQuery } from './images.service';
import sizeOf from 'image-size';

@Controller('images')
export class ImagesController {
  constructor(private imagesService: ImagesService) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: Express.Multer.File, @Request() req) {
    if (!file) {
      throw new BadRequestException('请上传文件');
    }

    const dimensions = sizeOf(file.path);

    // 将绝对路径转换为相对于uploads目录的路径
    // file.path 类似: /Users/.../paisen-ai-studio/apps/server/../../uploads/userId/original/taskId/filename.png
    // 提取 /uploads/... 部分
    const uploadsIndex = file.path.indexOf('/uploads/');
    const relativePath = uploadsIndex >= 0
      ? file.path.substring(uploadsIndex)
      : file.path;

    const image = await this.imagesService.create({
      originalPath: relativePath,
      width: dimensions.width,
      height: dimensions.height,
      size: file.size,
      mimeType: file.mimetype,
      userId: req.user.id,
      // taskId: req['taskId'], // V0.1 暂不使用 AiTask 功能
    });

    return image;
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async list(@Query() query: ImageListQuery, @Request() req) {
    return this.imagesService.findAll({
      ...query,
      userId: req.user.id,
    });
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    return this.imagesService.findById(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async delete(@Param('id') id: string, @Request() req) {
    return this.imagesService.delete(id, req.user.id);
  }
}
