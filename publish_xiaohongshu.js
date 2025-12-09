#!/usr/bin/env node
// 小红书完整发布流程
const { spawn } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
}

class XiaohongshuPublisher {
  constructor() {
    this.mcp = null;
    this.id = 0;
    this.pending = new Map();
    this.buffer = '';
  }

  start() {
    return new Promise((resolve, reject) => {
      console.log('🚀 启动小红书 MCP...\n');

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
      }, 60000);
    });
  }

  async tool(name, args = {}) {
    return await this.send('tools/call', { name, arguments: args });
  }

  async nav(url) {
    console.log(`→ 导航到: ${url}`);
    return await this.tool('browser_navigate', { url });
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

  async click(desc, ref) {
    console.log(`  🖱  点击: ${desc}`);
    return await this.tool('browser_click', { element: desc, ref });
  }

  async type(desc, ref, text) {
    console.log(`  ⌨️  输入: ${desc}`);
    return await this.tool('browser_type', { element: desc, ref, text, submit: false });
  }

  parseRefs(pageText) {
    const refs = {};
    const lines = pageText.split('\n');
    for (const line of lines) {
      const match = line.match(/\[ref=([\w]+)\]/);
      if (match) {
        refs[match[1]] = line.trim();
      }
    }
    return refs;
  }

  async publish() {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('   📱 小红书自动发布');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // 步骤 1: 检查登录
    console.log('📋 步骤 1: 检查登录状态...\n');
    try {
      await this.tool('browser_is_login');
      console.log('✅ 已登录\n');
    } catch (e) {
      console.log('⚠️  未登录，正在获取二维码...\n');
      const qr = await this.tool('browser_get_qr_code');
      if (qr.content && qr.content[0] && qr.content[0].type === 'image') {
        console.log('✅ 二维码已生成，请在打开的浏览器中扫码登录\n');
        console.log('等待 30 秒供你登录...\n');
        await this.wait(30);
      }
    }

    // 步骤 2: 导航到发布页面
    console.log('📋 步骤 2: 导航到发布页面...\n');
    await this.nav('https://creator.xiaohongshu.com/publish/publish');
    await this.wait(5);

    // 步骤 3: 分析页面
    console.log('📋 步骤 3: 分析页面结构...\n');
    const page = await this.snap();
    const refs = this.parseRefs(page);

    console.log(`✅ 找到 ${Object.keys(refs).length} 个可交互元素\n`);

    // 显示页面 URL
    const urlMatch = page.match(/Page URL: (.+)/);
    if (urlMatch) {
      console.log(`当前页面: ${urlMatch[1]}\n`);
    }

    // 检查是否需要登录
    if (page.includes('登录') && page.includes('手机号')) {
      console.log('⚠️  页面要求登录，请在浏览器中完成登录\n');
      console.log('等待 60 秒...\n');
      await this.wait(60);

      await this.nav('https://creator.xiaohongshu.com/publish/publish');
      await this.wait(5);

      const newPage = await this.snap();
      const newRefs = this.parseRefs(newPage);
      Object.assign(refs, newRefs);
    }

    // 步骤 4: 填写内容
    console.log('📋 步骤 4: 填写发布内容...\n');

    const title = '🤖 使用 Claude Code 自动发布';
    const content = `大家好！这是我使用 Claude Code 自动化工具发布的笔记。

✨ 功能特点：
• 自动打开浏览器
• 自动登录小红书
• 自动填写标题和内容
• 一键发布

🔧 技术栈：
• Claude Code
• 小红书 MCP 协议
• Playwright 浏览器自动化

如果你也对自动化感兴趣，欢迎交流！

#自动化 #技术分享 #ClaudeCode #小红书`;

    // 查找标题输入框
    let titleRef = null;
    for (const [ref, line] of Object.entries(refs)) {
      if (line.toLowerCase().includes('标题') && line.includes('textbox')) {
        titleRef = ref;
        break;
      }
    }

    if (titleRef) {
      await this.type('标题', titleRef, title);
      console.log('✅ 标题已填写\n');
    } else {
      console.log('⚠️  未找到标题输入框\n');
    }

    // 查找内容输入框
    let contentRef = null;
    for (const [ref, line] of Object.entries(refs)) {
      const lower = line.toLowerCase();
      if ((lower.includes('内容') || lower.includes('正文') || lower.includes('textarea')) &&
          !lower.includes('简介')) {
        contentRef = ref;
        break;
      }
    }

    if (contentRef) {
      await this.type('内容', contentRef, content);
      console.log('✅ 内容已填写\n');
    } else {
      console.log('⚠️  未找到内容输入框\n');
    }

    await this.wait(2);

    // 步骤 5: 发布
    console.log('📋 步骤 5: 准备发布...\n');

    // 重新获取页面以查找发布按钮
    const finalPage = await this.snap();
    const finalRefs = this.parseRefs(finalPage);

    let publishRef = null;
    for (const [ref, line] of Object.entries(finalRefs)) {
      if (line.includes('发布') && line.includes('button')) {
        publishRef = ref;
        break;
      }
    }

    if (publishRef) {
      const confirm = await ask('🎉 内容已填写，是否发布？(y/n): ');
      if (confirm.toLowerCase() === 'y') {
        await this.click('发布按钮', publishRef);
        console.log('\n✅ 已点击发布！\n');
        await this.wait(5);
      } else {
        console.log('\n⏸️  已取消发布\n');
      }
    } else {
      console.log('⚠️  未找到发布按钮，请手动完成\n');
    }

    console.log('浏览器将保持打开 60 秒供你查看...\n');
    await this.wait(60);

    console.log('\n✅ 流程完成！\n');
  }

  close() {
    if (this.mcp) this.mcp.kill();
    rl.close();
  }
}

async function main() {
  const pub = new XiaohongshuPublisher();

  try {
    await pub.start();
    await pub.publish();
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  } finally {
    pub.close();
    process.exit(0);
  }
}

main().catch(console.error);
