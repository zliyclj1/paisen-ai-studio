import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PromptBuilderService } from './prompt-builder.service';
import { NanoBananaProvider } from '../ai-providers/nanobanana.provider';
import { FluxProvider } from '../ai-providers/flux.provider';
import { StableDiffusionProvider } from '../ai-providers/stable-diffusion.provider';
import { MidjourneyProvider } from '../ai-providers/midjourney.provider';
import { DallEProvider } from '../ai-providers/dalle.provider';
import { BaseAIProvider, AIGenerationRequest } from '../ai-providers/base.provider';
import { AiTaskType, AiTaskStatus, ImageCategory, ImageStatus } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import axios from 'axios';
import imageSize from 'image-size';

export interface GenerateImageDto {
  sourceImageId?: string; // 白底鞋图ID（可选）
  tagIds: string[]; // 选择的标签ID
  numImages?: number; // 生成数量：1, 4, 8, 12
  quality?: 'standard' | 'high' | 'ultra';
  model?: string; // AI模型选择: nanobanana, flux, etc.
  userId: string;
}

export interface BatchGenerateDto {
  sourceImageIds: string[]; // 多个白底鞋图ID
  tagIds: string[]; // 统一使用的标签
  numImagesPerShoe?: number; // 每个鞋图生成数量
  quality?: 'standard' | 'high' | 'ultra';
  userId: string;
}

@Injectable()
export class ImageGenerationService {
  private nanoBananaProvider: NanoBananaProvider;
  private fluxProvider: FluxProvider;
  private stableDiffusionProvider: StableDiffusionProvider;
  private midjourneyProvider: MidjourneyProvider;
  private dallEProvider: DallEProvider;

  constructor(
    private prisma: PrismaService,
    private promptBuilder: PromptBuilderService,
  ) {
    // 从环境变量读取 API Keys，如果未配置则使用 mock-api-key 进行测试
    // 优先使用 OpenRouter API Key
    const openRouterKey = process.env.OPENROUTER_API_KEY || process.env.NANOBANANA_API_KEY || 'mock-api-key';
    const fluxKey = process.env.FLUX_API_KEY || 'mock-api-key';
    const stableDiffusionKey = process.env.STABLE_DIFFUSION_API_KEY || 'mock-api-key';
    const midjourneyKey = process.env.MIDJOURNEY_API_KEY || 'mock-api-key';
    const openaiKey = process.env.OPENAI_API_KEY || 'mock-api-key';

    // 初始化所有 AI Provider
    this.nanoBananaProvider = new NanoBananaProvider(openRouterKey);
    this.fluxProvider = new FluxProvider(fluxKey);
    this.stableDiffusionProvider = new StableDiffusionProvider(stableDiffusionKey);
    this.midjourneyProvider = new MidjourneyProvider(midjourneyKey);
    this.dallEProvider = new DallEProvider(openaiKey);
  }

  // 根据模型名称获取对应的provider
  private getProvider(model?: string): BaseAIProvider {
    switch (model) {
      case 'flux':
        return this.fluxProvider;
      case 'stable-diffusion':
        return this.stableDiffusionProvider;
      case 'midjourney':
        return this.midjourneyProvider;
      case 'dall-e':
        return this.dallEProvider;
      case 'nanobanana':
      default:
        return this.nanoBananaProvider;
    }
  }

  // 单张生成
  async generateImage(dto: GenerateImageDto) {
    // 🔍 调试日志：查看 Service 收到的数据
    console.log('\n📦 Service 层收到的数据:');
    console.log('   dto:', JSON.stringify(dto, null, 2));
    console.log('   sourceImageId:', dto.sourceImageId);
    console.log('   sourceImageId 类型:', typeof dto.sourceImageId);
    console.log('   sourceImageId 是否为空:', !dto.sourceImageId);

    // 1. 验证源图片(可选)
    let sourceImage = null;
    if (dto.sourceImageId) {
      sourceImage = await this.prisma.image.findUnique({
        where: { id: dto.sourceImageId },
      });

      console.log('   ✅ 找到源图片:', sourceImage?.originalPath);

      if (!sourceImage) {
        throw new Error('源图片不存在');
      }

      // 允许使用任何类别的图片作为源图片
    } else {
      console.log('   ⚠️ 没有提供 sourceImageId，将使用纯文生图模式');
    }

    // 2. 创建 AI 任务
    const task = await this.prisma.aiTask.create({
      data: {
        type: AiTaskType.IMAGE_GENERATION,
        status: AiTaskStatus.PENDING,
        userId: dto.userId,
        selectedTags: dto.tagIds,
        batchSize: dto.numImages || 1,
        progress: 0,
        input: {
          sourceImageId: dto.sourceImageId,
          tagIds: dto.tagIds,
          numImages: dto.numImages || 1,
          quality: dto.quality || 'high',
          model: dto.model || 'nanobanana',
        },
      },
    });

    // 3. 异步执行生成任务
    this.executeGeneration(task.id, dto).catch(error => {
      console.error(`Generation task ${task.id} failed:`, error);
      this.prisma.aiTask.update({
        where: { id: task.id },
        data: {
          status: AiTaskStatus.FAILED,
          error: error.message,
        },
      });
    });

    return {
      taskId: task.id,
      status: 'pending',
      message: '图像生成任务已创建，正在处理中...',
    };
  }

  // 执行单个生成任务
  private async executeGeneration(taskId: string, dto: GenerateImageDto) {
    try {
      // 更新状态为处理中
      await this.prisma.aiTask.update({
        where: { id: taskId },
        data: { status: AiTaskStatus.PROCESSING, progress: 10 },
      });

      // 1. 构建提示词
      const promptResult = await this.promptBuilder.buildShoePrompt({
        tagIds: dto.tagIds,
        quality: dto.quality,
      });

      await this.prisma.aiTask.update({
        where: { id: taskId },
        data: { progress: 30 },
      });

      // 2. 获取源图片（可选）
      let sourceImage = null;
      if (dto.sourceImageId) {
        sourceImage = await this.prisma.image.findUnique({
          where: { id: dto.sourceImageId },
        });
      }

      // 3. 调用 AI 生成
      const generationRequest: AIGenerationRequest = {
        prompt: promptResult.prompt,
        negativePrompt: promptResult.negativePrompt,
        ...(sourceImage && { imageUrl: sourceImage.originalPath }), // 白底鞋图作为参考（可选）
        numImages: dto.numImages || 1,
        width: promptResult.width || 512,   // 使用解析出的宽度
        height: promptResult.height || 512, // 使用解析出的高度
        steps: 30,
        guidanceScale: 7.5,
      };

      console.log(`\n🚀 开始调用 AI 生成图片...`);
      console.log(`📝 提示词: ${promptResult.prompt}`);
      console.log(`🎨 模型: ${dto.model || 'nanobanana'}`);
      console.log(`📐 图片尺寸: ${generationRequest.width} × ${generationRequest.height}`);
      console.log(`🔢 生成数量: ${dto.numImages || 1}`);

      const provider = this.getProvider(dto.model);
      const result = await provider.generateImage(generationRequest);

      console.log(`\n✅ AI 生成完成`);
      console.log(`📊 返回图片数量: ${result.images.length}`);
      result.images.forEach((img, index) => {
        const preview = img.substring(0, 200);
        console.log(`   图片 ${index + 1} 前200字符: ${preview}...`);
        console.log(`   图片 ${index + 1} 总长度: ${img.length} 字符`);

        if (img.startsWith('data:image')) {
          console.log(`   ✓ Base64 格式 (带data:前缀)`);
        } else if (img.startsWith('http')) {
          console.log(`   ✓ URL 格式`);
        } else if (/^[A-Za-z0-9+/=]+$/.test(img.substring(0, 100))) {
          console.log(`   ✓ 可能是纯Base64格式 (无前缀)`);
        } else {
          console.log(`   ⚠️ 未知格式`);
          console.log(`   完整内容: ${img}`);
        }
      });

      await this.prisma.aiTask.update({
        where: { id: taskId },
        data: { progress: 70 },
      });

      // 4. 保存生成的图片
      const savedImages = await this.saveGeneratedImages(
        result.images,
        dto.sourceImageId,
        dto.userId,
        taskId,
        promptResult,
        provider,
      );

      await this.prisma.aiTask.update({
        where: { id: taskId },
        data: { progress: 90 },
      });

      // 5. 更新任务状态为完成
      await this.prisma.aiTask.update({
        where: { id: taskId },
        data: {
          status: AiTaskStatus.COMPLETED,
          progress: 100,
          output: {
            generatedImageIds: savedImages.map(img => img.id),
            prompt: promptResult.prompt,
            tags: promptResult.selectedTags,
            cost: result.cost,
          },
          completedAt: new Date(),
        },
      });

      return savedImages;
    } catch (error) {
      throw error;
    }
  }

  // 保存生成的图片
  private async saveGeneratedImages(
    imageUrls: string[],
    sourceImageId: string | undefined,
    userId: string,
    taskId: string,
    promptResult: any,
    provider: BaseAIProvider,
  ) {
    // 使用项目根目录的 uploads 文件夹（与静态文件服务配置一致）
    const uploadDir = path.join(process.cwd(), '..', '..', 'uploads', 'generated');
    await fs.mkdir(uploadDir, { recursive: true });

    const savedImages = [];

    for (let i = 0; i < imageUrls.length; i++) {
      const imageUrl = imageUrls[i];
      const filename = `generated-${Date.now()}-${i}.png`;
      const filepath = path.join(uploadDir, filename);
      const relativePath = `/uploads/generated/${filename}`;

      let fileSize = 0;
      let width = 512;   // 默认值（如果无法读取）
      let height = 512;  // 默认值（如果无法读取）

      try {
        let buffer: Buffer | null = null;

        // 处理 base64 格式的图片（带 data: 前缀）
        if (imageUrl.startsWith('data:image')) {
          // 支持各种图片格式：png, jpeg, svg+xml 等
          const matches = imageUrl.match(/^data:image\/([\w+.-]+);base64,(.+)$/);
          if (matches) {
            const imageType = matches[1];
            const base64Data = matches[2];
            buffer = Buffer.from(base64Data, 'base64');
            console.log(`✅ 识别为 base64 图片 (${imageType}): ${filename}`);
          }
        }
        // 处理远程 URL 图片
        else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
          const response = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: 30000,
          });
          buffer = Buffer.from(response.data, 'binary');
          console.log(`✅ 下载远程图片: ${filename}`);
        }
        // 尝试作为纯 base64 字符串处理（无前缀）
        else if (/^[A-Za-z0-9+/=]+$/.test(imageUrl)) {
          try {
            buffer = Buffer.from(imageUrl, 'base64');
            console.log(`✅ 识别为纯 base64 图片 (无前缀): ${filename}`);
          } catch (e) {
            console.error(`❌ base64 解码失败: ${(e as Error).message || e}`);
          }
        }
        // 未知格式
        else {
          console.error(`❌ 未知图片格式，长度: ${imageUrl.length}`);
          console.error(`   前200字符: ${imageUrl.substring(0, 200)}`);
          if (imageUrl.length < 500) {
            console.error(`   完整内容: ${imageUrl}`);
          }
        }

        // 如果成功解析了buffer，保存文件
        if (buffer && buffer.length > 0) {
          await fs.writeFile(filepath, buffer);
          fileSize = buffer.length;

          // 读取实际图片尺寸
          try {
            const dimensions = imageSize(filepath);
            if (dimensions.width && dimensions.height) {
              width = dimensions.width;
              height = dimensions.height;
              console.log(`✅ 读取图片实际尺寸: ${width} × ${height}`);
            } else {
              console.log(`⚠️ 无法读取图片尺寸，使用默认值: ${width} × ${height}`);
            }
          } catch (sizeError) {
            console.error(`⚠️ 读取图片尺寸失败:`, sizeError);
            console.log(`   使用默认尺寸: ${width} × ${height}`);
          }

          console.log(`✅ 保存图片成功: ${filename}, 大小: ${fileSize} bytes, 尺寸: ${width}×${height}`);
        } else {
          console.error(`❌ 无法生成有效的图片buffer: ${filename}`);
          // 创建一个占位符文件
          await fs.writeFile(filepath, '');
        }
      } catch (error) {
        console.error(`❌ 保存图片失败 ${filename}:`, error);
        // 创建一个空文件作为占位符
        await fs.writeFile(filepath, '');
      }

      const savedImage = await this.prisma.image.create({
        data: {
          originalPath: relativePath,
          category: ImageCategory.GENERATED_SHOE,
          width,
          height,
          size: fileSize,
          mimeType: 'image/png',
          userId,
          taskId,
          ...(sourceImageId && { sourceImageId }),
          status: ImageStatus.COMPLETED,
          aiMetadata: {
            prompt: promptResult.prompt,
            negativePrompt: promptResult.negativePrompt,
            tags: promptResult.selectedTags,
            model: provider.name,
            provider: provider.provider,
          },
        },
      });

      savedImages.push(savedImage);
    }

    return savedImages;
  }

  // 获取任务状态
  async getTaskStatus(taskId: string) {
    const task = await this.prisma.aiTask.findUnique({
      where: { id: taskId },
      include: {
        images: {
          where: {
            category: ImageCategory.GENERATED_SHOE,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!task) {
      throw new Error('任务不存在');
    }

    return {
      id: task.id,
      type: task.type,
      status: task.status,
      progress: task.progress,
      error: task.error,
      input: task.input,
      output: task.output,
      images: task.images,
      createdAt: task.createdAt,
      completedAt: task.completedAt,
    };
  }

  // 获取用户的任务列表
  async getUserTasks(userId: string) {
    const tasks = await this.prisma.aiTask.findMany({
      where: { userId },
      include: {
        images: {
          where: {
            category: ImageCategory.GENERATED_SHOE,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      data: tasks,
      total: tasks.length,
    };
  }

  // 批量生成
  async batchGenerate(dto: BatchGenerateDto) {
    // 创建批量任务
    const task = await this.prisma.aiTask.create({
      data: {
        type: AiTaskType.BATCH_GENERATION,
        status: AiTaskStatus.PENDING,
        userId: dto.userId,
        selectedTags: dto.tagIds,
        batchSize: dto.sourceImageIds.length * (dto.numImagesPerShoe || 1),
        progress: 0,
        input: {
          sourceImageIds: dto.sourceImageIds,
          tagIds: dto.tagIds,
          numImagesPerShoe: dto.numImagesPerShoe || 1,
          quality: dto.quality || 'high',
        },
      },
    });

    // 异步执行批量生成
    this.executeBatchGeneration(task.id, dto).catch(error => {
      console.error(`Batch generation task ${task.id} failed:`, error);
      this.prisma.aiTask.update({
        where: { id: task.id },
        data: {
          status: AiTaskStatus.FAILED,
          error: error.message,
        },
      });
    });

    return {
      taskId: task.id,
      status: 'pending',
      totalImages: dto.sourceImageIds.length,
      imagesPerShoe: dto.numImagesPerShoe || 1,
      totalToGenerate: dto.sourceImageIds.length * (dto.numImagesPerShoe || 1),
      message: '批量生成任务已创建，正在处理中...',
    };
  }

  // 执行批量生成
  private async executeBatchGeneration(taskId: string, dto: BatchGenerateDto) {
    const total = dto.sourceImageIds.length;
    let completed = 0;

    await this.prisma.aiTask.update({
      where: { id: taskId },
      data: { status: AiTaskStatus.PROCESSING },
    });

    for (const sourceImageId of dto.sourceImageIds) {
      try {
        // 为每个源图片生成
        const singleDto: GenerateImageDto = {
          sourceImageId,
          tagIds: dto.tagIds,
          numImages: dto.numImagesPerShoe || 1,
          quality: dto.quality,
          userId: dto.userId,
        };

        await this.executeGeneration(taskId, singleDto);

        completed++;
        const progress = Math.floor((completed / total) * 100);

        await this.prisma.aiTask.update({
          where: { id: taskId },
          data: { progress },
        });
      } catch (error) {
        console.error(`Failed to generate for ${sourceImageId}:`, error);
        // 继续处理其他图片
      }
    }

    await this.prisma.aiTask.update({
      where: { id: taskId },
      data: {
        status: AiTaskStatus.COMPLETED,
        progress: 100,
        completedAt: new Date(),
      },
    });
  }
}
