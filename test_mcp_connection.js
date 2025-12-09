#!/usr/bin/env node

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

async function testConnection() {
  console.log('🔧 测试MCP连接...');

  try {
    // 创建transport
    console.log('1. 创建 StdioClientTransport...');
    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['xiaohongshu-mcp@latest'],
    });

    // 创建客户端
    console.log('2. 创建 MCP Client...');
    const client = new Client(
      { name: 'test-client', version: '1.0.0' },
      { capabilities: {} }
    );

    // 连接
    console.log('3. 连接到 MCP server...');
    await client.connect(transport);
    console.log('✅ 连接成功!');

    // 列出工具
    console.log('4. 列出可用工具...');
    const tools = await client.listTools();
    console.log('📋 可用工具:', tools.tools.map(t => t.name));

    // 测试打开浏览器
    console.log('5. 测试打开浏览器...');
    const result = await client.callTool({
      name: 'browser_navigate',
      arguments: { url: 'https://www.baidu.com' },
    });
    console.log('✅ 浏览器已打开!', result);

    // 等待观察
    console.log('⏰ 等待10秒...');
    await new Promise(resolve => setTimeout(resolve, 10000));

    // 关闭
    console.log('6. 关闭连接...');
    await client.close();
    console.log('✅ 测试完成!');

    process.exit(0);
  } catch (error) {
    console.error('❌ 测试失败:', error);
    console.error('错误详情:', error.stack);
    process.exit(1);
  }
}

testConnection();
