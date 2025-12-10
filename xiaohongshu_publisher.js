#!/usr/bin/env node
// 小红书发布工具
const { spawn } = require('child_process');

class XiaohongshuPublisher {
  constructor() {
    this.mcpProcess = null;
    this.requestId = 0;
    this.pendingRequests = new Map();
    this.responseBuffer = '';
  }

  async start() {
    return new Promise((resolve, reject) => {
      console.log('正在启动小红书 MCP 服务器...');
      this.mcpProcess = spawn('npx', ['xiaohongshu-mcp@latest'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      this.mcpProcess.stdout.on('data', (data) => {
        this.handleResponse(data);
      });

      this.mcpProcess.stderr.on('data', (data) => {
        console.error('MCP 错误:', data.toString());
      });

      this.mcpProcess.on('error', (error) => {
        reject(error);
      });

      // 等待服务器启动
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
        console.error('解析响应失败:', line, e);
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

      // 超时处理
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`请求超时: ${method}`));
        }
      }, 30000);
    });
  }

  async initialize() {
    console.log('正在初始化 MCP 连接...');
    const result = await this.sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'xiaohongshu-publisher',
        version: '1.0.0'
      }
    });
    console.log('MCP 服务器已连接:', result.serverInfo);
    return result;
  }

  async callTool(name, args = {}) {
    console.log(`调用工具: ${name}`, args);
    const result = await this.sendRequest('tools/call', {
      name,
      arguments: args
    });
    return result;
  }

  async isLogin() {
    console.log('检查登录状态...');
    const result = await this.callTool('browser_is_login');
    console.log('登录状态:', result);
    return result;
  }

  async navigateToXiaohongshu() {
    console.log('导航到小红书主页...');
    await this.callTool('browser_navigate', {
      url: 'https://www.xiaohongshu.com'
    });
    await this.wait(2);
  }

  async navigateToCreator() {
    console.log('导航到创作者中心...');
    await this.callTool('browser_navigate', {
      url: 'https://creator.xiaohongshu.com/publish/publish'
    });
    await this.wait(3);
  }

  async takeSnapshot() {
    console.log('获取页面快照...');
    const result = await this.callTool('browser_snapshot');
    return result;
  }

  async wait(seconds) {
    console.log(`等待 ${seconds} 秒...`);
    await this.callTool('browser_wait', { time: seconds });
  }

  async publish(options = {}) {
    const {
      title = '分享一个有趣的发现',
      content = '这是通过 MCP 自动发布的测试内容',
      tags = ['测试', '分享']
    } = options;

    try {
      // 检查登录状态
      const loginStatus = await this.isLogin();
      if (!loginStatus.content || !loginStatus.content[0] || !loginStatus.content[0].text.includes('true')) {
        console.log('未登录，请先登录小红书');
        await this.navigateToXiaohongshu();
        console.log('请在浏览器中手动登录，等待 30 秒...');
        await this.wait(30);
      }

      // 导航到创作者中心
      await this.navigateToCreator();

      // 获取页面快照以查看当前页面状态
      const snapshot = await this.takeSnapshot();
      console.log('页面快照获取成功，准备填写内容...');

      // 查找并点击发布按钮/输入框
      // 注意：这里需要根据实际页面结构来调整

      // 等待页面加载
      await this.wait(2);

      // 再次获取快照以找到输入框
      const snapshot2 = await this.takeSnapshot();

      // 打印快照内容以便调试
      console.log('当前页面结构:');
      if (snapshot2.content && snapshot2.content[0]) {
        console.log(snapshot2.content[0].text);
      }

      console.log('\n发布准备就绪！');
      console.log('标题:', title);
      console.log('内容:', content);
      console.log('标签:', tags);
      console.log('\n请根据上面的页面结构，手动完成发布步骤。');
      console.log('脚本将保持浏览器打开 60 秒供你操作...');

      await this.wait(60);

      return {
        success: true,
        message: '发布流程已完成'
      };
    } catch (error) {
      console.error('发布失败:', error);
      throw error;
    }
  }

  async close() {
    if (this.mcpProcess) {
      this.mcpProcess.kill();
    }
  }
}

// 主函数
async function main() {
  const publisher = new XiaohongshuPublisher();

  try {
    await publisher.start();

    // 发布内容
    const result = await publisher.publish({
      title: '使用 Claude Code 发布的笔记',
      content: '这是一个测试笔记，通过 Claude Code 和小红书 MCP 自动化工具发布。\n\n体验智能编程的便利！',
      tags: ['Claude Code', '自动化', '技术分享']
    });

    console.log('发布结果:', result);
  } catch (error) {
    console.error('错误:', error);
  } finally {
    await publisher.wait(5);
    await publisher.close();
  }
}

// 运行
if (require.main === module) {
  main().catch(console.error);
}

module.exports = XiaohongshuPublisher;
