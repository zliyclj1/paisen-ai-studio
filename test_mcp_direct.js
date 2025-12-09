#!/usr/bin/env node
// 检查 xiaohongshu-mcp 状态
const { spawn } = require('child_process');

async function main() {
  console.log('启动 xiaohongshu-mcp 进行诊断...\n');

  // 尝试启动带调试信息的 MCP
  const mcp = spawn('npx', ['xiaohongshu-mcp@latest'], {
    stdio: 'inherit',
    env: { ...process.env, DEBUG: '*' }
  });

  mcp.on('error', (error) => {
    console.error('启动失败:', error);
  });

  mcp.on('close', (code) => {
    console.log(`\nMCP 进程退出，代码: ${code}`);
    process.exit(code);
  });

  // 30 秒后自动退出
  setTimeout(() => {
    console.log('\n30 秒已过，关闭进程...');
    mcp.kill();
  }, 30000);
}

main().catch(console.error);
