import axios, { AxiosInstance } from 'axios';

/**
 * OpenRouter API 客户端
 * 统一管理 OpenRouter API 调用
 */
export class OpenRouterClient {
  private apiKey: string;
  private axiosInstance: AxiosInstance;
  private baseURL = 'https://openrouter.ai/api/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'http://localhost:3001',
        'X-Title': 'Paisen AI Studio',
        'Content-Type': 'application/json',
      },
      timeout: 120000, // 120 seconds
    });
  }

  /**
   * 生成图像 - 使用 chat/completions 端点
   * OpenRouter 主要通过 chat/completions 端点支持图像生成模型
   */
  async generateImage(params: {
    model: string;
    prompt: string;
    n?: number;
    size?: string;
    quality?: string;
    style?: string;
  }): Promise<any> {
    // 首先尝试使用 images/generations 端点
    try {
      console.log(`\n🔄 尝试使用 images/generations 端点...`);
      return await this.generateImageViaGenerations(params);
    } catch (error: any) {
      console.log(`⚠️ images/generations 端点失败: ${error.message}`);
      console.log(`🔄 回退到 chat/completions 端点...`);
      // 如果失败，回退到 chat/completions
      return await this.generateImageViaChat(params);
    }
  }

  /**
   * 通过 images/generations 端点生成图像
   */
  async generateImageViaGenerations(params: {
    model: string;
    prompt: string;
    n?: number;
    size?: string;
    quality?: string;
    style?: string;
  }): Promise<any> {
    const response = await this.axiosInstance.post('/images/generations', {
      model: params.model,
      prompt: params.prompt,
      n: params.n || 1,
      size: params.size || '1024x1024',
      response_format: 'b64_json', // 请求 base64 格式
    });

    return response.data;
  }

  /**
   * 通过 chat completions 生成图像
   * 支持图生图模式：传入源图片的 base64 数据
   */
  async generateImageViaChat(params: {
    model: string;
    prompt: string;
    sourceImageBase64?: string; // 源图片的 base64 数据（带 data:image/xxx;base64, 前缀）
    n?: number;
    size?: string;
    quality?: string;
    style?: string;
  }): Promise<any> {
    // 构建消息内容
    let messageContent: any;

    if (params.sourceImageBase64) {
      // 图生图模式：发送图片 + 文本提示词
      console.log(`🖼️  使用图生图模式，源图片已包含`);
      messageContent = [
        {
          type: 'image_url',
          image_url: {
            url: params.sourceImageBase64,
          },
        },
        {
          type: 'text',
          text: params.prompt,
        },
      ];
    } else {
      // 纯文生图模式
      console.log(`📝 使用文生图模式`);
      messageContent = params.prompt;
    }

    const response = await this.axiosInstance.post('/chat/completions', {
      model: params.model,
      messages: [
        {
          role: 'user',
          content: messageContent,
        },
      ],
      // OpenRouter 图像生成需要指定 modalities
      modalities: ['image', 'text'],
      // 图像生成参数
      max_tokens: 4096,
      // 降低 temperature 使 AI 更严格地遵循指令，特别是对于图生图任务
      temperature: params.sourceImageBase64 ? 0.3 : 0.7,
    });

    return response.data;
  }

  /**
   * 获取可用模型列表
   */
  async getModels(): Promise<any[]> {
    const response = await this.axiosInstance.get('/models');
    return response.data.data || [];
  }

  /**
   * 检查 API 是否可用
   */
  async checkHealth(): Promise<boolean> {
    try {
      await this.getModels();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 下载图像并转换为 base64
   */
  async downloadImageAsBase64(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });

      const base64 = Buffer.from(response.data, 'binary').toString('base64');
      const contentType = response.headers['content-type'] || 'image/png';
      return `data:${contentType};base64,${base64}`;
    } catch (error) {
      console.error('下载图像失败:', error);
      return url; // 如果下载失败,返回原始 URL
    }
  }
}

/**
 * OpenRouter 模型映射
 * 将我们的 provider 名称映射到 OpenRouter 的模型 ID
 */
export const OPENROUTER_MODELS = {
  // OpenRouter 通过 chat/completions + modalities: ["image", "text"] 支持图像生成
  // Gemini 2.5 Flash Image Preview (Nano Banana) 是确认支持的图像生成模型
  NANOBANANA: 'google/gemini-2.5-flash-image-preview',
  FLUX: 'google/gemini-2.5-flash-image-preview',
  FLUX_SCHNELL: 'google/gemini-2.5-flash-image-preview',
  STABLE_DIFFUSION: 'google/gemini-2.5-flash-image-preview',
  MIDJOURNEY: 'google/gemini-2.5-flash-image-preview',
  DALLE3: 'google/gemini-2.5-flash-image-preview',
  DALLE2: 'google/gemini-2.5-flash-image-preview',
};

/**
 * 获取 OpenRouter 客户端实例
 */
export function createOpenRouterClient(apiKey: string): OpenRouterClient {
  return new OpenRouterClient(apiKey);
}
