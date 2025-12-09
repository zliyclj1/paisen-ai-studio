import axios from 'axios';
import * as dotenv from 'dotenv';
import * as path from 'path';

// 加载环境变量
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function testOpenRouter() {
  const apiKey = process.env.NANOBANANA_API_KEY || process.env.FLUX_API_KEY;

  if (!apiKey || apiKey === 'mock-api-key') {
    console.error('❌ 错误: 未找到有效的 OpenRouter API Key');
    console.log('请在 .env 文件中配置 NANOBANANA_API_KEY 或 FLUX_API_KEY');
    return;
  }

  console.log('🔑 API Key:', apiKey.substring(0, 20) + '...');
  console.log('\n📝 测试 OpenRouter API...\n');

  try {
    // 测试 1: 获取可用模型列表
    console.log('1️⃣ 测试获取模型列表...');
    const modelsResponse = await axios.get('https://openrouter.ai/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    console.log('✅ 成功获取模型列表');
    console.log(`📊 可用模型数量: ${modelsResponse.data.data.length}\n`);

    // 显示一些图像生成相关的模型
    const imageModels = modelsResponse.data.data
      .filter((model: any) =>
        model.id.includes('flux') ||
        model.id.includes('dall-e') ||
        model.id.includes('stable-diffusion') ||
        model.id.includes('midjourney')
      )
      .slice(0, 10);

    console.log('🎨 图像生成相关模型 (前10个):');
    imageModels.forEach((model: any, index: number) => {
      console.log(`  ${index + 1}. ${model.id}`);
      console.log(`     名称: ${model.name || 'N/A'}`);
      console.log(`     上下文: ${model.context_length || 'N/A'}`);
    });

    console.log('\n2️⃣ 测试图像生成 API...');

    // 测试 2: 使用一个简单的文本到图像生成
    // 注意: OpenRouter 需要使用支持图像生成的模型
    const testPrompt = "A white sneaker on a clean white background, product photography, high quality";

    try {
      const generationResponse = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'black-forest-labs/flux-1-schnell', // Flux 快速模型
          messages: [
            {
              role: 'user',
              content: testPrompt,
            },
          ],
          max_tokens: 100,
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': 'http://localhost:3001',
            'X-Title': 'Paisen AI Studio',
            'Content-Type': 'application/json',
          },
          timeout: 60000,
        }
      );

      console.log('✅ API 调用成功');
      console.log('📝 响应数据:');
      console.log(JSON.stringify(generationResponse.data, null, 2));

    } catch (genError: any) {
      if (genError.response) {
        console.log('⚠️ 图像生成测试失败 (这可能是正常的):');
        console.log(`   状态码: ${genError.response.status}`);
        console.log(`   错误信息: ${genError.response.data?.error?.message || genError.message}`);
        console.log('\n   注意: 某些模型可能不支持直接的图像生成,或需要特殊的请求格式');
      } else {
        throw genError;
      }
    }

    console.log('\n✅ OpenRouter API 基本功能正常!');
    console.log('\n📋 后续步骤:');
    console.log('  1. ✅ API Key 配置正确');
    console.log('  2. ✅ 可以获取模型列表');
    console.log('  3. ⚠️ 图像生成功能需要使用专门的图像生成 API');
    console.log('\n💡 建议:');
    console.log('  - 对于图像生成,OpenRouter 支持多种图像模型');
    console.log('  - 建议使用支持图像生成的模型,如 Flux, Stable Diffusion 等');
    console.log('  - 可能需要查看 OpenRouter 文档了解具体的图像生成 API 格式');

  } catch (error: any) {
    console.error('\n❌ 测试失败:', error.message);

    if (error.response) {
      console.error('📝 错误详情:');
      console.error(`   状态码: ${error.response.status}`);
      console.error(`   响应数据:`, JSON.stringify(error.response.data, null, 2));

      if (error.response.status === 401) {
        console.error('\n🔐 认证失败! 请检查:');
        console.error('   1. API Key 是否正确');
        console.error('   2. API Key 是否已激活');
        console.error('   3. API Key 是否有足够的额度');
      }
    } else if (error.request) {
      console.error('🌐 网络错误: 无法连接到 OpenRouter API');
      console.error('   请检查网络连接');
    } else {
      console.error('⚠️ 未知错误:', error);
    }
  }
}

// 运行测试
testOpenRouter().then(() => {
  console.log('\n✅ 测试完成');
}).catch((error) => {
  console.error('\n❌ 测试脚本执行失败:', error);
  process.exit(1);
});
