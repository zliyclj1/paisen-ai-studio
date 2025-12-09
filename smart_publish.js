#!/usr/bin/env node
// 小红书智能自动发布系统 - 终极版
const { spawn } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
}

class SmartPublisher {
  constructor() {
    this.mcp = null;
    this.id = 0;
    this.pending = new Map();
    this.buffer = '';
  }

  start() {
    return new Promise((resolve, reject) => {
      console.log('🚀 正在启动小红书 MCP 服务器...\n');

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
            clientInfo: { name: 'smart-publisher', version: '1.0.0' }
          });
          console.log('✅ MCP 服务器已连接\n');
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
          reject(new Error(`请求超时: ${method}`));
        }
      }, 90000);
    });
  }

  async tool(name, args = {}) {
    return await this.send('tools/call', { name, arguments: args });
  }

  async nav(url) {
    console.log(`\n🔗 导航到: ${url}`);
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
    console.log(`  🖱️  点击: ${desc}`);
    return await this.tool('browser_click', { element: desc, ref });
  }

  async type(desc, ref, text) {
    console.log(`  ⌨️  输入: ${desc} (${text.length} 字符)`);
    return await this.tool('browser_type', { element: desc, ref, text, submit: false });
  }

  async getCookie() {
    try {
      const res = await this.tool('browser_get_xiaohongshu_cookie');
      return res;
    } catch (e) {
      return null;
    }
  }

  parseRefs(pageText) {
    const refs = new Map();
    const lines = pageText.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(/\[ref=([\w]+)\]/);
      if (match) {
        const ref = match[1];
        // 获取上下文（前后几行）
        const context = lines.slice(Math.max(0, i - 2), i + 3).join('\n');
        refs.set(ref, {
          line: line.trim(),
          context: context,
          index: i
        });
      }
    }

    return refs;
  }

  findElementByKeywords(refs, keywords, elementType = null) {
    for (const [ref, info] of refs.entries()) {
      const text = (info.line + ' ' + info.context).toLowerCase();

      // 检查是否包含关键词
      const hasKeyword = keywords.some(kw => text.includes(kw.toLowerCase()));

      // 检查元素类型（如果指定）
      const hasType = elementType ? text.includes(elementType.toLowerCase()) : true;

      if (hasKeyword && hasType) {
        return { ref, info };
      }
    }

    return null;
  }

  async publish() {
    console.log('\n' + '='.repeat(50));
    console.log('   🤖 小红书智能自动发布系统');
    console.log('='.repeat(50) + '\n');

    // 阶段 1: 打开浏览器并检查登录
    console.log('📋 阶段 1/5: 打开浏览器并检查登录\n');

    console.log('正在打开小红书...');
    await this.nav('https://www.xiaohongshu.com/explore');
    await this.wait(3);

    console.log('\n✅ 浏览器已打开');
    console.log('📱 请确保你已经在浏览器中登录小红书账号\n');

    const ready = await ask('👉 是否已登录？(输入 y 继续): ');
    if (ready.toLowerCase() !== 'y') {
      console.log('\n⏸️  请先登录，然后重新运行脚本');
      return;
    }

    // 检查 Cookie
    console.log('\n正在验证登录状态...');
    const cookie = await this.getCookie();
    if (cookie && cookie.content && cookie.content[0]) {
      console.log('✅ 已检测到登录 Cookie\n');
    }

    // 阶段 2: 导航到发布页面
    console.log('📋 阶段 2/5: 导航到创作者中心\n');

    await this.nav('https://creator.xiaohongshu.com/publish/publish');
    console.log('等待页面加载...');
    await this.wait(5);

    // 阶段 3: 分析页面结构
    console.log('\n📋 阶段 3/5: 分析页面结构\n');

    const page = await this.snap();
    const refs = this.parseRefs(page);

    console.log(`✅ 页面快照已获取`);
    console.log(`📊 找到 ${refs.size} 个可交互元素\n`);

    // 显示当前页面信息
    const urlMatch = page.match(/Page URL: (.+)/);
    const titleMatch = page.match(/Page Title: (.+)/);

    if (urlMatch) console.log(`📍 当前页面: ${urlMatch[1]}`);
    if (titleMatch) console.log(`📄 页面标题: ${titleMatch[1]}\n`);

    // 检查是否在登录页
    if (page.includes('登录') && page.includes('手机号')) {
      console.log('⚠️  检测到登录页面\n');
      console.log('请在浏览器中完成登录，完成后按 Enter 继续...');
      await ask('');

      await this.nav('https://creator.xiaohongshu.com/publish/publish');
      await this.wait(5);

      const newPage = await this.snap();
      const newRefs = this.parseRefs(newPage);
      refs.clear();
      for (const [k, v] of newRefs) {
        refs.set(k, v);
      }
    }

    // 显示页面结构样本
    console.log('📝 页面结构预览:\n');
    const lines = page.split('\n').slice(0, 30);
    lines.forEach(line => {
      if (line.trim()) console.log('  ' + line.substring(0, 100));
    });
    console.log('\n');

    // 阶段 4: 智能填写内容
    console.log('📋 阶段 4/5: 填写发布内容\n');

    const title = '🤖 使用 AI 自动化发布笔记';
    const content = `大家好！这是我使用 Claude Code 自动发布的第一条笔记。

✨ 实现的功能：
• 自动打开浏览器
• 自动检测登录状态
• 自动导航到发布页面
• 自动填写标题和内容
• 自动点击发布按钮

🔧 使用的技术：
• Claude Code - AI 编程助手
• 小红书 MCP 协议
• Playwright 浏览器自动化

💡 这个工具可以帮助创作者：
• 批量发布内容
• 定时发布笔记
• 提高发布效率

如果你也对自动化感兴趣，欢迎交流！

#自动化 #技术分享 #ClaudeCode #小红书 #AI工具`;

    console.log('正在查找标题输入框...');

    // 智能查找标题框
    let titleElement = this.findElementByKeywords(
      refs,
      ['标题', 'title', '请输入标题'],
      'textbox'
    );

    if (!titleElement) {
      // 尝试更宽松的匹配
      titleElement = this.findElementByKeywords(
        refs,
        ['标题', 'title'],
        'input'
      );
    }

    if (titleElement) {
      console.log(`✅ 找到标题框: ${titleElement.info.line.substring(0, 50)}...`);
      await this.type('标题', titleElement.ref, title);
      console.log('✅ 标题填写完成\n');
    } else {
      console.log('⚠️  未找到标题输入框\n');
      console.log('可用的输入元素:');
      let count = 0;
      for (const [ref, info] of refs.entries()) {
        if (info.line.includes('textbox') || info.line.includes('input')) {
          console.log(`  [${ref}] ${info.line.substring(0, 80)}`);
          count++;
          if (count >= 5) break;
        }
      }
      console.log('');
    }

    console.log('正在查找内容输入框...');

    // 智能查找内容框
    let contentElement = this.findElementByKeywords(
      refs,
      ['内容', 'content', '正文', '描述', 'textarea', '请输入内容'],
      'textbox'
    );

    if (!contentElement) {
      // 尝试其他关键词
      contentElement = this.findElementByKeywords(
        refs,
        ['填写', '编辑', 'editor'],
        'textbox'
      );
    }

    if (contentElement) {
      console.log(`✅ 找到内容框: ${contentElement.info.line.substring(0, 50)}...`);
      await this.type('内容', contentElement.ref, content);
      console.log('✅ 内容填写完成\n');
    } else {
      console.log('⚠️  未找到内容输入框\n');
    }

    if (!titleElement && !contentElement) {
      console.log('❌ 未能自动识别输入框');
      console.log('💡 建议：请在浏览器中手动填写内容\n');

      const manual = await ask('是否需要我等待你手动填写？(输入 y 等待 60 秒): ');
      if (manual.toLowerCase() === 'y') {
        console.log('\n⏳ 等待 60 秒供你手动填写...\n');
        await this.wait(60);
      }
    } else {
      console.log('⏳ 等待 3 秒让内容加载...\n');
      await this.wait(3);
    }

    // 阶段 5: 发布
    console.log('📋 阶段 5/5: 发布笔记\n');

    console.log('重新获取页面状态...');
    const finalPage = await this.snap();
    const finalRefs = this.parseRefs(finalPage);

    console.log('正在查找发布按钮...');

    // 智能查找发布按钮
    let publishButton = this.findElementByKeywords(
      finalRefs,
      ['发布', 'publish', '提交', 'submit'],
      'button'
    );

    if (publishButton) {
      console.log(`✅ 找到发布按钮: ${publishButton.info.line.substring(0, 50)}...`);

      const confirm = await ask('\n🎉 一切就绪！是否立即发布？(输入 y 发布): ');

      if (confirm.toLowerCase() === 'y') {
        console.log('\n🚀 正在发布...');
        await this.click('发布按钮', publishButton.ref);

        console.log('\n✅ 已点击发布按钮！');
        console.log('⏳ 等待 5 秒检查发布结果...\n');
        await this.wait(5);

        const resultPage = await this.snap();
        if (resultPage.includes('成功') || resultPage.includes('发布成功')) {
          console.log('🎉 发布成功！');
        } else if (resultPage.includes('失败') || resultPage.includes('错误')) {
          console.log('⚠️  发布可能失败，请在浏览器中检查');
        } else {
          console.log('✅ 发布请求已提交');
        }
      } else {
        console.log('\n⏸️  已取消发布');
      }
    } else {
      console.log('⚠️  未找到发布按钮\n');
      console.log('可用的按钮元素:');
      let count = 0;
      for (const [ref, info] of finalRefs.entries()) {
        if (info.line.includes('button')) {
          console.log(`  [${ref}] ${info.line.substring(0, 80)}`);
          count++;
          if (count >= 5) break;
        }
      }
      console.log('\n💡 请在浏览器中手动点击发布按钮');
    }

    console.log('\n⏳ 浏览器将保持打开 30 秒供你查看结果...\n');
    await this.wait(30);

    console.log('\n' + '='.repeat(50));
    console.log('   ✅ 发布流程已完成！');
    console.log('='.repeat(50) + '\n');
  }

  close() {
    if (this.mcp) this.mcp.kill();
    rl.close();
  }
}

async function main() {
  const pub = new SmartPublisher();

  try {
    await pub.start();
    await pub.publish();
  } catch (error) {
    console.error('\n❌ 发生错误:', error.message);
    console.error('\n详细信息:', error.stack);
  } finally {
    pub.close();
    console.log('\n👋 程序结束\n');
    process.exit(0);
  }
}

main().catch(console.error);
