import { OpenRouterClient } from './openrouter-client';
import { MoonshotClient } from './moonshot-client';
import * as fs from 'fs/promises';
import * as path from 'path';

/**
 * 图片分析结果接口
 */
export interface ImageAnalysisResult {
  description: string; // 完整描述
  shoeStyle: string; // 鞋子风格（如：运动鞋、帆布鞋、高跟鞋等）
  shoeColor: string; // 鞋子颜色
  shoeBrand?: string; // 鞋子品牌（如果能识别）
  scene: string; // 场景描述（如：街拍、室内、海滩等）
  modelInfo?: string; // 模特信息（如：性别、穿搭风格等）
  mood: string; // 整体氛围（如：活力、优雅、休闲等）
  tags: string[]; // 关键标签
  xiaohongshuTitle: string; // 适合小红书的标题
  xiaohongshuHashtags: string[]; // 适合小红书的话题标签
}

/**
 * 图片内容分析器
 * 支持使用 Moonshot AI (Kimi) 或 Gemini Vision 模型分析图片内容
 * 默认使用 Moonshot AI (Kimi)
 */
export class VisionAnalyzer {
  private moonshotClient: MoonshotClient | null = null;
  private openRouterClient: OpenRouterClient | null = null;
  private provider: 'moonshot' | 'openrouter';

  constructor(apiKey: string, provider: 'moonshot' | 'openrouter' = 'moonshot') {
    this.provider = provider;

    if (provider === 'moonshot') {
      this.moonshotClient = new MoonshotClient(apiKey);
      console.log('✅ VisionAnalyzer 初始化：使用 Moonshot AI (Kimi)');
    } else {
      this.openRouterClient = new OpenRouterClient(apiKey);
      console.log('✅ VisionAnalyzer 初始化：使用 OpenRouter (Gemini)');
    }
  }

  /**
   * 分析图片内容
   * @param imagePath 图片路径（支持本地路径或 base64）
   */
  async analyzeImage(imagePath: string): Promise<ImageAnalysisResult> {
    console.log(`\n🔍 开始分析图片内容... (使用 ${this.provider === 'moonshot' ? 'Kimi AI' : 'Gemini Vision'})`);

    // 1. 加载图片为 base64
    const imageBase64 = await this.loadImageAsBase64(imagePath);

    // 2. 构建分析提示词
    const prompt = `请仔细分析这张图片，这是一张运动鞋营销图片。请提取以下信息并以JSON格式返回：

{
  "description": "完整的图片描述（50-80字）",
  "shoeStyle": "鞋子的具体类型（如：跑步鞋、篮球鞋、帆布鞋、运动休闲鞋等）",
  "shoeColor": "鞋子的主要颜色（如：白色、黑色、红白配色等）",
  "shoeBrand": "如果能识别出品牌，请填写（如：Nike、Adidas、New Balance等），识别不出则为空",
  "scene": "场景描述（如：城市街头、室内工作室、海滩、公园、咖啡馆等）",
  "modelInfo": "模特信息（如：年轻女性、运动型男性、青少年等，包括穿搭风格）",
  "mood": "整体氛围（如：活力四射、优雅知性、休闲放松、运动激情、文艺清新等）",
  "tags": ["标签1", "标签2", "标签3", "标签4", "标签5"],
  "xiaohongshuTitle": "适合小红书的吸引人的标题（15-20字，要有emoji）",
  "xiaohongshuHashtags": ["#话题1", "#话题2", "#话题3", "#话题4", "#话题5"]
}

注意：
1. 标题要吸引眼球，可以用emoji增加趣味性
2. 话题标签要热门、相关度高，以#开头
3. 所有字段都要认真填写，不要留空
4. 只返回JSON，不要有其他文字

请开始分析：`;

    // 3. 根据 provider 调用不同的 API
    let response: any;
    if (this.provider === 'moonshot' && this.moonshotClient) {
      console.log('🌙 使用 Moonshot AI (Kimi) 分析图片...');
      response = await this.moonshotClient.analyzeImage({
        imageBase64: imageBase64,
        prompt: prompt,
        model: 'moonshot-v1-8k-vision-preview',
      });
    } else if (this.provider === 'openrouter' && this.openRouterClient) {
      console.log('🔄 使用 OpenRouter (Gemini) 分析图片...');
      response = await this.openRouterClient.generateImageViaChat({
        model: 'google/gemini-2.0-flash-exp:free',
        prompt: prompt,
        sourceImageBase64: imageBase64,
      });
    } else {
      throw new Error('未初始化 AI 客户端');
    }

    console.log('\n📦 Vision API 原始响应:', JSON.stringify(response, null, 2));

    // 4. 解析响应
    let analysisResult: ImageAnalysisResult;

    try {
      // 从响应中提取文本内容
      let contentText = '';

      if (response.choices && response.choices.length > 0) {
        const choice = response.choices[0];

        if (choice.message?.content) {
          if (typeof choice.message.content === 'string') {
            contentText = choice.message.content;
          } else if (Array.isArray(choice.message.content)) {
            // 如果是数组，提取 text 类型的内容
            for (const part of choice.message.content) {
              if (part.type === 'text' && part.text) {
                contentText += part.text;
              }
            }
          }
        }
      }

      console.log('\n📝 提取的文本内容:', contentText);

      // 尝试从文本中提取 JSON
      // 有时模型会在 JSON 前后添加 ```json 标记
      const jsonMatch = contentText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        analysisResult = JSON.parse(jsonStr);
        console.log('\n✅ 成功解析分析结果');
      } else {
        throw new Error('无法从响应中提取 JSON');
      }
    } catch (error) {
      console.error('❌ 解析响应失败:', error);

      // 如果解析失败，返回默认结果
      analysisResult = {
        description: '时尚运动鞋营销图片',
        shoeStyle: '运动休闲鞋',
        shoeColor: '多色',
        scene: '生活场景',
        mood: '活力时尚',
        tags: ['运动鞋', '时尚', '穿搭', '潮流', '街拍'],
        xiaohongshuTitle: '✨这双鞋子太好看了！必须分享给你们',
        xiaohongshuHashtags: ['#运动鞋', '#穿搭分享', '#时尚', '#街拍', '#好物推荐'],
      };
    }

    return analysisResult;
  }

  /**
   * 加载图片为 base64
   */
  private async loadImageAsBase64(imagePath: string): Promise<string> {
    try {
      // 如果已经是 base64 格式，直接返回
      if (imagePath.startsWith('data:image')) {
        return imagePath;
      }

      // 如果是 HTTP URL，抛出错误（暂不支持）
      if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        throw new Error('暂不支持远程 URL，请使用本地路径');
      }

      // 如果是本地相对路径（/uploads/xxx），读取本地文件
      if (imagePath.startsWith('/uploads/')) {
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
      console.error('加载图片失败:', error);
      throw new Error(`Failed to load image: ${imagePath}`);
    }
  }
}

/**
 * 创建图片分析器实例
 */
export function createVisionAnalyzer(apiKey: string): VisionAnalyzer {
  return new VisionAnalyzer(apiKey);
}
