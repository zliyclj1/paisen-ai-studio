import {
  BaseAIProvider,
  AIGenerationRequest,
  AIGenerationResult,
} from './base.provider';
import axios from 'axios';
import { OpenRouterClient, OPENROUTER_MODELS } from './openrouter-client';

export class FluxProvider extends BaseAIProvider {
  name = 'Flux';
  provider = 'FLUX';

  private apiKey: string;
  private endpoint: string;
  private openRouterClient: OpenRouterClient;

  constructor(apiKey: string, endpoint?: string) {
    super();
    this.apiKey = apiKey;
    this.endpoint = endpoint || 'https://openrouter.ai/api/v1';
    this.openRouterClient = new OpenRouterClient(apiKey);
  }

  async generateImage(request: AIGenerationRequest): Promise<AIGenerationResult> {
    try {
      // 如果是 mock API key,使用模拟数据
      if (this.apiKey === 'mock-api-key') {
        return await this.mockGenerate(request);
      }

      // 使用 OpenRouter API 生成图像
      const response = await this.callRealAPI(request);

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
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Flux generation failed: ${errorMessage}`);
    }
  }

  // 模拟生成（用于测试）
  private async mockGenerate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    // 模拟 API 调用延迟
    await new Promise(resolve => setTimeout(resolve, 2000));

    const numImages = request.numImages || 1;
    const seed = request.seed || Math.floor(Math.random() * 1000000);

    // 返回占位图像（实际应用中应该调用真实 API）
    const images = Array(numImages).fill(null).map((_, index) => {
      // 使用 placeholder 服务生成示例图片
      const width = request.width || 512;
      const height = request.height || 512;
      return `https://via.placeholder.com/${width}x${height}/2a2a2a/00ffff?text=Flux+${index + 1}`;
    });

    return {
      images,
      prompt: request.prompt,
      seed,
      cost: 0.015 * numImages, // 假设每张图 0.015 美元
      metadata: {
        model: this.name,
        provider: this.provider,
        timestamp: new Date().toISOString(),
      },
    };
  }

  // 真实 API 调用
  private async callRealAPI(request: AIGenerationRequest): Promise<{
    images: string[];
    seed: number;
    cost: number;
  }> {
    const numImages = request.numImages || 1;
    const size = `${request.width || 1024}x${request.height || 1024}`;

    try {
      const response = await this.openRouterClient.generateImage({
        model: OPENROUTER_MODELS.FLUX,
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
            }
            return item;
          })
        );
      } else if (response.choices && Array.isArray(response.choices)) {
        // chat/completions 格式
        // 在这种情况下,模型可能返回图像 URL 或 base64 数据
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
        seed: request.seed || Math.floor(Math.random() * 1000000),
        cost: 0.015 * numImages, // OpenRouter Flux Dev 价格
      };
    } catch (error: any) {
      console.error('OpenRouter API 调用失败:', error.response?.data || error.message);
      throw error;
    }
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
        'fast-generation',
      ],
      maxWidth: 2048,
      maxHeight: 2048,
    };
  }
}
