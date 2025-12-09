import {
  BaseAIProvider,
  AIGenerationRequest,
  AIGenerationResult,
} from './base.provider';
import axios from 'axios';
import { OpenRouterClient, OPENROUTER_MODELS } from './openrouter-client';

/**
 * Midjourney Provider
 *
 * 使用 OpenRouter API 调用 Midjourney 模型
 * 注意: OpenRouter 对 Midjourney 的支持可能有限
 */
export class MidjourneyProvider extends BaseAIProvider {
  name = 'Midjourney V6';
  provider = 'MIDJOURNEY';

  private apiKey: string;
  private endpoint: string;
  private openRouterClient: OpenRouterClient;
  private maxPollAttempts: number;

  constructor(apiKey: string, endpoint?: string) {
    super();
    this.apiKey = apiKey;
    this.endpoint = endpoint || 'https://openrouter.ai/api/v1';
    this.openRouterClient = new OpenRouterClient(apiKey);
    this.maxPollAttempts = 60; // 最多轮询60次（约5分钟）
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
      throw new Error(`Midjourney generation failed: ${errorMessage}`);
    }
  }

  // 真实API调用
  private async callRealAPI(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const numImages = request.numImages || 1;
    const size = `${request.width || 1024}x${request.height || 1024}`;

    // 构建 Midjourney 风格的提示词
    const midjourneyPrompt = this.buildMidjourneyPrompt(request);

    try {
      const response = await this.openRouterClient.generateImage({
        model: OPENROUTER_MODELS.MIDJOURNEY,
        prompt: midjourneyPrompt,
        n: numImages,
        size: size,
      });

      // 处理响应数据
      let images: string[] = [];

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
        prompt: request.prompt,
        cost: 0.04, // Midjourney API通常按任务计费
        metadata: {
          model: this.name,
          provider: this.provider,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error: any) {
      console.error('OpenRouter API 调用失败:', error.response?.data || error.message);
      throw error;
    }
  }

  // 构建Midjourney风格的提示词
  private buildMidjourneyPrompt(request: AIGenerationRequest): string {
    let prompt = request.prompt;

    // Midjourney特定参数
    const params: string[] = [];

    // 添加版本参数
    params.push('--v 6'); // Midjourney V6

    // 添加质量参数
    params.push('--quality 2'); // 或根据request.quality调整

    // 如果有负面提示词，使用--no参数
    if (request.negativePrompt) {
      params.push(`--no ${request.negativePrompt}`);
    }

    return `${prompt} ${params.join(' ')}`;
  }

  // 获取宽高比
  private getAspectRatio(width?: number, height?: number): string {
    if (!width || !height) return '1:1';

    const gcd = this.greatestCommonDivisor(width, height);
    return `${width / gcd}:${height / gcd}`;
  }

  private greatestCommonDivisor(a: number, b: number): number {
    return b === 0 ? a : this.greatestCommonDivisor(b, a % b);
  }

  // 模拟生成（用于测试）
  private async mockGenerate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    // Midjourney生成通常需要更长时间
    await new Promise(resolve => setTimeout(resolve, 5000));

    const numImages = request.numImages || 1;

    const images = Array(numImages).fill(null).map((_, index) => {
      const width = request.width || 1024;
      const height = request.height || 1024;
      return `https://via.placeholder.com/${width}x${height}/4a4a4a/7289da?text=Midjourney+${index + 1}`;
    });

    return {
      images,
      prompt: request.prompt,
      cost: 0.04,
      metadata: {
        model: this.name,
        provider: this.provider,
        timestamp: new Date().toISOString(),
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
        'artistic-style',
        'high-quality',
        'creative',
      ],
      maxWidth: 2048,
      maxHeight: 2048,
    };
  }
}
