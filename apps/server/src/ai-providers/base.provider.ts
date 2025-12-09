// AI 生成请求参数
export interface AIGenerationRequest {
  prompt: string;
  negativePrompt?: string;
  imageUrl?: string; // 参考图片URL（如白底鞋图）
  width?: number;
  height?: number;
  steps?: number;
  guidanceScale?: number;
  seed?: number;
  numImages?: number;
}

// AI 生成结果
export interface AIGenerationResult {
  images: string[]; // Base64 或 URL
  prompt: string;
  seed?: number;
  cost?: number;
  metadata?: Record<string, any>;
}

// AI Provider 接口
export interface IAIProvider {
  name: string;
  provider: string;

  // 生成图像
  generateImage(request: AIGenerationRequest): Promise<AIGenerationResult>;

  // 检查可用性
  isAvailable(): Promise<boolean>;

  // 获取模型信息
  getModelInfo(): {
    name: string;
    provider: string;
    capabilities: string[];
    maxWidth?: number;
    maxHeight?: number;
  };
}

// AI Provider 基类
export abstract class BaseAIProvider implements IAIProvider {
  abstract name: string;
  abstract provider: string;

  abstract generateImage(request: AIGenerationRequest): Promise<AIGenerationResult>;

  async isAvailable(): Promise<boolean> {
    try {
      // 子类可以覆盖此方法以实现具体的可用性检查
      return true;
    } catch {
      return false;
    }
  }

  abstract getModelInfo(): {
    name: string;
    provider: string;
    capabilities: string[];
    maxWidth?: number;
    maxHeight?: number;
  };
}
