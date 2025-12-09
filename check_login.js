#!/usr/bin/env node
// 获取小红书 Cookie 和登录状态
const { spawn } = require('child_process');

class CookieChecker {
  constructor() {
    this.mcp = null;
    this.id = 0;
    this.pending = new Map();
    this.buffer = '';
  }

  start() {
    return new Promise((resolve, reject) => {
      console.log('启动 MCP...\n');

      this.mcp = spawn('npx', ['xiaohongshu-mcp@latest'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      this.mcp.stdout.on('data', (data) => {
        this.buffer += data.toString();
        const lines = this.buffer.split('\n');
        this.buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const res = JSON.parse(line);
            if (res.id && this.pending.has(res.id)) {
              const { resolve, reject } = this.pending.get(res.id);
              this.pending.delete(res.id);
              if (res.error) reject(new Error(JSON.stringify(res.error)));
              else resolve(res.result);
            }
          } catch (e) {}
        }
      });

      this.mcp.stderr.on('data', (data) => {
        const msg = data.toString();
        if (!msg.includes('Warning')) {
          console.log('stderr:', msg);
        }
      });

      setTimeout(async () => {
        try {
          await this.send('initialize', {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: { name: 'cookie-checker', version: '1.0.0' }
          });
          console.log('✅ MCP 已连接\n');
          resolve();
        } catch (e) {
          reject(e);
        }
      }, 1500);
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');

      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`超时: ${method}`));
        }
      }, 30000);
    });
  }

  async tool(name, args = {}) {
    return await this.send('tools/call', { name, arguments: args });
  }

  close() {
    if (this.mcp) this.mcp.kill();
  }
}

async function main() {
  const checker = new CookieChecker();

  try {
    await checker.start();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  检查小红书登录状态');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // 测试 1: 获取二维码（这会打开浏览器）
    console.log('1. 尝试获取二维码（这会打开浏览器）...\n');
    try {
      const qrResult = await checker.tool('browser_get_qr_code');
      console.log('二维码结果:', JSON.stringify(qrResult, null, 2));
    } catch (e) {
      console.log('获取二维码失败:', e.message);
    }

    console.log('\n等待 5 秒...\n');
    await checker.tool('browser_wait', { time: 5 });

    // 测试 2: 检查登录状态
    console.log('2. 检查登录状态...\n');
    try {
      const loginResult = await checker.tool('browser_is_login');
      console.log('登录状态:', JSON.stringify(loginResult, null, 2));
    } catch (e) {
      console.log('检查登录失败:', e.message);
    }

    // 测试 3: 获取 Cookie
    console.log('\n3. 尝试获取 Cookie...\n');
    try {
      const cookieResult = await checker.tool('browser_get_xiaohongshu_cookie');
      console.log('Cookie 结果:', JSON.stringify(cookieResult, null, 2));
    } catch (e) {
      console.log('获取 Cookie 失败:', e.message);
    }

    console.log('\n浏览器将保持打开 30 秒...\n');
    await checker.tool('browser_wait', { time: 30 });

  } catch (error) {
    console.error('\n错误:', error.message);
    console.error(error.stack);
  } finally {
    checker.close();
    console.log('\n完成\n');
    process.exit(0);
  }
}

main().catch(console.error);
