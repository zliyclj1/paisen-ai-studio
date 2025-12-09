import { Controller, Post, Body, UseGuards, Request, Get, Sse, MessageEvent } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { XiaohongshuService, GenerateXhsContentDto } from './xiaohongshu.service';
import { Observable } from 'rxjs';

@Controller('xiaohongshu')
@UseGuards(JwtAuthGuard)
export class XiaohongshuController {
  constructor(private xiaohongshuService: XiaohongshuService) {}

  // 生成单张图片的小红书内容
  @Post('generate')
  async generateContent(
    @Body() body: Omit<GenerateXhsContentDto, 'userId'>,
    @Request() req,
  ) {
    console.log('📱 收到生成小红书内容请求:', body);
    return this.xiaohongshuService.generateContent({
      ...body,
      userId: req.user.id,
    });
  }

  // 批量生成
  @Post('batch-generate')
  async batchGenerate(
    @Body() body: { imageIds: string[] },
    @Request() req,
  ) {
    return this.xiaohongshuService.batchGenerateContent(
      body.imageIds,
      req.user.id,
    );
  }

  // 发布到小红书
  @Post('publish')
  async publishToXiaohongshu(
    @Body() body: {
      title: string;
      content: string;
      imageUrl: string;
      tags: string[];
    },
    @Request() req,
  ) {
    console.log('📤 收到发布小红书请求:', body);
    return this.xiaohongshuService.publishToXiaohongshu({
      ...body,
      userId: req.user.id,
    });
  }

  // 检查小红书登录状态
  @Get('login-status')
  async checkLoginStatus() {
    return this.xiaohongshuService.checkXhsLoginStatus();
  }

  // SSE 端点 - 实时推送发布进度
  @Sse('publish-stream')
  publishStream(@Request() req): Observable<MessageEvent> {
    return this.xiaohongshuService.getPublishLogStream();
  }
}
