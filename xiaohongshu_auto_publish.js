#!/usr/bin/env node
// 小红书自动发布工具 - 改进版
const { spawn } = require('child_process');

class XiaohongshuAutoPublisher {
  constructor() {
    this.mcpProcess = null;
    this.requestId = 0;
    this.pendingRequests = new Map();
    this.responseBuffer = '';
  }

  async start() {
    return new Promise((resolve, reject) => {
      console.log('🚀 正在启动小红书 MCP 服务器...');
      this.mcpProcess = spawn('npx', ['xiaohongshu-mcp@latest'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      this.mcpProcess.stdout.on('data', (data) => {
        this.handleResponse(data);
      });

      this.mcpProcess.stderr.on('data', (data) => {
        const msg = data.toString();
        if (!msg.includes('ExperimentalWarning')) {
          console.error('⚠️  MCP 错误:', msg);
        }
      });

      this.mcpProcess.on('error', (error) => {
        reject(error);
      });

      setTimeout(() => {
        this.initialize().then(resolve).catch(reject);
      }, 1000);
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
        // 忽略解析错误
      }
    }
  }

  async sendRequest(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId;
      const request = {
        jsonrpc: '2.0',
        id,
        method,
        params
      };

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
      clientInfo: {
        name: 'xiaohongshu-auto-publisher',
        version: '2.0.0'
      }
    });
    console.log('✅ MCP 服务器已连接:', result.serverInfo.name);
    return result;
  }

  async callTool(name, args = {}) {
    const result = await this.sendRequest('tools/call', {
      name,
      arguments: args
    });
    return result;
  }

  async navigate(url) {
    console.log(`🔗 导航到: ${url}`);
    await this.callTool('browser_navigate', { url });
    await this.wait(2);
  }

  async snapshot() {
    const result = await this.callTool('browser_snapshot');
    return result;
  }

  async click(element, ref) {
    console.log(`🖱️  点击: ${element}`);
    await this.callTool('browser_click', { element, ref });
    await this.wait(1);
  }

  async type(element, ref, text, submit = false) {
    console.log(`⌨️  输入: ${element} = ${text}`);
    await this.callTool('browser_type', { element, ref, text, submit });
    await this.wait(0.5);
  }

  async wait(seconds) {
    await this.callTool('browser_wait', { time: seconds });
  }

  async checkLogin() {
    try {
      const result = await this.callTool('browser_is_login');
      if (result.content && result.content[0]) {
        const text = result.content[0].text;
        return text.includes('true') || text.includes('已登录');
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  parseSnapshot(snapshot) {
    if (!snapshot.content || !snapshot.content[0]) return null;
    const text = snapshot.content[0].text;

    // 提取所有 ref 引用
    const refs = {};
    const refMatches = text.matchAll(/\[ref=([\w]+)\]/g);
    for (const match of refMatches) {
      const ref = match[1];
      const line = text.substring(0, match.index).split('\n').pop();
      refs[ref] = line.trim();
    }

    return { text, refs };
  }

  async loginWithPhone(phone, code) {
    console.log('📱 开始手机号登录流程...');

    // 获取页面快照
    const snap = await this.snapshot();
    const parsed = this.parseSnapshot(snap);

    if (!parsed) {
      throw new Error('无法解析页面');
    }

    console.log('📄 当前页面:', parsed.text.split('\n')[0]);

    // 查找手机号输入框
    const phoneRef = Object.keys(parsed.refs).find(ref =>
      parsed.refs[ref].includes('手机号')
    );

    if (phoneRef) {
      await this.type('手机号输入框', phoneRef, phone, false);
      console.log('✅ 手机号已输入');
    }

    // 查找验证码输入框
    const codeRef = Object.keys(parsed.refs).find(ref =>
      parsed.refs[ref].includes('验证码')
    );

    if (codeRef) {
      console.log('⏳ 请手动获取验证码并输入...');
      console.log(`   验证码将在 30 秒后自动填入: ${code}`);
      await this.wait(30);

      await this.type('验证码输入框', codeRef, code, false);
      console.log('✅ 验证码已输入');
    }

    // 查找登录按钮
    const loginBtnRef = Object.keys(parsed.refs).find(ref =>
      parsed.refs[ref].includes('登') && parsed.refs[ref].includes('录')
    );

    if (loginBtnRef) {
      await this.click('登录按钮', loginBtnRef);
      console.log('✅ 已点击登录按钮');
      await this.wait(3);
    }
  }

  async publishNote(options = {}) {
    const {
      title = '使用 Claude Code 发布的笔记',
      content = '这是通过 Claude Code 和小红书 MCP 自动发布的内容',
      images = []
    } = options;

    console.log('\n📝 开始发布笔记...');
    console.log(`   标题: ${title}`);
    console.log(`   内容: ${content}`);

    // 导航到发布页面
    await this.navigate('https://creator.xiaohongshu.com/publish/publish');

    // 等待页面加载
    await this.wait(3);

    // 获取页面快照
    let snap = await this.snapshot();
    let parsed = this.parseSnapshot(snap);

    console.log('\n📄 页面信息:');
    console.log(parsed.text.substring(0, 500));

    // 检查是否在登录页面
    if (parsed.text.includes('登录') && parsed.text.includes('手机号')) {
      console.log('\n⚠️  检测到需要登录，当前在登录页面');
      console.log('请在打开的浏览器中完成登录，脚本将等待 60 秒...');
      await this.wait(60);

      // 重新导航到发布页面
      await this.navigate('https://creator.xiaohongshu.com/publish/publish');
      await this.wait(3);

      snap = await this.snapshot();
      parsed = this.parseSnapshot(snap);
    }

    // 查找标题输入框
    console.log('\n🔍 正在查找表单元素...');
    const titleRef = Object.keys(parsed.refs).find(ref => {
      const text = parsed.refs[ref].toLowerCase();
      return text.includes('标题') || text.includes('title');
    });

    if (titleRef) {
      await this.type('标题输入框', titleRef, title, false);
      console.log('✅ 标题已填写');
    } else {
      console.log('⚠️  未找到标题输入框');
    }

    // 查找内容输入框
    const contentRef = Object.keys(parsed.refs).find(ref => {
      const text = parsed.refs[ref].toLowerCase();
      return text.includes('内容') || text.includes('正文') || text.includes('textarea');
    });

    if (contentRef) {
      await this.type('内容输入框', contentRef, content, false);
      console.log('✅ 内容已填写');
    } else {
      console.log('⚠️  未找到内容输入框');
    }

    await this.wait(2);

    // 再次获取快照查找发布按钮
    snap = await this.snapshot();
    parsed = this.parseSnapshot(snap);

    const publishBtnRef = Object.keys(parsed.refs).find(ref => {
      const text = parsed.refs[ref];
      return text.includes('发布') && text.includes('button');
    });

    if (publishBtnRef) {
      console.log('\n🎉 准备发布...');
      await this.click('发布按钮', publishBtnRef);
      console.log('✅ 已点击发布按钮');
      await this.wait(3);
    } else {
      console.log('\n⚠️  未找到发布按钮，请手动点击发布');
      console.log('浏览器将保持打开 30 秒供你操作...');
      await this.wait(30);
    }

    return {
      success: true,
      message: '发布流程已完成'
    };
  }

  async close() {
    if (this.mcpProcess) {
      this.mcpProcess.kill();
    }
  }
}

async function main() {
  const publisher = new XiaohongshuAutoPublisher();

  try {
    await publisher.start();

    // 发布笔记
    const result = await publisher.publishNote({
      title: '🤖 使用 AI 自动化发布笔记',
      content: `大家好！这是我使用 Claude Code 自动化工具发布的第一条笔记。

通过小红书 MCP 协议，我可以：
✨ 自动导航到发布页面
✨ 自动填写标题和内容
✨ 自动点击发布按钮

这真是太酷了！未来可以实现更多自动化功能，比如：
- 定时发布内容
- 批量管理笔记
- 数据分析和优化

如果你也对自动化感兴趣，欢迎交流！

#自动化 #技术分享 #ClaudeCode #小红书`
    });

    console.log('\n✅ 发布完成:', result);

    console.log('\n浏览器将在 10 秒后关闭...');
    await publisher.wait(10);

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  } finally {
    await publisher.close();
    console.log('\n👋 程序结束');
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = XiaohongshuAutoPublisher;
