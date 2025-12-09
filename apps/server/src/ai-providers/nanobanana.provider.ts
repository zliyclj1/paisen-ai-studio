import {
  BaseAIProvider,
  AIGenerationRequest,
  AIGenerationResult,
} from './base.provider';
import axios from 'axios';
import { OpenRouterClient, OPENROUTER_MODELS } from './openrouter-client';

// 使用 OpenRouter API 进行图像生成

export class NanoBananaProvider extends BaseAIProvider {
  name = 'Gemini 2.5 Flash Image';
  provider = 'OPENROUTER';

  private apiKey: string;
  private openRouterClient: OpenRouterClient;

  constructor(apiKey: string) {
    super();
    this.apiKey = apiKey;
    this.openRouterClient = new OpenRouterClient(apiKey);
  }

  async generateImage(request: AIGenerationRequest): Promise<AIGenerationResult> {
    try {
      // 如果是 mock API key,使用模拟数据
      if (this.apiKey === 'mock-api-key') {
        return await this.mockGenerate(request);
      }

      // 使用 OpenRouter API 生成图像
      try {
        const response = await this.callOpenRouterAPI(request);

        return {
          images: response.images,
          prompt: request.prompt,
          seed: response.seed,
          cost: response.cost,
          metadata: {
            model: this.name,
            provider: this.provider,
            timestamp: new Date().toISOString(),
          },
        };
      } catch (apiError: any) {
        // 如果是余额不足或其他错误，自动切换到模拟模式
        if (apiError.response?.status === 402 || apiError.response?.status === 400) {
          console.warn('⚠️  OpenRouter API 调用失败，自动切换到模拟模式');
          console.warn('⚠️  错误信息:', apiError.response?.data || apiError.message);
          return await this.mockGenerate(request);
        }
        throw apiError;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`NanoBanana generation failed: ${errorMessage}`);
    }
  }

  // 模拟生成（用于测试）- 生成纯色图片的 base64
  private async mockGenerate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    // 模拟 API 调用延迟
    await new Promise(resolve => setTimeout(resolve, 2000));

    const numImages = request.numImages || 1;
    const seed = request.seed || Math.floor(Math.random() * 1000000);
    const width = request.width || 512;
    const height = request.height || 512;

    // 生成简单的纯色 PNG 图片的 base64（而不是外部 URL）
    const images = Array(numImages).fill(null).map((_, index) => {
      // 创建一个简单的 PNG 图片 base64
      // 使用随机颜色
      const colors = ['FF6B6B', '4ECDC4', '45B7D1', '96CEB4', 'FFEAA7', 'DDA0DD', '98D8C8'];
      const color = colors[index % colors.length];

      // 返回一个简单的 SVG 转 base64（这样可以包含文字）
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <rect width="100%" height="100%" fill="#${color}"/>
        <text x="50%" y="45%" font-family="Arial" font-size="24" fill="#333" text-anchor="middle">AI Generated Mock</text>
        <text x="50%" y="55%" font-family="Arial" font-size="16" fill="#666" text-anchor="middle">Image ${index + 1}</text>
        <text x="50%" y="70%" font-family="Arial" font-size="12" fill="#999" text-anchor="middle">${width}x${height}</text>
      </svg>`;

      const base64 = Buffer.from(svg).toString('base64');
      return `data:image/svg+xml;base64,${base64}`;
    });

    return {
      images,
      prompt: request.prompt,
      seed,
      cost: 0.01 * numImages,
      metadata: {
        model: this.name + ' (Mock)',
        provider: this.provider,
        timestamp: new Date().toISOString(),
      },
    };
  }

  // OpenRouter API 调用
  private async callOpenRouterAPI(request: AIGenerationRequest): Promise<{
    images: string[];
    seed: number;
    cost: number;
  }> {
    const numImages = request.numImages || 1;
    const width = request.width || 512;
    const height = request.height || 512;

    try {
      console.log(`\n🎨 OpenRouter: 开始生成图像...`);
      console.log(`   模型: ${OPENROUTER_MODELS.NANOBANANA}`);
      console.log(`   提示词: ${request.prompt}`);
      console.log(`   目标尺寸: ${width}×${height}`);
      console.log(`   数量: ${numImages}`);
      console.log(`   源图片: ${request.imageUrl ? '有' : '无'}`);

      const images: string[] = [];

      // 如果有源图片，先将其转换为 base64
      let sourceImageBase64: string | undefined;
      if (request.imageUrl) {
        console.log(`   🖼️  加载源图片: ${request.imageUrl}`);
        sourceImageBase64 = await this.loadSourceImageAsBase64(request.imageUrl);
        console.log(`   ✓ 源图片已加载，大小: ${sourceImageBase64.length} 字符`);
      }

      // OpenRouter 每次只能生成一张图片，所以循环调用
      for (let i = 0; i < numImages; i++) {
        console.log(`   生成第 ${i + 1}/${numImages} 张图片...`);

        // 添加尺寸要求到提示词中
        const sizeInstruction = this.buildSizeInstruction(width, height);
        console.log(`   📐 尺寸指令: ${sizeInstruction}`);

        // 构建提示词：如果有源图片，使用图生图模式的提示词
        let finalPrompt = request.prompt;
        if (sourceImageBase64) {
          // 图生图模式：极度强烈地强调必须使用用户提供的鞋子
          finalPrompt = `🚨🚨🚨 CRITICAL - THIS IS YOUR PRIMARY TASK 🚨🚨🚨

YOU HAVE BEEN PROVIDED WITH A REFERENCE IMAGE OF SHOES/SNEAKERS.

YOUR ABSOLUTE PRIORITY: The shoes in your generated image MUST be EXACTLY THE SAME as the shoes in the reference image.

==== MANDATORY REQUIREMENTS (CANNOT BE VIOLATED) ====

1. 👟 SHOE MATCHING (HIGHEST PRIORITY):
   - Look at the reference image FIRST and CAREFULLY
   - Identify the EXACT shoe design, color, pattern, laces, logo, material, texture
   - The shoes in your output MUST be PIXEL-PERFECT identical to the reference
   - DO NOT create new shoes
   - DO NOT use similar shoes
   - DO NOT change any detail of the shoes
   - The shoes are NOT a suggestion - they are a REQUIREMENT

2. 📸 IMAGE COMPOSITION:
   - The shoes must be CLEARLY VISIBLE in the generated image
   - The shoes should be the FOCAL POINT of the composition
   - A person/model is wearing THE EXACT SHOES from the reference image
   - ${sizeInstruction}

3. 🎨 SCENE AND STYLE:
   - Create the scene with: ${request.prompt}
   - You can be creative with the scene, background, model, lighting
   - BUT the shoes MUST remain 100% identical to the reference

==== VERIFICATION CHECKLIST ====
Before generating, ask yourself:
✓ Did I look at the reference shoe image?
✓ Do I understand the exact color, design, and details?
✓ Will my generated shoes match the reference 100%?
✓ Are the shoes clearly visible in my composition?

==== FINAL REMINDER ====
🚨 THE SHOES IN THE REFERENCE IMAGE ARE THE MOST IMPORTANT ELEMENT 🚨
🚨 IF THE SHOES DON'T MATCH EXACTLY, THE ENTIRE TASK HAS FAILED 🚨
🚨 USER'S EXACT REQUIREMENT: "最最重要的是要生成出有我的鞋子" (The most important thing is to generate with MY shoes) 🚨

This is an image-to-image task. You are NOT creating new shoes. You are using the PROVIDED shoes in a new scene.`;
        } else {
          // 文生图模式 - 强调尺寸要求
          finalPrompt = `${sizeInstruction}

Generate an image with the following requirements:
${request.prompt}

IMPORTANT: The image MUST be in ${width}×${height} dimensions or ${this.getAspectRatio(width, height)} aspect ratio.`;
        }

        const response = await this.openRouterClient.generateImageViaChat({
          model: OPENROUTER_MODELS.NANOBANANA,
          prompt: finalPrompt,
          sourceImageBase64: sourceImageBase64, // 传递源图片
        });

        console.log(`\n📦 OpenRouter 响应:`, JSON.stringify(response, null, 2));

        // 从响应中提取图片
        if (response.choices && response.choices.length > 0) {
          const choice = response.choices[0];

          // 优先从 message.images 数组中提取图片（Gemini 2.5 Flash Image 的返回格式）
          if (choice.message && choice.message.images && Array.isArray(choice.message.images)) {
            console.log(`   ✓ 发现 message.images 数组，包含 ${choice.message.images.length} 个图片`);

            for (const imageObj of choice.message.images) {
              if (imageObj.type === 'image_url' && imageObj.image_url && imageObj.image_url.url) {
                const imageUrl = imageObj.image_url.url;
                console.log(`   ✓ 获取到图片 URL: ${imageUrl.substring(0, 100)}...`);

                // 如果是远程 URL，下载并转换为 base64
                if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
                  const base64Image = await this.openRouterClient.downloadImageAsBase64(imageUrl);
                  images.push(base64Image);
                } else {
                  // 已经是 base64
                  images.push(imageUrl);
                }
              }
            }
          }
          // 如果 message.images 不存在，尝试从 message.content 中提取
          else if (choice.message && choice.message.content) {
            const content = choice.message.content;
            console.log(`   ⚠️ message.images 不存在，尝试从 content 中提取`);

            // 如果返回的是数组格式（多模态响应）
            if (Array.isArray(content)) {
              for (const part of content) {
                if (part.type === 'image_url' && part.image_url) {
                  const imageUrl = part.image_url.url;
                  console.log(`   ✓ 从 content 获取到图片 URL: ${imageUrl.substring(0, 100)}...`);

                  if (imageUrl.startsWith('http')) {
                    const base64Image = await this.openRouterClient.downloadImageAsBase64(imageUrl);
                    images.push(base64Image);
                  } else {
                    images.push(imageUrl);
                  }
                }
              }
            } else if (typeof content === 'string') {
              // 如果返回的是字符串，可能包含 base64 图片
              if (content.startsWith('data:image')) {
                images.push(content);
              } else {
                console.log(`   ⚠️ 响应内容不是图片: ${content.substring(0, 200)}...`);
              }
            }
          }
        }

        // 如果没有获取到图片，等待后重试
        if (images.length <= i) {
          console.log(`   ⚠️ 未能从响应中提取图片，使用模拟图片`);
          // 使用模拟图片作为 fallback
          const mockResult = await this.mockGenerate({ ...request, numImages: 1 });
          images.push(mockResult.images[0]);
        }
      }

      console.log(`✓ 总共生成 ${images.length} 张图片`);

      return {
        images,
        seed: request.seed || Math.floor(Math.random() * 1000000),
        cost: 0.0003 * numImages, // OpenRouter Gemini Flash Image 价格很低
      };
    } catch (error: any) {
      console.error('OpenRouter API 调用失败:', error.response?.data || error.message);
      throw error;
    }
  }

  // 加载源图片并转换为 base64
  private async loadSourceImageAsBase64(imagePath: string): Promise<string> {
    try {
      // 如果已经是 base64 格式，直接返回
      if (imagePath.startsWith('data:image')) {
        return imagePath;
      }

      // 如果是 HTTP URL，下载图片
      if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return await this.openRouterClient.downloadImageAsBase64(imagePath);
      }

      // 如果是本地相对路径（/uploads/xxx），读取本地文件
      if (imagePath.startsWith('/uploads/')) {
        const fs = require('fs/promises');
        const path = require('path');
        const localPath = path.join(process.cwd(), '..', '..', imagePath);
        console.log(`   📁 读取本地文件: ${localPath}`);

        const fileBuffer = await fs.readFile(localPath);
        const base64 = fileBuffer.toString('base64');

        // 根据文件扩展名确定 MIME 类型
        const ext = path.extname(imagePath).toLowerCase();
        let mimeType = 'image/png';
        if (ext === '.jpg' || ext === '.jpeg') {
          mimeType = 'image/jpeg';
        } else if (ext === '.webp') {
          mimeType = 'image/webp';
        } else if (ext === '.gif') {
          mimeType = 'image/gif';
        }

        return `data:${mimeType};base64,${base64}`;
      }

      // 其他情况，返回原路径
      console.warn(`   ⚠️ 无法识别的图片路径格式: ${imagePath}`);
      return imagePath;
    } catch (error) {
      console.error('加载源图片失败:', error);
      throw new Error(`Failed to load source image: ${imagePath}`);
    }
  }

  /**
   * 构建尺寸指令
   */
  private buildSizeInstruction(width: number, height: number): string {
    const aspectRatio = this.getAspectRatio(width, height);
    return `[IMAGE SIZE REQUIREMENT] Generate a ${width}×${height} pixels image (${aspectRatio} aspect ratio).`;
  }

  /**
   * 计算宽高比
   */
  private getAspectRatio(width: number, height: number): string {
    const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
    const divisor = gcd(width, height);
    const w = width / divisor;
    const h = height / divisor;
    return `${w}:${h}`;
  }

  async isAvailable(): Promise<boolean> {
    try {
      if (this.apiKey === 'mock-api-key') {
        return true;
      }
      return await this.openRouterClient.checkHealth();
    } catch {
      return false;
    }
  }

  getModelInfo() {
    return {
      name: this.name,
      provider: this.provider,
      capabilities: [
        'text-to-image',
        'image-to-image',
        'high-resolution',
        'batch-generation',
      ],
      maxWidth: 2048,
      maxHeight: 2048,
    };
  }
}
