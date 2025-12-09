// 测试 OpenRouter API
const axios = require('axios');

const API_KEY = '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';

async function testOpenRouter() {
  console.log('🔍 测试 OpenRouter API...\n');

  // 测试1: 尝试 images/generations 端点
  console.log('📝 测试 1: images/generations 端点');
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/images/generations',
      {
        model: 'google/gemini-2.5-flash-image',
        prompt: 'A beautiful sneaker on white background',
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
        timeout: 60000,
      }
    );

    console.log('✅ images/generations 成功!');
    console.log('响应:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.log('❌ images/generations 失败:', error.response?.data || error.message);
  }

  console.log('\n---\n');

  // 测试2: 尝试 chat/completions 端点
  console.log('📝 测试 2: chat/completions 端点');
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'google/gemini-2.5-flash-image',
        messages: [
          {
            role: 'user',
            content: 'Generate an image of: A beautiful sneaker on white background',
          },
        ],
        max_tokens: 1000,
      },
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'HTTP-Referer': 'http://localhost:3001',
          'X-Title': 'Paisen AI Studio',
          'Content-Type': 'application/json',
        },
        timeout: 60000,
      }
    );

    console.log('✅ chat/completions 成功!');
    console.log('响应:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.log('❌ chat/completions 失败:', error.response?.data || error.message);
  }

  console.log('\n---\n');

  // 测试3: 获取可用模型列表
  console.log('📝 测试 3: 获取模型列表');
  try {
    const response = await axios.get(
      'https://openrouter.ai/api/v1/models',
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
        },
        timeout: 30000,
      }
    );

    console.log('✅ 获取模型列表成功!');
    const imageModels = response.data.data.filter(m =>
      m.id.includes('image') || m.id.includes('flux') || m.id.includes('dall')
    );
    console.log(`找到 ${imageModels.length} 个图像生成模型:`);
    imageModels.forEach(m => {
      console.log(`  - ${m.id}: ${m.name || 'N/A'}`);
    });
  } catch (error) {
    console.log('❌ 获取模型列表失败:', error.response?.data || error.message);
  }
}

testOpenRouter().catch(console.error);
