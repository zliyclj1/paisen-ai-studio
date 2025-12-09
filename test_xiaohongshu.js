// 测试小红书 MCP 功能
const { spawn } = require('child_process');
const readline = require('readline');

// 启动 xiaohongshu-mcp 服务器
const mcpProcess = spawn('npx', ['xiaohongshu-mcp@latest'], {
  stdio: ['pipe', 'pipe', 'pipe']
});

let responseBuffer = '';

mcpProcess.stdout.on('data', (data) => {
  responseBuffer += data.toString();
  console.log('MCP 输出:', data.toString());
});

mcpProcess.stderr.on('data', (data) => {
  console.error('MCP 错误:', data.toString());
});

// 初始化请求
const initRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: {
      name: 'test-client',
      version: '1.0.0'
    }
  }
};

// 等待服务器启动
setTimeout(() => {
  console.log('发送初始化请求...');
  mcpProcess.stdin.write(JSON.stringify(initRequest) + '\n');

  // 等待初始化响应后，列出可用工具
  setTimeout(() => {
    const toolsRequest = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
      params: {}
    };
    console.log('请求工具列表...');
    mcpProcess.stdin.write(JSON.stringify(toolsRequest) + '\n');

    // 等待几秒后关闭
    setTimeout(() => {
      mcpProcess.kill();
      process.exit(0);
    }, 5000);
  }, 2000);
}, 2000);

mcpProcess.on('error', (error) => {
  console.error('启动 MCP 进程失败:', error);
  process.exit(1);
});

mcpProcess.on('close', (code) => {
  console.log(`MCP 进程退出，代码: ${code}`);
});
