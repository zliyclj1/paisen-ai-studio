#!/usr/bin/env node
// 小红书全自动发布 - 无交互版本
const { spawn } = require('child_process');

class AutoPublisher {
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
            clientInfo: { name: 'auto-publisher', version: '1.0.0' }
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
    console.log(`🔗 ${url}`);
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
    console.log(`  🖱  ${desc}`);
    return await this.tool('browser_click', { element: desc, ref });
  }

  async type(desc, ref, text) {
    console.log(`  ⌨  ${desc}`);
    return await this.tool('browser_type', { element: desc, ref, text, submit: false });
  }

  parseRefs(pageText) {
    const refs = new Map();
    const lines = pageText.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(/\[ref=([\w]+)\]/);
      if (match) {
        const ref = match[1];
        const context = lines.slice(Math.max(0, i - 2), i + 3).join(' ');
        refs.set(ref, {
          line: line.trim(),
          context: context.toLowerCase()
        });
      }
    }

    return refs;
  }

  findElement(refs, keywords, type = null) {
    const scored = [];

    for (const [ref, info] of refs.entries()) {
      const text = info.context;
      let score = 0;

      // 计算匹配分数
      for (const kw of keywords) {
        if (text.includes(kw.toLowerCase())) {
          score += 10;
        }
      }

      if (type && text.includes(type.toLowerCase())) {
        score += 5;
      }

      if (score > 0) {
        scored.push({ ref, info, score });
      }
    }

    // 返回分数最高的
    scored.sort((a, b) => b.score - a.score);
    return scored.length > 0 ? scored[0] : null;
  }

  async run() {
    console.log('='.repeat(60));
    console.log('   🤖 小红书全自动发布系统');
    console.log('='.repeat(60) + '\n');

    // 步骤 1: 检查登录
    console.log('【步骤 1/6】检查登录状态\n');

    try {
      const cookie = await this.tool('browser_get_xiaohongshu_cookie');
      if (cookie && cookie.content && cookie.content[0]) {
        const cookieText = cookie.content[0].text;
        if (cookieText.includes('web_session')) {
          console.log('✅ 已检测到登录状态\n');
        }
      }
    } catch (e) {
      console.log('⚠️  未检测到登录 Cookie\n');
    }

    // 步骤 2: 导航
    console.log('【步骤 2/6】导航到发布页面\n');

    await this.nav('https://creator.xiaohongshu.com/publish/publish');
    console.log('⏳ 等待 8 秒让页面完全加载...\n');
    await this.wait(8);

    // 步骤 3: 分析页面
    console.log('【步骤 3/6】分析页面结构\n');

    let page = await this.snap();
    let refs = this.parseRefs(page);

    console.log(`📊 找到 ${refs.size} 个元素`);

    const urlMatch = page.match(/Page URL: (.+)/);
    if (urlMatch) console.log(`📍 ${urlMatch[1]}\n`);

    // 检查是否在登录页
    if (page.includes('登录') && page.includes('手机号')) {
      console.log('⚠️  页面跳转到登录页，等待 30 秒...\n');
      await this.wait(30);

      console.log('重新导航到发布页面...\n');
      await this.nav('https://creator.xiaohongshu.com/publish/publish');
      await this.wait(8);

      page = await this.snap();
      refs = this.parseRefs(page);
    }

    // 步骤 4: 准备内容
    console.log('【步骤 4/6】准备发布内容\n');

    const title = '🤖 AI 自动发布测试';
    const content = `这是使用 Claude Code 自动发布的笔记！

✨ 功能：
• 自动化浏览器操作
• 智能识别页面元素
• 一键发布内容

🔧 技术：
• Claude Code
• 小红书 MCP
• Playwright

#自动化 #ClaudeCode #小红书`;

    console.log(`📝 标题: ${title}`);
    console.log(`📝 内容: ${content.substring(0, 50)}...\n`);

    // 步骤 5: 填写表单
    console.log('【步骤 5/6】填写表单\n');

    // 查找并填写标题
    console.log('🔍 查找标题框...');
    const titleEl = this.findElement(
      refs,
      ['标题', 'title', '请输入标题', '填写标题'],
      'textbox'
    );

    if (titleEl) {
      console.log(`✅ 找到: ${titleEl.info.line.substring(0, 60)}`);
      await this.type('标题', titleEl.ref, title);
      await this.wait(1);
      console.log('✅ 标题已填写\n');
    } else {
      console.log('❌ 未找到标题框\n');
      // 显示所有 textbox 元素
      console.log('可用输入框:');
      for (const [ref, info] of refs.entries()) {
        if (info.line.includes('textbox') || info.line.includes('input')) {
          console.log(`  [${ref}] ${info.line.substring(0, 70)}`);
        }
      }
      console.log('');
    }

    // 查找并填写内容
    console.log('🔍 查找内容框...');
    const contentEl = this.findElement(
      refs,
      ['内容', 'content', '正文', 'textarea', '填写笔记内容', '描述'],
      'textbox'
    );

    if (contentEl) {
      console.log(`✅ 找到: ${contentEl.info.line.substring(0, 60)}`);
      await this.type('内容', contentEl.ref, content);
      await this.wait(2);
      console.log('✅ 内容已填写\n');
    } else {
      console.log('❌ 未找到内容框\n');
    }

    if (!titleEl && !contentEl) {
      console.log('⚠️  无法自动填写，请手动操作');
      console.log('⏳ 等待 90 秒供你手动填写...\n');
      await this.wait(90);
    }

    console.log('⏳ 等待 5 秒...\n');
    await this.wait(5);

    // 步骤 6: 发布
    console.log('【步骤 6/6】发布\n');

    // 重新获取页面
    console.log('🔍 查找发布按钮...');
    page = await this.snap();
    refs = this.parseRefs(page);

    const publishEl = this.findElement(
      refs,
      ['发布', 'publish', '提交'],
      'button'
    );

    if (publishEl) {
      console.log(`✅ 找到: ${publishEl.info.line.substring(0, 60)}`);
      console.log('\n🚀 点击发布...');
      await this.click('发布按钮', publishEl.ref);
      await this.wait(5);
      console.log('✅ 发布完成！\n');
    } else {
      console.log('❌ 未找到发布按钮\n');
      console.log('可用按钮:');
      for (const [ref, info] of refs.entries()) {
        if (info.line.includes('button')) {
          console.log(`  [${ref}] ${info.line.substring(0, 70)}`);
        }
      }
      console.log('\n⚠️  请手动点击发布按钮');
    }

    console.log('⏳ 浏览器将保持打开 60 秒...\n');
    await this.wait(60);

    console.log('\n' + '='.repeat(60));
    console.log('   ✅ 流程完成！');
    console.log('='.repeat(60) + '\n');
  }

  close() {
    if (this.mcp) this.mcp.kill();
  }
}

async function main() {
  const pub = new AutoPublisher();

  try {
    await pub.start();
    await pub.run();
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  } finally {
    pub.close();
    console.log('👋 结束\n');
    process.exit(0);
  }
}

main().catch(console.error);
