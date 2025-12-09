// 测试 DALL-E 模型通过 OpenRouter
const axios = require('axios');

const API_KEY = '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';

async function testDallE() {
  console.log('🔍 测试 DALL-E 3 模型...\\n');

  // 测试1: 尝试 images/generations 端点 + DALL-E 3
  console.log('📝 测试 1: images/generations + DALL-E 3');
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/images/generations',
      {
        model: 'openai/dall-e-3',
        prompt: 'A beautiful white sneaker on white background, product photography',
        n: 1,
        size: '1024x1024',
        response_format: 'b64_json',
      },
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'HTTP-Referer': 'http://localhost:3001',
          'X-Title': 'Paisen AI Studio',
          'Content-Type': 'application/json',
        },
        timeout: 120000,
      }
    );

    console.log('✅ images/generations + DALL-E 3 成功!');
    console.log('📦 完整响应:');
    console.log(JSON.stringify(response.data, null, 2));

    if (response.data.data && response.data.data[0]) {
      const firstImage = response.data.data[0];
      if (firstImage.b64_json) {
        console.log(`\\n✅ 获取到 base64 数据，长度: ${firstImage.b64_json.length} 字符`);
      } else if (firstImage.url) {
        console.log(`\\n✅ 获取到 URL: ${firstImage.url}`);
      }
    }
  } catch (error) {
    console.log('❌ images/generations + DALL-E 3 失败:');
    console.log('错误详情:', JSON.stringify(error.response?.data || error.message, null, 2));
  }

  console.log('\\n---\\n');

  // 测试2: 尝试 DALL-E 2
  console.log('📝 测试 2: images/generations + DALL-E 2');
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/images/generations',
      {
        model: 'openai/dall-e-2',
        prompt: 'A beautiful white sneaker on white background, product photography',
        n: 1,
        size: '1024x1024',
        response_format: 'b64_json',
      },
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'HTTP-Referer': 'http://localhost:3001',
          'X-Title': 'Paisen AI Studio',
          'Content-Type': 'application/json',
        },
        timeout: 120000,
      }
    );

    console.log('✅ images/generations + DALL-E 2 成功!');
    console.log('📦 完整响应:');
    console.log(JSON.stringify(response.data, null, 2));

    if (response.data.data && response.data.data[0]) {
      const firstImage = response.data.data[0];
      if (firstImage.b64_json) {
        console.log(`\\n✅ 获取到 base64 数据，长度: ${firstImage.b64_json.length} 字符`);
      } else if (firstImage.url) {
        console.log(`\\n✅ 获取到 URL: ${firstImage.url}`);
      }
    }
  } catch (error) {
    console.log('❌ images/generations + DALL-E 2 失败:');
    console.log('错误详情:', JSON.stringify(error.response?.data || error.message, null, 2));
  }
}

testDallE().catch(console.error);
