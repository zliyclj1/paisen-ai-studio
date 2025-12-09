#!/usr/bin/env node
// 使用二维码方式打开浏览器然后发布
const { spawn } = require('child_process');

class QRPublisher {
  constructor() {
    this.mcp = null;
    this.id = 0;
    this.pending = new Map();
    this.buffer = '';
  }

  start() {
    return new Promise((resolve, reject) => {
      console.log('🚀 启动 MCP...\n');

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
            clientInfo: { name: 'qr-publisher', version: '1.0.0' }
          });
          console.log('✅ 已连接\n');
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
    console.log('='.repeat(60));
    console.log('   📱 小红书自动发布系统');
    console.log('='.repeat(60) + '\n');

    // 步骤 1: 使用二维码打开浏览器（这个方法有效）
    console.log('【1/5】打开浏览器\n');
    console.log('正在获取二维码（这会打开浏览器）...');

    try {
      await this.tool('browser_get_qr_code');
      console.log('✅ 浏览器已打开\n');
    } catch (e) {
      console.log('继续...\n');
    }

    console.log('等待 3 秒...\n');
    await this.tool('browser_wait', { time: 3 });

    // 步骤 2: 导航到发布页面
    console.log('【2/5】导航到发布页面\n');

    try {
      await this.tool('browser_navigate', { url: 'https://creator.xiaohongshu.com/publish/publish' });
      console.log('✅ 已导航\n');
    } catch (e) {
      console.log('⚠️  导航出现问题，继续...\n');
    }

    console.log('等待 10 秒让页面加载...\n');
    await this.tool('browser_wait', { time: 10 });

    // 步骤 3: 获取页面
    console.log('【3/5】分析页面\n');

    const res = await this.tool('browser_snapshot');
    const page = res.content[0].text;

    const urlMatch = page.match(/Page URL: (.+)/);
    if (urlMatch) console.log(`当前: ${urlMatch[1]}\n`);

    // 解析元素
    const refs = new Map();
    const lines = page.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const m = line.match(/\[ref=([\w]+)\]/);
      if (m) {
        refs.set(m[1], line.trim());
      }
    }

    console.log(`找到 ${refs.size} 个元素\n`);

    // 检查是否在登录页
    if (page.includes('登录') && page.includes('手机号')) {
      console.log('⚠️  在登录页面\n');
      console.log('请在打开的浏览器中登录小红书');
      console.log('等待 60 秒...\n');
      await this.tool('browser_wait', { time: 60 });

      // 重新导航
      console.log('重新导航到发布页面...\n');
      try {
        await this.tool('browser_navigate', { url: 'https://creator.xiaohongshu.com/publish/publish' });
      } catch (e) {}

      await this.tool('browser_wait', { time: 10 });

      // 重新获取页面
      const res2 = await this.tool('browser_snapshot');
      const page2 = res2.content[0].text;
      const lines2 = page2.split('\n');

      refs.clear();
      for (const line of lines2) {
        const m = line.match(/\[ref=([\w]+)\]/);
        if (m) {
          refs.set(m[1], line.trim());
        }
      }
    }

    // 步骤 4: 填写内容
    console.log('【4/5】填写内容\n');

    const title = '🤖 AI 自动发布测试';
    const content = `这是使用 Claude Code 自动发布的笔记！

✨ 自动化工具测试
🔧 小红书 MCP

#自动化 #ClaudeCode #技术分享`;

    console.log(`标题: ${title}`);
    console.log(`内容长度: ${content.length} 字符\n`);

    // 查找并填写标题
    let titleFilled = false;
    for (const [ref, line] of refs.entries()) {
      const lower = line.toLowerCase();
      if ((lower.includes('标题') || lower.includes('title')) &&
          (lower.includes('textbox') || lower.includes('input'))) {
        console.log(`填写标题 [${ref}]`);
        try {
          await this.tool('browser_type', { element: '标题输入框', ref, text: title, submit: false });
          await this.tool('browser_wait', { time: 1 });
          console.log('✅ 标题已填写\n');
          titleFilled = true;
          break;
        } catch (e) {
          console.log(`  失败: ${e.message}\n`);
        }
      }
    }

    // 查找并填写内容
    let contentFilled = false;
    for (const [ref, line] of refs.entries()) {
      const lower = line.toLowerCase();
      if ((lower.includes('内容') || lower.includes('正文') ||
           lower.includes('textarea') || lower.includes('描述')) &&
          lower.includes('textbox') && !lower.includes('简介')) {
        console.log(`填写内容 [${ref}]`);
        try {
          await this.tool('browser_type', { element: '内容输入框', ref, text: content, submit: false });
          await this.tool('browser_wait', { time: 2 });
          console.log('✅ 内容已填写\n');
          contentFilled = true;
          break;
        } catch (e) {
          console.log(`  失败: ${e.message}\n`);
        }
      }
    }

    if (!titleFilled || !contentFilled) {
      console.log('⚠️  部分内容未能自动填写\n');
      console.log('可用的 textbox 元素:');
      let count = 0;
      for (const [ref, line] of refs.entries()) {
        if (line.includes('textbox')) {
          console.log(`  [${ref}] ${line.substring(0, 80)}`);
          count++;
          if (count >= 10) break;
        }
      }
      console.log('\n请在浏览器中手动完成填写');
      console.log('等待 90 秒...\n');
      await this.tool('browser_wait', { time: 90 });
    }

    console.log('等待 5 秒...\n');
    await this.tool('browser_wait', { time: 5 });

    // 步骤 5: 发布
    console.log('【5/5】发布\n');

    // 重新获取页面
    const res3 = await this.tool('browser_snapshot');
    const page3 = res3.content[0].text;
    const lines3 = page3.split('\n');

    const refs3 = new Map();
    for (const line of lines3) {
      const m = line.match(/\[ref=([\w]+)\]/);
      if (m) {
        refs3.set(m[1], line.trim());
      }
    }

    let published = false;
    for (const [ref, line] of refs3.entries()) {
      if (line.includes('发布') && line.includes('button')) {
        console.log(`点击发布按钮 [${ref}]`);
        try {
          await this.tool('browser_click', { element: '发布按钮', ref });
          await this.tool('browser_wait', { time: 5 });
          console.log('✅ 已点击发布！\n');
          published = true;
          break;
        } catch (e) {
          console.log(`  失败: ${e.message}\n`);
        }
      }
    }

    if (!published) {
      console.log('⚠️  未能自动点击发布\n');
      console.log('可用的 button 元素:');
      let count = 0;
      for (const [ref, line] of refs3.entries()) {
        if (line.includes('button')) {
          console.log(`  [${ref}] ${line.substring(0, 80)}`);
          count++;
          if (count >= 10) break;
        }
      }
      console.log('\n请在浏览器中手动点击发布');
    }

    console.log('\n等待 60 秒供你查看结果...\n');
    await this.tool('browser_wait', { time: 60 });

    console.log('\n' + '='.repeat(60));
    console.log('   ✅ 流程完成！');
    console.log('='.repeat(60) + '\n');
  }

  close() {
    if (this.mcp) this.mcp.kill();
  }
}

async function main() {
  const pub = new QRPublisher();

  try {
    await pub.start();
    await pub.run();
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
    console.error(error.stack);
  } finally {
    pub.close();
    console.log('\n👋 结束\n');
    process.exit(0);
  }
}

main().catch(console.error);
