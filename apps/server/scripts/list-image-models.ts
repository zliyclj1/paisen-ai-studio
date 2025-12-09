import axios from 'axios';
import * as dotenv from 'dotenv';
import * as path from 'path';

// 加载环境变量
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function listImageModels() {
  const apiKey = process.env.NANOBANANA_API_KEY || process.env.FLUX_API_KEY;

  if (!apiKey || apiKey === 'mock-api-key') {
    console.error('❌ 错误: 未找到有效的 OpenRouter API Key');
    return;
  }

  console.log('📋 获取 OpenRouter 支持的图像生成模型...\n');

  try {
    const response = await axios.get('https://openrouter.ai/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    const allModels = response.data.data;
    console.log(`总模型数: ${allModels.length}\n`);

    // 筛选图像生成相关的模型
    const imageModels = allModels.filter((model: any) => {
      const id = model.id.toLowerCase();
      const name = (model.name || '').toLowerCase();
      const description = (model.description || '').toLowerCase();

      return (
        id.includes('flux') ||
        id.includes('dall-e') ||
        id.includes('stable') ||
        id.includes('diffusion') ||
        id.includes('midjourney') ||
        id.includes('imagen') ||
        name.includes('image') ||
        description.includes('image generation')
      );
    });

    console.log(`🎨 找到 ${imageModels.length} 个图像生成相关模型:\n`);

    imageModels.forEach((model: any, index: number) => {
      console.log(`${index + 1}. ID: ${model.id}`);
      console.log(`   名称: ${model.name || 'N/A'}`);
      console.log(`   描述: ${(model.description || 'N/A').substring(0, 100)}`);
      console.log(`   上下文长度: ${model.context_length || 'N/A'}`);
      console.log(`   定价: $${model.pricing?.prompt || 'N/A'} / prompt\n`);
    });

    // 打印一些推荐的模型 ID
    console.log('\n💡 推荐使用的模型 ID:');
    const recommended = imageModels.slice(0, 5);
    recommended.forEach((model: any) => {
      console.log(`   - ${model.id}`);
    });

  } catch (error: any) {
    console.error('❌ 获取模型列表失败:', error.response?.data || error.message);
  }
}

listImageModels();
