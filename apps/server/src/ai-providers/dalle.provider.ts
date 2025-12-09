import {
  BaseAIProvider,
  AIGenerationRequest,
  AIGenerationResult,
} from './base.provider';
import axios from 'axios';
import { OpenRouterClient, OPENROUTER_MODELS } from './openrouter-client';

/**
 * DALL-E 3 Provider (OpenAI)
 *
 * 使用 OpenRouter API 调用 DALL-E 3 模型
 *
 * 限制:
 * - DALL-E 3 每次请求只能生成1张图片 (n=1)
 * - 支持的尺寸: 1024x1024, 1024x1792, 1792x1024
 * - 质量选项: standard, hd
 * - 风格选项: vivid (默认), natural
 */
export class DallEProvider extends BaseAIProvider {
  name = 'DALL-E 3';
  provider = 'OPENAI';

  private apiKey: string;
  private endpoint: string;
  private openRouterClient: OpenRouterClient;
  private organization?: string;

  constructor(apiKey: string, endpoint?: string, organization?: string) {
    super();
    this.apiKey = apiKey;
    this.endpoint = endpoint || 'https://openrouter.ai/api/v1';
    this.openRouterClient = new OpenRouterClient(apiKey);
    this.organization = organization;
  }

  async generateImage(request: AIGenerationRequest): Promise<AIGenerationResult> {
    try {
      // 使用真实API或模拟数据
      if (this.apiKey === 'mock-api-key') {
        return await this.mockGenerate(request);
      }

      return await this.callRealAPI(request);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`DALL-E 3 generation failed: ${errorMessage}`);
    }
  }

  // 真实API调用
  private async callRealAPI(request: AIGenerationRequest): Promise<AIGenerationResult> {
    // DALL-E 3 只能每次生成1张图片
    const numImages = Math.min(request.numImages || 1, 1);

    // 修正提示词长度（DALL-E 3有4000字符限制）
    const prompt = this.sanitizePrompt(request.prompt);

    // 确定图片尺寸
    const size = this.getClosestSize(request.width, request.height);

    // 确定质量等级
    const quality = request.guidanceScale && request.guidanceScale > 10 ? 'hd' : 'standard';

    try {
      const response = await this.openRouterClient.generateImage({
        model: OPENROUTER_MODELS.DALLE3,
        prompt: prompt,
        n: numImages,
        size: size,
        quality: quality,
        style: 'vivid', // 或 'natural'
      });

      // 处理响应数据
      let images: string[] = [];
      let revisedPrompt = request.prompt;

      // OpenRouter 可能返回不同格式的数据
      if (response.data && Array.isArray(response.data)) {
        // images/generations 格式
        images = await Promise.all(
          response.data.map(async (item: any) => {
            if (item.url) {
              // 如果是 URL,下载并转换为 base64
              return await this.openRouterClient.downloadImageAsBase64(item.url);
            } else if (item.b64_json) {
              return `data:image/png;base64,${item.b64_json}`;
            }
            return item;
          })
        );

        // DALL-E 3 可能会修改提示词
        if (response.data[0]?.revised_prompt) {
          revisedPrompt = response.data[0].revised_prompt;
        }
      } else if (response.choices && Array.isArray(response.choices)) {
        // chat/completions 格式
        images = response.choices.map((choice: any) => {
          const content = choice.message?.content || '';
          // 尝试提取图像 URL 或数据
          const urlMatch = content.match(/https?:\/\/[^\s]+/);
          if (urlMatch) {
            return urlMatch[0];
          }
          return content;
        });
      }

      return {
        images,
        prompt: revisedPrompt,
        cost: quality === 'hd' ? 0.08 : 0.04, // OpenAI DALL-E 3定价
        metadata: {
          model: this.name,
          provider: this.provider,
          timestamp: new Date().toISOString(),
          revisedPrompt,
          quality,
          size,
        },
      };
    } catch (error: any) {
      console.error('OpenRouter API 调用失败:', error.response?.data || error.message);
      throw error;
    }
  }

  // 清理和限制提示词
  private sanitizePrompt(prompt: string): string {
    // DALL-E 3 有4000字符限制
    if (prompt.length > 4000) {
      return prompt.substring(0, 3997) + '...';
    }
    return prompt;
  }

  // 获取最接近的支持尺寸
  private getClosestSize(width?: number, height?: number): string {
    if (!width || !height) return '1024x1024';

    // DALL-E 3 支持的尺寸
    const supportedSizes = [
      { w: 1024, h: 1024, str: '1024x1024' },
      { w: 1024, h: 1792, str: '1024x1792' },
      { w: 1792, h: 1024, str: '1792x1024' },
    ];

    // 计算最接近的尺寸
    let closestSize = supportedSizes[0];
    let minDistance = Math.abs(width - closestSize.w) + Math.abs(height - closestSize.h);

    for (const size of supportedSizes) {
      const distance = Math.abs(width - size.w) + Math.abs(height - size.h);
      if (distance < minDistance) {
        minDistance = distance;
        closestSize = size;
      }
    }

    return closestSize.str;
  }

  // 模拟生成（用于测试）
  private async mockGenerate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    // DALL-E 3 生成需要较长时间
    await new Promise(resolve => setTimeout(resolve, 8000));

    // DALL-E 3 每次只能生成1张
    const size = this.getClosestSize(request.width, request.height);
    const [w, h] = size.split('x').map(Number);

    const image = `https://via.placeholder.com/${w}x${h}/5a5a5a/10a37f?text=DALL-E+3`;

    return {
      images: [image],
      prompt: `${request.prompt} (enhanced by DALL-E 3)`,
      cost: 0.04,
      metadata: {
        model: this.name,
        provider: this.provider,
        timestamp: new Date().toISOString(),
        revisedPrompt: `Enhanced: ${request.prompt}`,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    if (this.apiKey === 'mock-api-key') {
      return true;
    }

    try {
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
        'high-quality',
        'natural-language',
        'prompt-enhancement',
      ],
      maxWidth: 1792,
      maxHeight: 1792,
    };
  }
}
