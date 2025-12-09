#!/usr/bin/env node
// 精简版自动发布
const { spawn } = require('child_process');

class QuickPublisher {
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

      this.mcp.stderr.on('data', () => {});

      setTimeout(async () => {
        try {
          await this.send('initialize', {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: { name: 'quick', version: '1.0.0' }
          });
          console.log('MCP 已连接\n');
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

  async run() {
    console.log('='.repeat(50));
    console.log('   小红书快速发布');
    console.log('='.repeat(50) + '\n');

    // 直接导航
    console.log('1. 导航到发布页面...\n');
    await this.tool('browser_navigate', { url: 'https://creator.xiaohongshu.com/publish/publish' });
    console.log('等待 10 秒...\n');
    await this.tool('browser_wait', { time: 10 });

    // 获取页面
    console.log('2. 获取页面信息...\n');
    const res = await this.tool('browser_snapshot');
    const page = res.content[0].text;

    const urlMatch = page.match(/Page URL: (.+)/);
    if (urlMatch) console.log(`页面: ${urlMatch[1]}\n`);

    // 分析元素
    const refs = {};
    const lines = page.split('\n');
    for (const line of lines) {
      const m = line.match(/\[ref=([\w]+)\]/);
      if (m) {
        refs[m[1]] = line.trim();
      }
    }

    console.log(`找到 ${Object.keys(refs).length} 个元素\n`);

    // 检查登录页
    if (page.includes('登录') && page.includes('手机号')) {
      console.log('在登录页，等待 45 秒...\n');
      await this.tool('browser_wait', { time: 45 });

      await this.tool('browser_navigate', { url: 'https://creator.xiaohongshu.com/publish/publish' });
      await this.tool('browser_wait', { time: 10 });

      const res2 = await this.tool('browser_snapshot');
      const page2 = res2.content[0].text;
      const lines2 = page2.split('\n');

      Object.keys(refs).forEach(k => delete refs[k]);
      for (const line of lines2) {
        const m = line.match(/\[ref=([\w]+)\]/);
        if (m) {
          refs[m[1]] = line.trim();
        }
      }
    }

    // 准备内容
    const title = '🤖 AI 自动发布';
    const content = `使用 Claude Code 自动发布的笔记

✨ 自动化工具
🔧 小红书 MCP

#自动化 #ClaudeCode`;

    console.log(`标题: ${title}`);
    console.log(`内容: ${content.substring(0, 30)}...\n`);

    //填写
    console.log('3. 填写内容...\n');

    let filled = false;

    // 查找标题框
    for (const [ref, line] of Object.entries(refs)) {
      if ((line.includes('标题') || line.includes('title')) && line.includes('textbox')) {
        console.log(`填写标题 [${ref}]`);
        await this.tool('browser_type', { element: '标题', ref, text: title, submit: false });
        await this.tool('browser_wait', { time: 1 });
        filled = true;
        break;
      }
    }

    // 查找内容框
    for (const [ref, line] of Object.entries(refs)) {
      if ((line.includes('内容') || line.includes('正文') || line.includes('textarea')) && line.includes('textbox')) {
        console.log(`填写内容 [${ref}]`);
        await this.tool('browser_type', { element: '内容', ref, text: content, submit: false });
        await this.tool('browser_wait', { time: 2 });
        filled = true;
        break;
      }
    }

    if (!filled) {
      console.log('未找到输入框');
      console.log('显示所有 textbox:\n');
      for (const [ref, line] of Object.entries(refs)) {
        if (line.includes('textbox')) {
          console.log(`[${ref}] ${line.substring(0, 70)}`);
        }
      }
      console.log('\n等待 90 秒手动操作...\n');
      await this.tool('browser_wait', { time: 90 });
    }

    console.log('等待 5 秒...\n');
    await this.tool('browser_wait', { time: 5 });

    // 发布
    console.log('4. 查找发布按钮...\n');

    const res3 = await this.tool('browser_snapshot');
    const page3 = res3.content[0].text;
    const lines3 = page3.split('\n');

    const refs3 = {};
    for (const line of lines3) {
      const m = line.match(/\[ref=([\w]+)\]/);
      if (m) {
        refs3[m[1]] = line.trim();
      }
    }

    for (const [ref, line] of Object.entries(refs3)) {
      if (line.includes('发布') && line.includes('button')) {
        console.log(`点击发布 [${ref}]`);
        await this.tool('browser_click', { element: '发布', ref });
        await this.tool('browser_wait', { time: 5 });
        console.log('已发布！\n');
        break;
      }
    }

    console.log('等待 60 秒...\n');
    await this.tool('browser_wait', { time: 60 });

    console.log('完成！\n');
  }

  close() {
    if (this.mcp) this.mcp.kill();
  }
}

async function main() {
  const pub = new QuickPublisher();

  try {
    await pub.start();
    await pub.run();
  } catch (error) {
    console.error('错误:', error.message);
  } finally {
    pub.close();
    process.exit(0);
  }
}

main().catch(console.error);
