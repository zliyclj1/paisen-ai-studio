#!/usr/bin/env node

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

async function wait(seconds) {
  console.log(`⏰ 等待 ${seconds} 秒...`);
  return new Promise(resolve => setTimeout(resolve, seconds * 1000));
}

async function testMcpConnection() {
  console.log('🔧 测试完整MCP连接和浏览器打开流程...\n');

  let transport = null;
  let client = null;

  try {
    // 步骤 1: 创建transport
    console.log('1️⃣ 创建 StdioClientTransport...');
    transport = new StdioClientTransport({
      command: 'npx',
      args: ['xiaohongshu-mcp@latest'],
    });

    // 步骤 2: 创建客户端
    console.log('2️⃣ 创建 MCP Client...');
    client = new Client(
      { name: 'test-full-client', version: '1.0.0' },
      { capabilities: {} }
    );

    // 步骤 3: 连接
    console.log('3️⃣ 连接到 MCP server...');
    await client.connect(transport);
    console.log('✅ 连接成功!\n');

    // 步骤 4: 等待连接稳定
    console.log('4️⃣ 等待连接完全建立...');
    await wait(5);
    console.log('✅ 等待完成\n');

    // 步骤 5: 列出工具
    console.log('5️⃣ 列出可用工具...');
    const tools = await client.listTools();
    console.log(`✅ 找到 ${tools.tools.length} 个工具:`);
    tools.tools.forEach(t => console.log(`   - ${t.name}`));
    console.log('');

    // 步骤 6: 尝试打开浏览器（带重试）
    console.log('6️⃣ 测试打开浏览器（最多3次尝试）...');
    let browserOpenSuccess = false;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        console.log(`   尝试第 ${attempt} 次...`);

        // 先导航到小红书首页
        await client.callTool({
          name: 'browser_navigate',
          arguments: { url: 'https://www.xiaohongshu.com/' },
        });

        console.log('   ✅ 浏览器导航成功！');
        browserOpenSuccess = true;
        break;
      } catch (e) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.log(`   ⚠️  第 ${attempt} 次尝试失败: ${errorMsg}`);

        if (errorMsg.includes('Not connected') && attempt < 3) {
          console.log(`   等待 3 秒后重试...`);
          await wait(3);
        } else if (attempt === 3) {
          throw new Error(`打开浏览器失败（尝试 ${attempt} 次）: ${errorMsg}`);
        }
      }
    }

    if (!browserOpenSuccess) {
      throw new Error('无法打开浏览器，请检查MCP服务状态');
    }

    console.log('\n✅ 所有测试通过！浏览器应该已经打开。');
    console.log('⏰ 等待 10 秒后关闭...\n');
    await wait(10);

    // 关闭
    console.log('7️⃣ 关闭连接...');
    await client.close();
    console.log('✅ 测试完成!\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    console.error('错误详情:', error);

    // 尝试清理
    if (client) {
      try {
        await client.close();
      } catch (e) {
        // ignore
      }
    }

    process.exit(1);
  }
}

testMcpConnection();
