import {
  BaseAIProvider,
  AIGenerationRequest,
  AIGenerationResult,
} from './base.provider';
import axios from 'axios';
import { OpenRouterClient, OPENROUTER_MODELS } from './openrouter-client';

/**
 * Stable Diffusion Provider
 *
 * 使用 OpenRouter API 调用 Stable Diffusion XL 模型
 */
export class StableDiffusionProvider extends BaseAIProvider {
  name = 'Stable Diffusion XL';
  provider = 'STABLE_DIFFUSION';

  private apiKey: string;
  private endpoint: string;
  private openRouterClient: OpenRouterClient;
  private engineId: string;

  constructor(apiKey: string, endpoint?: string, engineId?: string) {
    super();
    this.apiKey = apiKey;
    this.endpoint = endpoint || 'https://openrouter.ai/api/v1';
    this.openRouterClient = new OpenRouterClient(apiKey);
    this.engineId = engineId || 'stable-diffusion-xl-1024-v1-0';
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
      throw new Error(`Stable Diffusion generation failed: ${errorMessage}`);
    }
  }

  // 真实API调用
  private async callRealAPI(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const numImages = request.numImages || 1;
    const size = `${request.width || 1024}x${request.height || 1024}`;

    try {
      const response = await this.openRouterClient.generateImage({
        model: OPENROUTER_MODELS.STABLE_DIFFUSION,
        prompt: request.prompt,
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
            } else if (item.base64) {
              return `data:image/png;base64,${item.base64}`;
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
        seed: request.seed,
        cost: 0.02 * (request.numImages || 1),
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

  // 模拟生成（用于测试）
  private async mockGenerate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    await new Promise(resolve => setTimeout(resolve, 3000));

    const numImages = request.numImages || 1;
    const seed = request.seed || Math.floor(Math.random() * 1000000);

    const images = Array(numImages).fill(null).map((_, index) => {
      const width = request.width || 1024;
      const height = request.height || 1024;
      return `https://via.placeholder.com/${width}x${height}/3a3a3a/ff6b6b?text=SD+XL+${index + 1}`;
    });

    return {
      images,
      prompt: request.prompt,
      seed,
      cost: 0.02 * numImages,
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
        'image-to-image',
        'high-resolution',
        'batch-generation',
        'negative-prompts',
      ],
      maxWidth: 2048,
      maxHeight: 2048,
    };
  }
}
