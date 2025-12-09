#!/usr/bin/env node
// 调试页面结构
const { spawn } = require('child_process');

class PageDebugger {
  constructor() {
    this.mcp = null;
    this.id = 0;
    this.pending = new Map();
    this.buffer = '';
  }

  start() {
    return new Promise((resolve, reject) => {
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

      this.mcp.stderr.on('data', () => {});

      setTimeout(async () => {
        try {
          await this.send('initialize', {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: { name: 'debugger', version: '1.0.0' }
          });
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
      }, 60000);
    });
  }

  async tool(name, args = {}) {
    return await this.send('tools/call', { name, arguments: args });
  }

  async wait(sec) {
    return await this.tool('browser_wait', { time: sec });
  }

  async snap() {
    const res = await this.tool('browser_snapshot');
    if (res.content && res.content[0]) {
      return res.content[0].text;
    }
    return '';
  }

  close() {
    if (this.mcp) this.mcp.kill();
  }
}

async function main() {
  const dbg = new PageDebugger();

  try {
    console.log('启动 MCP...\n');
    await dbg.start();
    console.log('已连接\n');

    console.log('获取当前页面快照...\n');
    const page = await dbg.snap();

    console.log('================================');
    console.log('完整页面结构:');
    console.log('================================\n');
    console.log(page);
    console.log('\n================================\n');

    console.log('浏览器将保持打开 30 秒...\n');
    await dbg.wait(30);

  } catch (error) {
    console.error('错误:', error.message);
  } finally {
    dbg.close();
    process.exit(0);
  }
}

main().catch(console.error);
