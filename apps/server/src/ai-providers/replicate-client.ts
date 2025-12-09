import axios, { AxiosInstance } from 'axios';

/**
 * Replicate API 客户端
 * 使用真正的 Stable Diffusion 模型生成图像
 */
export class ReplicateClient {
  private apiKey: string;
  private axiosInstance: AxiosInstance;
  private baseURL = 'https://api.replicate.com/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 180000, // 3 minutes
    });
  }

  /**
   * 生成图像 - 使用 Stable Diffusion
   */
  async generateImage(params: {
    prompt: string;
    width?: number;
    height?: number;
    num_outputs?: number;
  }): Promise<any> {
    console.log(`\n🎨 Replicate: 开始生成图像...`);
    console.log(`   提示词: ${params.prompt}`);
    console.log(`   尺寸: ${params.width || 512}x${params.height || 512}`);
    console.log(`   数量: ${params.num_outputs || 1}`);

    // 使用 SDXL model (快速且高质量)
    const response = await this.axiosInstance.post('/predictions', {
      version: 'stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b',
      input: {
        prompt: params.prompt,
        width: params.width || 512,
        height: params.height || 512,
        num_outputs: params.num_outputs || 1,
        scheduler: 'K_EULER',
        num_inference_steps: 25,
        guidance_scale: 7.5,
      },
    });

    const predictionId = response.data.id;
    console.log(`   ✅ 预测ID: ${predictionId}`);

    // 轮询直到图像生成完成
    let prediction = response.data;
    let attempts = 0;
    const maxAttempts = 60; // 3分钟超时

    while (prediction.status !== 'succeeded' && prediction.status !== 'failed' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 3000)); // 等待3秒
      const statusResponse = await this.axiosInstance.get(`/predictions/${predictionId}`);
      prediction = statusResponse.data;
      attempts++;
      console.log(`   ⏳ 状态: ${prediction.status} (尝试 ${attempts}/${maxAttempts})`);
    }

    if (prediction.status === 'failed') {
      throw new Error(`图像生成失败: ${prediction.error || '未知错误'}`);
    }

    if (prediction.status !== 'succeeded') {
      throw new Error(`图像生成超时`);
    }

    console.log(`   ✅ 生成成功！`);
    console.log(`   📊 返回 ${prediction.output?.length || 0} 张图片`);

    return {
      images: prediction.output || [], // URLs
      status: prediction.status,
    };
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
 * 获取 Replicate 客户端实例
 */
export function createReplicateClient(apiKey: string): ReplicateClient {
  return new ReplicateClient(apiKey);
}
