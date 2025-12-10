#!/usr/bin/env node
// 小红书完全自动化发布工具
const { spawn } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

class XiaohongshuFullAutoPublisher {
  constructor() {
    this.mcpProcess = null;
    this.requestId = 0;
    this.pendingRequests = new Map();
    this.responseBuffer = '';
  }

  async start() {
    return new Promise((resolve, reject) => {
      console.log('🚀 正在启动小红书 MCP 服务器...\n');
      this.mcpProcess = spawn('npx', ['xiaohongshu-mcp@latest'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      this.mcpProcess.stdout.on('data', (data) => {
        this.handleResponse(data);
      });

      this.mcpProcess.stderr.on('data', (data) => {
        const msg = data.toString();
        if (!msg.includes('ExperimentalWarning') && !msg.includes('punycode')) {
          console.error('⚠️  ', msg);
        }
      });

      this.mcpProcess.on('error', reject);

      setTimeout(() => {
        this.initialize().then(resolve).catch(reject);
      }, 1500);
    });
  }

  handleResponse(data) {
    this.responseBuffer += data.toString();
    const lines = this.responseBuffer.split('\n');
    this.responseBuffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const response = JSON.parse(line);
        if (response.id && this.pendingRequests.has(response.id)) {
          const { resolve, reject } = this.pendingRequests.get(response.id);
          this.pendingRequests.delete(response.id);

          if (response.error) {
            reject(new Error(response.error.message || JSON.stringify(response.error)));
          } else {
            resolve(response.result);
          }
        }
      } catch (e) {
        // 忽略
      }
    }
  }

  async sendRequest(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId;
      const request = { jsonrpc: '2.0', id, method, params };
      this.pendingRequests.set(id, { resolve, reject });
      this.mcpProcess.stdin.write(JSON.stringify(request) + '\n');

      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`请求超时: ${method}`));
        }
      }, 60000);
    });
  }

  async initialize() {
    const result = await this.sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'xiaohongshu-publisher', version: '3.0.0' }
    });
    console.log('✅ MCP 已连接:', result.serverInfo.name, '\n');
    return result;
  }

  async callTool(name, args = {}) {
    return await this.sendRequest('tools/call', { name, arguments: args });
  }

  async navigate(url) {
    console.log(`🔗 导航: ${url}`);
    await this.callTool('browser_navigate', { url });
    await this.wait(2);
  }

  async snapshot() {
    return await this.callTool('browser_snapshot');
  }

  async click(element, ref) {
    console.log(`🖱️  点击: ${element}`);
    await this.callTool('browser_click', { element, ref });
    await this.wait(1);
  }

  async type(element, ref, text, submit = false) {
    console.log(`⌨️  输入: ${element}`);
    await this.callTool('browser_type', { element, ref, text, submit });
    await this.wait(0.5);
  }

  async wait(seconds) {
    await this.callTool('browser_wait', { time: seconds });
  }

  parseSnapshot(snapshot) {
    if (!snapshot.content || !snapshot.content[0]) return null;
    const text = snapshot.content[0].text;
    const refs = {};

    // 提取所有带 ref 的元素
    const lines = text.split('\n');
    for (const line of lines) {
      const match = line.match(/\[ref=([\w]+)\]/);
      if (match) {
        refs[match[1]] = line.trim();
      }
    }

    return { text, refs };
  }

  async autoLogin() {
    console.log('\n📱 开始自动登录流程...\n');

    // 导航到登录页面
    await this.navigate('https://creator.xiaohongshu.com/login');

    // 获取页面快照
    const snap = await this.snapshot();
    const parsed = this.parseSnapshot(snap);

    if (!parsed) {
      throw new Error('无法解析页面');
    }

    // 查找手机号输入框
    let phoneRef = null;
    for (const [ref, text] of Object.entries(parsed.refs)) {
      if (text.includes('手机号') && text.includes('textbox')) {
        phoneRef = ref;
        break;
      }
    }

    if (!phoneRef) {
      console.log('❌ 未找到手机号输入框');
      return false;
    }

    // 请求用户输入手机号
    const phone = await question('📱 请输入手机号: ');
    await this.type('手机号输入框', phoneRef, phone, false);
    console.log('✅ 手机号已填写\n');

    // 查找并点击"发送验证码"按钮
    const sendCodeRef = Object.keys(parsed.refs).find(ref =>
      parsed.refs[ref].includes('发送验证码')
    );

    if (sendCodeRef) {
      await this.click('发送验证码按钮', sendCodeRef);
      console.log('✅ 已发送验证码\n');
    } else {
      console.log('⚠️  请手动点击"发送验证码"按钮\n');
    }

    await this.wait(2);

    // 重新获取页面快照（验证码框可能会出现）
    const snap2 = await this.snapshot();
    const parsed2 = this.parseSnapshot(snap2);

    // 查找验证码输入框
    let codeRef = null;
    for (const [ref, text] of Object.entries(parsed2.refs)) {
      if (text.includes('验证码') && text.includes('textbox')) {
        codeRef = ref;
        break;
      }
    }

    if (!codeRef) {
      console.log('❌ 未找到验证码输入框');
      return false;
    }

    // 请求用户输入验证码
    const code = await question('🔑 请输入验证码: ');
    await this.type('验证码输入框', codeRef, code, false);
    console.log('✅ 验证码已填写\n');

    // 查找登录按钮
    let loginBtnRef = null;
    for (const [ref, text] of Object.entries(parsed2.refs)) {
      if ((text.includes('登') && text.includes('录')) && text.includes('button')) {
        loginBtnRef = ref;
        break;
      }
    }

    if (!loginBtnRef) {
      console.log('❌ 未找到登录按钮');
      return false;
    }

    // 点击登录
    await this.click('登录按钮', loginBtnRef);
    console.log('✅ 已点击登录\n');

    await this.wait(5);

    console.log('✅ 登录流程完成\n');
    return true;
  }

  async publishContent(title, content) {
    console.log('\n📝 开始发布内容...\n');

    // 导航到发布页面
    await this.navigate('https://creator.xiaohongshu.com/publish/publish');
    await this.wait(3);

    // 获取页面快照
    let snap = await this.snapshot();
    let parsed = this.parseSnapshot(snap);

    console.log('📄 当前页面:', parsed.text.split('\n')[0], '\n');

    // 如果还在登录页面，等待用户登录
    if (parsed.text.includes('手机号') && parsed.text.includes('验证码')) {
      console.log('⚠️  检测到仍在登录页面\n');
      const needLogin = await question('是否需要自动登录？(y/n): ');
      if (needLogin.toLowerCase() === 'y') {
        await this.autoLogin();
        await this.navigate('https://creator.xiaohongshu.com/publish/publish');
        await this.wait(3);
        snap = await this.snapshot();
        parsed = this.parseSnapshot(snap);
      } else {
        console.log('请手动登录，等待 30 秒...\n');
        await this.wait(30);
        await this.navigate('https://creator.xiaohongshu.com/publish/publish');
        await this.wait(3);
        snap = await this.snapshot();
        parsed = this.parseSnapshot(snap);
      }
    }

    console.log('🔍 查找表单元素...\n');

    // 显示页面结构供调试
    console.log('当前页面结构（前 1000 字符）:');
    console.log(parsed.text.substring(0, 1000));
    console.log('\n');

    // 查找标题输入框
    let titleRef = null;
    for (const [ref, text] of Object.entries(parsed.refs)) {
      const lowerText = text.toLowerCase();
      if ((lowerText.includes('标题') || lowerText.includes('title')) &&
          (lowerText.includes('textbox') || lowerText.includes('input'))) {
        titleRef = ref;
        break;
      }
    }

    if (titleRef) {
      await this.type('标题', titleRef, title, false);
      console.log('✅ 标题已填写\n');
    } else {
      console.log('⚠️  未找到标题输入框，请手动填写\n');
    }

    // 查找内容输入框
    let contentRef = null;
    for (const [ref, text] of Object.entries(parsed.refs)) {
      const lowerText = text.toLowerCase();
      if ((lowerText.includes('内容') || lowerText.includes('正文') ||
           lowerText.includes('textarea') || lowerText.includes('描述')) &&
          !lowerText.includes('简介')) {
        contentRef = ref;
        break;
      }
    }

    if (contentRef) {
      await this.type('内容', contentRef, content, false);
      console.log('✅ 内容已填写\n');
    } else {
      console.log('⚠️  未找到内容输入框，请手动填写\n');
    }

    await this.wait(3);

    // 重新获取快照查找发布按钮
    snap = await this.snapshot();
    parsed = this.parseSnapshot(snap);

    let publishBtnRef = null;
    for (const [ref, text] of Object.entries(parsed.refs)) {
      if (text.includes('发布') && text.includes('button')) {
        publishBtnRef = ref;
        break;
      }
    }

    if (publishBtnRef) {
      const shouldPublish = await question('\n🎉 内容已填写，是否立即发布？(y/n): ');
      if (shouldPublish.toLowerCase() === 'y') {
        await this.click('发布按钮', publishBtnRef);
        console.log('\n✅ 已点击发布按钮\n');
        await this.wait(5);
      } else {
        console.log('\n⏸️  已取消发布，浏览器将保持打开 60 秒供你手动操作...\n');
        await this.wait(60);
      }
    } else {
      console.log('\n⚠️  未找到发布按钮，请手动完成发布\n');
      console.log('浏览器将保持打开 60 秒...\n');
      await this.wait(60);
    }

    return { success: true };
  }

  async close() {
    if (this.mcpProcess) {
      this.mcpProcess.kill();
    }
    rl.close();
  }
}

async function main() {
  const publisher = new XiaohongshuFullAutoPublisher();

  try {
    await publisher.start();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('   📱 小红书自动发布工具 v3.0');
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // 发布内容
    await publisher.publishContent(
      '🤖 AI 自动化发布测试',
      `大家好！👋

这是使用 Claude Code + 小红书 MCP 自动化工具发布的笔记。

🌟 功能特点：
✨ 自动打开浏览器
✨ 自动登录（输入验证码）
✨ 自动填写标题和内容
✨ 一键发布

🔧 技术栈：
- Claude Code
- 小红书 MCP 协议
- Playwright 浏览器自动化

如果你也对自动化感兴趣，欢迎交流！

#自动化 #技术分享 #ClaudeCode #小红书 #编程`
    );

    console.log('\n✅ 所有操作已完成！\n');
    console.log('浏览器将在 10 秒后关闭...\n');
    await publisher.wait(10);

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  } finally {
    await publisher.close();
    console.log('\n👋 程序结束\n');
    process.exit(0);
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('致命错误:', error);
    process.exit(1);
  });
}

module.exports = XiaohongshuFullAutoPublisher;
