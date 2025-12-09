import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface PromptBuildOptions {
  tagIds: string[];
  basePrompt?: string;
  style?: string;
  quality?: 'standard' | 'high' | 'ultra';
}

export interface BuildPromptResult {
  prompt: string;
  negativePrompt: string;
  selectedTags: Array<{
    id: string;
    label: string;
    promptEn: string;
    weight: number;
  }>;
  width?: number;  // 新增：解析出的图片宽度
  height?: number; // 新增：解析出的图片高度
}

@Injectable()
export class PromptBuilderService {
  constructor(private prisma: PrismaService) {}

  async buildPrompt(options: PromptBuildOptions): Promise<BuildPromptResult> {
    // 获取选中的标签
    const tags = await this.prisma.tag.findMany({
      where: {
        id: { in: options.tagIds },
        enabled: true,
      },
      orderBy: { weight: 'desc' },
    });

    if (tags.length === 0) {
      throw new Error('未找到有效的标签');
    }

    // 查找SIZE类型的标签并解析尺寸
    const sizeTag = tags.find(tag => tag.type === 'SIZE');
    let width = 512;  // 默认宽度
    let height = 512; // 默认高度

    if (sizeTag) {
      console.log(`\n📐 检测到SIZE标签: ${sizeTag.label}`);
      const dimensions = this.parseSizeTag(sizeTag.label);
      if (dimensions) {
        width = dimensions.width;
        height = dimensions.height;
        console.log(`   ✅ 解析出尺寸: ${width} × ${height}`);
      } else {
        console.log(`   ⚠️  无法解析尺寸，使用默认值: ${width} × ${height}`);
      }
    } else {
      console.log(`\n⚠️  未选择SIZE标签，使用默认尺寸: ${width} × ${height}`);
    }

    // 不要完全过滤SIZE标签，而是分开处理
    // SIZE标签的尺寸通过width/height参数控制，但英文描述仍然加入prompt
    const weightedPrompts = tags.map(tag => {
      // 权重越高，在提示词中越靠前
      return tag.promptEn;
    });

    // 构建基础提示词
    let basePrompt = options.basePrompt || 'A beautiful photo of sneakers being worn';

    // 添加质量相关的提示词
    const qualityPrompts: Record<string, string> = {
      standard: 'high quality, detailed',
      high: 'high quality, highly detailed, professional photography',
      ultra: 'ultra high quality, extremely detailed, professional studio photography, 8k',
    };

    const quality = options.quality || 'high';
    const qualityPrompt = qualityPrompts[quality];

    // 组合提示词
    const combinedPrompt = [
      basePrompt,
      ...weightedPrompts,
      options.style || '',
      qualityPrompt,
      'masterpiece',
    ].filter(Boolean).join(', ');

    // 构建负面提示词（避免生成不想要的元素）
    const negativePrompt = [
      'low quality',
      'blurry',
      'distorted',
      'ugly',
      'bad anatomy',
      'bad proportions',
      'watermark',
      'text',
      'logo',
      'cropped',
      'out of frame',
    ].join(', ');

    return {
      prompt: combinedPrompt,
      negativePrompt,
      selectedTags: tags.map(tag => ({
        id: tag.id,
        label: tag.label,
        promptEn: tag.promptEn,
        weight: tag.weight,
      })),
      width,
      height,
    };
  }

  /**
   * 解析SIZE标签的尺寸
   * 支持的格式:
   * - "720×960" -> { width: 720, height: 960 }
   * - "1080×1440（高清）" -> { width: 1080, height: 1440 }
   * - "3:4 竖版（推荐）" -> { width: 768, height: 1024 }
   * - "1:1 正方形" -> { width: 1024, height: 1024 }
   * - "9:16 竖屏" -> { width: 720, height: 1280 }
   */
  private parseSizeTag(label: string): { width: number; height: number } | null {
    // 尝试匹配像素格式: 720×960
    const pixelMatch = label.match(/(\d+)\s*[×x]\s*(\d+)/);
    if (pixelMatch) {
      return {
        width: parseInt(pixelMatch[1]),
        height: parseInt(pixelMatch[2]),
      };
    }

    // 尝试匹配比例格式: 3:4, 1:1, 9:16等
    const ratioMatch = label.match(/(\d+)\s*:\s*(\d+)/);
    if (ratioMatch) {
      const widthRatio = parseInt(ratioMatch[1]);
      const heightRatio = parseInt(ratioMatch[2]);

      // 根据比例计算合适的像素尺寸
      if (widthRatio === 1 && heightRatio === 1) {
        // 1:1 正方形
        return { width: 1024, height: 1024 };
      } else if (widthRatio === 3 && heightRatio === 4) {
        // 3:4 竖版
        return { width: 768, height: 1024 };
      } else if (widthRatio === 4 && heightRatio === 3) {
        // 4:3 横版
        return { width: 1024, height: 768 };
      } else if (widthRatio === 9 && heightRatio === 16) {
        // 9:16 竖屏
        return { width: 720, height: 1280 };
      } else if (widthRatio === 16 && heightRatio === 9) {
        // 16:9 横屏
        return { width: 1280, height: 720 };
      } else {
        // 其他比例，使用基准值计算
        const baseSize = 256; // 基准尺寸
        return {
          width: widthRatio * baseSize,
          height: heightRatio * baseSize,
        };
      }
    }

    return null;
  }

  // 为鞋图生成专用提示词
  async buildShoePrompt(options: PromptBuildOptions & { shoeDescription?: string }): Promise<BuildPromptResult> {
    const baseResult = await this.buildPrompt(options);

    // 添加鞋类特定的提示词前缀
    const shoePrompt = [
      'cute style photo',
      'person wearing fashionable sneakers',
      options.shoeDescription || '',
      baseResult.prompt,
    ].filter(Boolean).join(', ');

    return {
      ...baseResult,
      prompt: shoePrompt,
    };
  }

  // 批量构建提示词（用于批量生成）
  async buildBatchPrompts(
    options: PromptBuildOptions[],
  ): Promise<BuildPromptResult[]> {
    return Promise.all(options.map(opt => this.buildPrompt(opt)));
  }
}
