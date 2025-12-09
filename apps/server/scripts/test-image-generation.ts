import * as dotenv from 'dotenv';
import * as path from 'path';
import { NanoBananaProvider } from '../src/ai-providers/nanobanana.provider';
import { FluxProvider } from '../src/ai-providers/flux.provider';
import { StableDiffusionProvider } from '../src/ai-providers/stable-diffusion.provider';
import { DallEProvider } from '../src/ai-providers/dalle.provider';

// 加载环境变量
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function testImageGeneration() {
  console.log('🎨 测试 AI 图像生成功能\n');

  // 获取 API Key
  const apiKey = process.env.NANOBANANA_API_KEY || process.env.FLUX_API_KEY;

  if (!apiKey || apiKey === 'mock-api-key') {
    console.error('❌ 错误: 未找到有效的 API Key');
    console.log('请在 .env 文件中配置 API Key');
    return;
  }

  console.log('🔑 API Key:', apiKey.substring(0, 20) + '...\n');

  // 测试提示词
  const testPrompt = "A white sneaker on a clean white background, product photography, high quality, professional lighting";

  // 测试 NanoBanana Provider
  console.log('1️⃣ 测试 NanoBanana Flux Provider...');
  try {
    const nanoBanana = new NanoBananaProvider(apiKey);

    // 检查可用性
    const available = await nanoBanana.isAvailable();
    console.log(`   可用性: ${available ? '✅ 可用' : '❌ 不可用'}`);

    if (available) {
      console.log('   正在生成图像...');
      const result = await nanoBanana.generateImage({
        prompt: testPrompt,
        width: 512,
        height: 512,
        numImages: 1,
      });

      console.log(`   ✅ 生成成功!`);
      console.log(`   图像数量: ${result.images.length}`);
      console.log(`   成本: $${result.cost}`);
      console.log(`   图像预览 (前100字符): ${result.images[0].substring(0, 100)}...\n`);
    }
  } catch (error: any) {
    console.error(`   ❌ 失败: ${error.message}\n`);
  }

  // 测试 Flux Provider
  console.log('2️⃣ 测试 Flux Provider...');
  try {
    const flux = new FluxProvider(apiKey);

    const available = await flux.isAvailable();
    console.log(`   可用性: ${available ? '✅ 可用' : '❌ 不可用'}`);

    if (available) {
      console.log('   正在生成图像...');
      const result = await flux.generateImage({
        prompt: testPrompt,
        width: 512,
        height: 512,
        numImages: 1,
      });

      console.log(`   ✅ 生成成功!`);
      console.log(`   图像数量: ${result.images.length}`);
      console.log(`   成本: $${result.cost}`);
      console.log(`   图像预览 (前100字符): ${result.images[0].substring(0, 100)}...\n`);
    }
  } catch (error: any) {
    console.error(`   ❌ 失败: ${error.message}\n`);
  }

  // 测试 Stable Diffusion Provider
  console.log('3️⃣ 测试 Stable Diffusion XL Provider...');
  try {
    const sd = new StableDiffusionProvider(apiKey);

    const available = await sd.isAvailable();
    console.log(`   可用性: ${available ? '✅ 可用' : '❌ 不可用'}`);

    if (available) {
      console.log('   正在生成图像...');
      const result = await sd.generateImage({
        prompt: testPrompt,
        width: 1024,
        height: 1024,
        numImages: 1,
      });

      console.log(`   ✅ 生成成功!`);
      console.log(`   图像数量: ${result.images.length}`);
      console.log(`   成本: $${result.cost}`);
      console.log(`   图像预览 (前100字符): ${result.images[0].substring(0, 100)}...\n`);
    }
  } catch (error: any) {
    console.error(`   ❌ 失败: ${error.message}\n`);
  }

  // 测试 DALL-E Provider
  console.log('4️⃣ 测试 DALL-E 3 Provider...');
  try {
    const dalle = new DallEProvider(apiKey);

    const available = await dalle.isAvailable();
    console.log(`   可用性: ${available ? '✅ 可用' : '❌ 不可用'}`);

    if (available) {
      console.log('   正在生成图像...');
      const result = await dalle.generateImage({
        prompt: testPrompt,
        width: 1024,
        height: 1024,
        numImages: 1,
      });

      console.log(`   ✅ 生成成功!`);
      console.log(`   图像数量: ${result.images.length}`);
      console.log(`   成本: $${result.cost}`);
      console.log(`   图像预览 (前100字符): ${result.images[0].substring(0, 100)}...\n`);
    }
  } catch (error: any) {
    console.error(`   ❌ 失败: ${error.message}\n`);
  }

  console.log('✅ 所有测试完成!\n');
  console.log('📋 总结:');
  console.log('  - 所有 AI Providers 已更新为使用 OpenRouter API');
  console.log('  - API Key 配置正确');
  console.log('  - 如果生成失败,可能是因为:');
  console.log('    1. OpenRouter 模型 ID 需要调整');
  console.log('    2. API 配额不足');
  console.log('    3. 网络连接问题');
  console.log('\n💡 建议:');
  console.log('  - 检查 OpenRouter 文档了解正确的模型 ID');
  console.log('  - 确保 API 账户有足够的额度');
  console.log('  - 可以查看具体的错误信息进行调试');
}

// 运行测试
testImageGeneration().catch((error) => {
  console.error('❌ 测试失败:', error);
  process.exit(1);
});
