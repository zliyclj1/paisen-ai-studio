import axios, { AxiosInstance } from 'axios';

/**
 * Moonshot AI (Kimi) API 客户端
 * 用于图片识别和内容生成
 */
export class MoonshotClient {
  private apiKey: string;
  private axiosInstance: AxiosInstance;
  private baseURL = 'https://api.moonshot.cn/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 120000, // 120 seconds
    });
  }

  /**
   * 使用 Kimi Vision 模型分析图片
   * @param imageBase64 - base64 编码的图片（带 data:image/xxx;base64, 前缀）
   * @param prompt - 文本提示词
   * @param model - 模型名称，默认使用 8k 版本
   */
  async analyzeImage(params: {
    imageBase64: string;
    prompt: string;
    model?: string;
  }): Promise<any> {
    console.log(`🌙 使用 Kimi Vision 分析图片...`);

    const model = params.model || 'moonshot-v1-8k-vision-preview';

    const response = await this.axiosInstance.post('/chat/completions', {
      model: model,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: params.imageBase64,
              },
            },
            {
              type: 'text',
              text: params.prompt,
            },
          ],
        },
      ],
      temperature: 0.3, // 降低随机性，提高识别准确度
    });

    return response.data;
  }

  /**
   * 使用 Kimi 生成文本内容
   * @param prompt - 文本提示词
   * @param model - 模型名称，默认使用 8k 版本
   */
  async generateText(params: {
    prompt: string;
    model?: string;
    temperature?: number;
  }): Promise<any> {
    console.log(`🌙 使用 Kimi 生成文本...`);

    const model = params.model || 'moonshot-v1-8k';

    const response = await this.axiosInstance.post('/chat/completions', {
      model: model,
      messages: [
        {
          role: 'user',
          content: params.prompt,
        },
      ],
      temperature: params.temperature || 0.7,
    });

    return response.data;
  }

  /**
   * 检查 API 是否可用
   */
  async checkHealth(): Promise<boolean> {
    try {
      await this.axiosInstance.get('/models');
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Moonshot AI 可用的 Vision 模型
 */
export const MOONSHOT_VISION_MODELS = {
  VISION_8K: 'moonshot-v1-8k-vision-preview',
  VISION_32K: 'moonshot-v1-32k-vision-preview',
  VISION_128K: 'moonshot-v1-128k-vision-preview',
};

/**
 * Moonshot AI 可用的文本模型
 */
export const MOONSHOT_TEXT_MODELS = {
  TEXT_8K: 'moonshot-v1-8k',
  TEXT_32K: 'moonshot-v1-32k',
  TEXT_128K: 'moonshot-v1-128k',
};

/**
 * 获取 Moonshot 客户端实例
 */
export function createMoonshotClient(apiKey: string): MoonshotClient {
  return new MoonshotClient(apiKey);
}
