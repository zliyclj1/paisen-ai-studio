import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VisionAnalyzer, ImageAnalysisResult } from '../ai-providers/vision-analyzer';
import { MoonshotClient } from '../ai-providers/moonshot-client';
import { McpClientService } from './mcp-client.service';
import { PlaywrightPublisherService } from './playwright-publisher.service';
import { ImageUploadService } from '../image-upload/image-upload.service';
import { Subject, Observable } from 'rxjs';
import { MessageEvent } from '@nestjs/common';

export interface GenerateXhsContentDto {
  imageId: string; // 要分析的图片ID
  userId: string;
}

export interface XhsContentResult {
  imageId: string;
  imageUrl: string;
  publicImageUrl?: string; // 公共图床URL
  analysis: ImageAnalysisResult;
  content: string; // 完整的小红书文案
  title: string;
  hashtags: string[];
  trendingTopics: string[]; // 热门话题
}

export interface PublishLogEvent {
  type: 'log' | 'progress' | 'step' | 'complete' | 'error';
  message: string;
  step?: number;
  totalSteps?: number;
  timestamp: string;
}

@Injectable()
export class XiaohongshuService {
  private visionAnalyzer: VisionAnalyzer;
  private moonshotClient: MoonshotClient;
  private publishLogSubject = new Subject<MessageEvent>();

  constructor(
    private prisma: PrismaService,
    private mcpClient: McpClientService,
    private playwrightPublisher: PlaywrightPublisherService,
    private imageUploadService: ImageUploadService,
  ) {
    // 优先使用 Moonshot AI (Kimi) API Key
    const moonshotApiKey = process.env.MOONSHOT_API_KEY;
    const openrouterApiKey = process.env.OPENROUTER_API_KEY || 'mock-api-key';

    if (moonshotApiKey) {
      // 使用 Moonshot AI (Kimi)
      this.visionAnalyzer = new VisionAnalyzer(moonshotApiKey, 'moonshot');
      this.moonshotClient = new MoonshotClient(moonshotApiKey);
      console.log('✅ XiaohongshuService 使用 Moonshot AI (Kimi)');
    } else {
      // 回退到 OpenRouter
      this.visionAnalyzer = new VisionAnalyzer(openrouterApiKey, 'openrouter');
      this.moonshotClient = new MoonshotClient('mock-api-key'); // 创建一个占位客户端
      console.log('⚠️  未找到 MOONSHOT_API_KEY，回退到 OpenRouter');
    }
  }

  /**
   * 获取发布日志流
   */
  getPublishLogStream(): Observable<MessageEvent> {
    return this.publishLogSubject.asObservable();
  }

  /**
   * 发送日志事件
   */
  private emitLog(event: PublishLogEvent) {
    this.publishLogSubject.next({
      data: event,
    } as MessageEvent);
  }

  /**
   * 生成小红书内容
   */
  async generateContent(dto: GenerateXhsContentDto): Promise<XhsContentResult> {
    console.log('\n📱 开始生成小红书内容...');
    console.log('   图片ID:', dto.imageId);

    // 1. 获取图片信息
    const image = await this.prisma.image.findUnique({
      where: { id: dto.imageId },
    });

    if (!image) {
      throw new Error('图片不存在');
    }

    console.log('   图片路径:', image.originalPath);

    // 2. 分析图片内容
    console.log('\n🔍 第一步：分析图片内容...');
    const analysis = await this.visionAnalyzer.analyzeImage(image.originalPath);
    console.log('   ✅ 图片分析完成');
    console.log('   - 鞋子风格:', analysis.shoeStyle);
    console.log('   - 场景:', analysis.scene);
    console.log('   - 氛围:', analysis.mood);

    // 3. 获取相关热门话题
    console.log('\n🔥 第二步：获取热门话题...');
    const trendingTopics = await this.getTrendingTopics(analysis);
    console.log('   ✅ 获取到', trendingTopics.length, '个热门话题');

    // 4. 生成完整的小红书文案
    console.log('\n✍️ 第三步：生成小红书文案...');
    const content = await this.generateXhsContent(analysis, trendingTopics);
    console.log('   ✅ 文案生成完成');

    // 5. 上传图片到公共图床
    console.log('\n📤 第四步：上传图片到图床...');
    let publicImageUrl: string | undefined;

    try {
      // 构建完整的本地文件路径
      // 如果路径已经包含完整路径（以 /Users 或 /home 开头），直接使用
      // 否则，拼接项目根目录
      const fullImagePath = image.originalPath.startsWith('/Users/') || image.originalPath.startsWith('/home/')
        ? image.originalPath
        : `/Users/wuzhengle/paisen-ai-studio${image.originalPath}`;

      console.log('   本地图片路径:', fullImagePath);

      const uploadResult = await this.imageUploadService.uploadImage(fullImagePath);

      if (uploadResult.success && uploadResult.url) {
        publicImageUrl = uploadResult.url;
        console.log('   ✅ 图片上传成功:', publicImageUrl);
      } else {
        console.warn('   ⚠️  图片上传失败:', uploadResult.error);
        console.warn('   将使用本地图片URL');
      }
    } catch (error) {
      console.error('   ❌ 图片上传异常:', error);
      console.warn('   将使用本地图片URL');
    }

    // 6. 返回结果
    return {
      imageId: dto.imageId,
      imageUrl: image.originalPath,
      publicImageUrl, // 添加公共图床URL
      analysis,
      content,
      title: analysis.xiaohongshuTitle,
      hashtags: analysis.xiaohongshuHashtags,
      trendingTopics,
    };
  }

  /**
   * 获取鞋类相关的热门话题
   * 使用 Kimi AI 生成模拟热门话题
   */
  private async getTrendingTopics(analysis: ImageAnalysisResult): Promise<string[]> {
    try {
      const prompt = `基于以下运动鞋图片的分析结果，生成8个当前小红书最热门的相关话题标签：

图片信息：
- 鞋子类型：${analysis.shoeStyle}
- 颜色：${analysis.shoeColor}
- 场景：${analysis.scene}
- 氛围：${analysis.mood}

要求：
1. 必须以#开头
2. 要符合小红书用户的搜索习惯
3. 要包含流行的穿搭、时尚、生活方式相关话题
4. 每个话题要简短有力，3-6个字
5. 只返回JSON数组，格式：["#话题1", "#话题2", ...]

请生成：`;

      const response = await this.moonshotClient.generateText({
        prompt: prompt,
        model: 'moonshot-v1-8k',
      });

      // 解析响应
      if (response.choices && response.choices.length > 0) {
        const content = response.choices[0].message?.content;
        let textContent = '';

        if (typeof content === 'string') {
          textContent = content;
        } else if (Array.isArray(content)) {
          for (const part of content) {
            if (part.type === 'text' && part.text) {
              textContent += part.text;
            }
          }
        }

        // 提取 JSON 数组
        const jsonMatch = textContent.match(/\[[\s\S]*?\]/);
        if (jsonMatch) {
          const topics = JSON.parse(jsonMatch[0]);
          return topics;
        }
      }
    } catch (error) {
      console.error('获取热门话题失败:', error);
    }

    // 如果失败，返回默认话题
    return [
      '#运动鞋穿搭',
      '#时尚博主',
      '#街拍look',
      '#穿搭灵感',
      '#潮流单品',
      '#好物分享',
      '#OOTD',
      '#鞋控',
    ];
  }

  /**
   * 生成完整的小红书文案
   */
  private async generateXhsContent(
    analysis: ImageAnalysisResult,
    trendingTopics: string[],
  ): Promise<string> {
    try {
      const prompt = `请基于以下图片分析结果，生成一篇适合小红书发布的种草文案：

图片分析：
- 描述：${analysis.description}
- 鞋子类型：${analysis.shoeStyle}
- 颜色：${analysis.shoeColor}
${analysis.shoeBrand ? `- 品牌：${analysis.shoeBrand}` : ''}
- 场景：${analysis.scene}
- 模特：${analysis.modelInfo || '无'}
- 氛围：${analysis.mood}

热门话题：${trendingTopics.join(' ')}

要求：
1. 开头要吸引眼球，可以用emoji
2. 要有个人化的口吻，像朋友分享
3. 突出鞋子的亮点和穿搭搭配
4. 包含使用场景和搭配建议
5. 自然地融入热门话题标签
6. 结尾要有互动性（如：你们觉得呢？）
7. 总长度150-250字
8. 多用emoji增加趣味性

请生成文案：`;

      const response = await this.moonshotClient.generateText({
        prompt: prompt,
        model: 'moonshot-v1-8k',
        temperature: 0.8,
      });

      // 解析响应
      if (response.choices && response.choices.length > 0) {
        const content = response.choices[0].message?.content;

        if (typeof content === 'string') {
          return content;
        } else if (Array.isArray(content)) {
          let textContent = '';
          for (const part of content) {
            if (part.type === 'text' && part.text) {
              textContent += part.text;
            }
          }
          return textContent;
        }
      }
    } catch (error) {
      console.error('生成文案失败:', error);
    }

    // 如果失败，返回基础文案
    return `✨${analysis.xiaohongshuTitle}

${analysis.description}

这双${analysis.shoeStyle}真的太好看了！${analysis.shoeColor}的配色超级百搭，${analysis.scene}都能轻松hold住💯

${trendingTopics.slice(0, 5).join(' ')}

你们觉得怎么样？评论区聊聊！👇`;
  }

  /**
   * 批量生成小红书内容
   */
  async batchGenerateContent(imageIds: string[], userId: string) {
    const results = [];

    for (const imageId of imageIds) {
      try {
        const result = await this.generateContent({ imageId, userId });
        results.push(result);
      } catch (error) {
        console.error(`生成失败 ${imageId}:`, error);
        results.push({
          imageId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return results;
  }

  /**
   * 发布到小红书（使用Playwright完全自动化 + 反检测）
   * 强制拦截远程图床URL
   */
  async publishToXiaohongshu(params: {
    title: string;
    content: string;
    imageUrl: string;
    tags: string[];
    userId: string;
  }) {
    try {
      console.log('\n📤 准备发布到小红书（Playwright自动化 + 反检测）...');
      console.log('   标题:', params.title);
      console.log('   内容长度:', params.content.length);
      console.log('   图片:', params.imageUrl);
      console.log('   标签:', params.tags);

      // 🔥 关键保护：检测远程图床 URL，避免下载超时
      if (params.imageUrl.startsWith('http://') || params.imageUrl.startsWith('https://')) {
        console.error('❌ 检测到远程图片URL（可能是图床链接）');
        console.error('   远程URL:', params.imageUrl);
        console.error('   原因：imgbb等图床在中国大陆可能无法访问，会导致下载超时');

        return {
          success: false,
          message: '❌ 不支持远程图片URL\n\n请使用本地图片路径。\n\n如果您看到此错误，请：\n1. 刷新浏览器（Cmd+Shift+R 或 Ctrl+F5）\n2. 重新选择图片并生成内容\n3. 再次尝试发布',
        };
      }

      // 发送开始事件
      this.emitLog({
        type: 'log',
        message: '📤 开始发布到小红书...',
        timestamp: new Date().toISOString(),
      });

      this.emitLog({
        type: 'log',
        message: `标题: ${params.title}`,
        timestamp: new Date().toISOString(),
      });

      this.emitLog({
        type: 'log',
        message: `内容长度: ${params.content.length} 字符`,
        timestamp: new Date().toISOString(),
      });

      this.emitLog({
        type: 'log',
        message: `图片: ${params.imageUrl}`,
        timestamp: new Date().toISOString(),
      });

      // 使用 Playwright 自动化发布，并传入日志回调
      const result = await this.playwrightPublisher.publish(
        {
          title: params.title,
          content: params.content,
          images: [params.imageUrl],
          tags: params.tags,
        },
        // 日志回调函数
        (message: string, step?: number) => {
          this.emitLog({
            type: step ? 'step' : 'log',
            message,
            step,
            totalSteps: 7,
            timestamp: new Date().toISOString(),
          });
        }
      );

      if (result.success) {
        console.log('✅ 发布流程完成!');

        this.emitLog({
          type: 'complete',
          message: '✅ 发布流程完成!',
          timestamp: new Date().toISOString(),
        });

        return {
          success: true,
          message: '使用Playwright自动化发布成功（已启用反检测）',
          data: result.data,
        };
      } else {
        console.error('❌ 发布失败:', result.error);

        this.emitLog({
          type: 'error',
          message: `❌ 发布失败: ${result.error}`,
          timestamp: new Date().toISOString(),
        });

        return {
          success: false,
          message: result.error || '发布失败',
        };
      }
    } catch (error) {
      console.error('发布到小红书失败:', error);

      const errorMessage = error instanceof Error ? error.message : '发布失败';
      this.emitLog({
        type: 'error',
        message: `❌ 发布异常: ${errorMessage}`,
        timestamp: new Date().toISOString(),
      });

      return {
        success: false,
        message: errorMessage,
      };
    }
  }

  /**
   * 检查小红书登录状态（直接使用MCP工具）
   */
  async checkXhsLoginStatus() {
    try {
      console.log('\n🔍 检查小红书登录状态（通过MCP工具）...');

      const result = await this.mcpClient.checkLoginStatus();

      return {
        success: true,
        isLoggedIn: result.isLoggedIn,
        message: result.message,
      };
    } catch (error) {
      console.error('检查登录状态失败:', error);
      return {
        success: false,
        isLoggedIn: false,
        message: error instanceof Error ? error.message : '检查登录状态失败',
      };
    }
  }
}
