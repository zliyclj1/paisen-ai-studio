#!/usr/bin/env node
// 小红书发布工具 - 简化版
const { spawn } = require('child_process');

class SimplePublisher {
  constructor() {
    this.mcp = null;
    this.id = 0;
    this.pending = new Map();
    this.buffer = '';
  }

  start() {
    return new Promise((resolve, reject) => {
      console.log('🚀 启动 MCP 服务器...\n');

      // 使用 headless=false 确保浏览器可见
      this.mcp = spawn('npx', ['xiaohongshu-mcp@latest'], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env }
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
        if (!msg.includes('ExperimentalWarning')) {
          console.error('stderr:', msg);
        }
      });

      this.mcp.on('error', reject);

      // 初始化
      setTimeout(async () => {
        try {
          await this.send('initialize', {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: { name: 'publisher', version: '1.0.0' }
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
      }, 90000);
    });
  }

  async tool(name, args = {}) {
    return await this.send('tools/call', { name, arguments: args });
  }

  async nav(url) {
    console.log(`→ ${url}`);
    try {
      const result = await this.tool('browser_navigate', { url });
      await this.wait(3);
      return result;
    } catch (e) {
      console.error('导航失败:', e.message);
      // 继续执行
    }
  }

  async wait(sec) {
    await this.tool('browser_wait', { time: sec });
  }

  async snap() {
    const res = await this.tool('browser_snapshot');
    if (res.content && res.content[0]) {
      return res.content[0].text;
    }
    return '';
  }

  async click(elem, ref) {
    console.log(`点击: ${elem}`);
    await this.tool('browser_click', { element: elem, ref });
    await this.wait(1);
  }

  async input(elem, ref, text) {
    console.log(`输入: ${elem}`);
    await this.tool('browser_type', { element: elem, ref, text, submit: false });
    await this.wait(0.5);
  }

  close() {
    if (this.mcp) this.mcp.kill();
  }
}

async function main() {
  const pub = new SimplePublisher();

  try {
    await pub.start();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  📱 小红书自动发布工具');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // 方法1: 直接导航到创作者中心
    console.log('📝 导航到发布页面...\n');
    await pub.nav('https://creator.xiaohongshu.com/publish/publish');

    // 获取页面快照
    console.log('📸 获取页面状态...\n');
    const page = await pub.snap();

    // 显示页面URL
    const urlMatch = page.match(/Page URL: (.+)/);
    if (urlMatch) {
      console.log('当前页面:', urlMatch[1]);
    }

    console.log('\n页面内容:');
    console.log(page.substring(0, 2000));
    console.log('\n...\n');

    // 检查是否需要登录
    if (page.includes('登录') && (page.includes('手机号') || page.includes('验证码'))) {
      console.log('⚠️  需要登录\n');
      console.log('浏览器已打开，请在浏览器中完成登录');
      console.log('登录后，脚本将自动继续...\n');
      console.log('等待 60 秒...\n');

      await pub.wait(60);

      // 重新导航
      await pub.nav('https://creator.xiaohongshu.com/publish/publish');
      await pub.wait(3);
    }

    // 再次获取页面
    const page2 = await pub.snap();
    console.log('\n当前页面快照:\n');
    console.log(page2);
    console.log('\n');

    // 提取所有 ref
    const refs = {};
    const matches = [...page2.matchAll(/\[ref=([\w]+)\]/g)];
    for (const m of matches) {
      const ref = m[1];
      const start = Math.max(0, m.index - 100);
      const ctx = page2.substring(start, m.index + 20);
      refs[ref] = ctx;
    }

    console.log(`找到 ${Object.keys(refs).length} 个可交互元素\n`);

    // 查找标题框
    let titleRef = null;
    for (const [ref, ctx] of Object.entries(refs)) {
      if (ctx.includes('标题') && (ctx.includes('textbox') || ctx.includes('input'))) {
        titleRef = ref;
        console.log('找到标题框:', ref);
        break;
      }
    }

    // 查找内容框
    let contentRef = null;
    for (const [ref, ctx] of Object.entries(refs)) {
      if ((ctx.includes('内容') || ctx.includes('正文')) && ctx.includes('textbox')) {
        contentRef = ref;
        console.log('找到内容框:', ref);
        break;
      }
    }

    console.log('\n');

    // 填写内容
    const title = '🤖 AI 自动化发布测试';
    const content = `大家好！这是使用 Claude Code 自动发布的笔记。

功能：
✨ 自动打开浏览器
✨ 自动填写内容
✨ 一键发布

#自动化 #技术分享 #ClaudeCode`;

    if (titleRef) {
      await pub.input('标题', titleRef, title);
      console.log('✅ 标题已填写\n');
    }

    if (contentRef) {
      await pub.input('内容', contentRef, content);
      console.log('✅ 内容已填写\n');
    }

    if (!titleRef && !contentRef) {
      console.log('⚠️  未找到输入框，请手动填写\n');
    }

    console.log('浏览器将保持打开 120 秒供你完成发布...\n');
    await pub.wait(120);

    console.log('✅ 完成\n');

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  } finally {
    pub.close();
    console.log('👋 结束\n');
    process.exit(0);
  }
}

main().catch(console.error);
