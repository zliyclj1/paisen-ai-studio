import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  ImageGenerationService,
  GenerateImageDto,
  BatchGenerateDto,
} from './image-generation.service';

@Controller('ai-generation')
@UseGuards(JwtAuthGuard)
export class ImageGenerationController {
  constructor(private imageGenerationService: ImageGenerationService) {}

  // 单张生成
  @Post('generate')
  async generateImage(
    @Body() body: Omit<GenerateImageDto, 'userId'>,
    @Request() req,
  ) {
    // 🔍 调试日志：查看收到的请求数据
    console.log('\n📥 控制器收到的请求数据:');
    console.log('   body:', JSON.stringify(body, null, 2));
    console.log('   sourceImageId:', body.sourceImageId);
    console.log('   userId:', req.user.id);

    return this.imageGenerationService.generateImage({
      ...body,
      userId: req.user.id,
    });
  }

  // 批量生成
  @Post('batch-generate')
  async batchGenerate(
    @Body() body: Omit<BatchGenerateDto, 'userId'>,
    @Request() req,
  ) {
    return this.imageGenerationService.batchGenerate({
      ...body,
      userId: req.user.id,
    });
  }

  // 获取任务状态
  @Get('task/:taskId')
  async getTaskStatus(@Param('taskId') taskId: string) {
    return this.imageGenerationService.getTaskStatus(taskId);
  }

  // 获取当前用户的任务列表
  @Get('tasks')
  async getUserTasks(@Request() req) {
    return this.imageGenerationService.getUserTasks(req.user.id);
  }
}
