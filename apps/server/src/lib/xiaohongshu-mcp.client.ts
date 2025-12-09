import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

/**
 * 小红书MCP客户端
 * 通过MCP协议与小红书浏览器自动化工具交互
 */
export class XiaohongshuMCPClient {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;

  /**
   * 初始化MCP客户端
   */
  async initialize() {
    try {
      console.log('开始初始化小红书MCP客户端...');

      // 创建stdio传输层 - StdioClientTransport会自动管理进程启动
      this.transport = new StdioClientTransport({
        command: 'npx',
        args: ['xiaohongshu-mcp@latest'],
      });

      console.log('StdioClientTransport创建成功');

      // 创建MCP客户端
      this.client = new Client(
        {
          name: 'paisen-ai-studio',
          version: '1.0.0',
        },
        {
          capabilities: {},
        },
      );

      console.log('MCP Client创建成功，准备连接...');

      // 连接到服务器
      await this.client.connect(this.transport);

      console.log('✅ 小红书MCP客户端初始化成功');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ 小红书MCP客户端初始化失败:', errorMsg);
      console.error('完整错误:', error);
      throw new Error(`MCP初始化失败: ${errorMsg}`);
    }
  }

  /**
   * 检查是否已登录小红书
   */
  async isLogin(): Promise<boolean> {
    if (!this.client) {
      throw new Error('MCP客户端未初始化');
    }

    const result = await this.client.callTool({
      name: 'browser_is_login',
      arguments: {},
    });

    return result.content[0]?.text === 'true';
  }

  /**
   * 获取小红书登录二维码
   */
  async getQRCode(): Promise<string> {
    if (!this.client) {
      throw new Error('MCP客户端未初始化');
    }

    const result = await this.client.callTool({
      name: 'browser_get_qr_code',
      arguments: {},
    });

    // 返回base64编码的二维码图片
    return result.content[0]?.text || '';
  }

  /**
   * 获取小红书Cookie
   */
  async getCookie(): Promise<any> {
    if (!this.client) {
      throw new Error('MCP客户端未初始化');
    }

    const result = await this.client.callTool({
      name: 'browser_get_xiaohongshu_cookie',
      arguments: {},
    });

    const cookieText = result.content[0]?.text || '';
    // 解析Cookie: {cookie data}格式
    const match = cookieText.match(/Cookie: (.+)/);
    if (match) {
      return JSON.parse(match[1]);
    }
    return null;
  }

  /**
   * 导航到指定URL
   */
  async navigate(url: string): Promise<void> {
    if (!this.client) {
      throw new Error('MCP客户端未初始化');
    }

    await this.client.callTool({
      name: 'xiaohongshu-mcp_navigate',
      arguments: { url },
    });
  }

  /**
   * 在页面上点击元素
   */
  async click(element: string, x: number, y: number): Promise<void> {
    if (!this.client) {
      throw new Error('MCP客户端未初始化');
    }

    await this.client.callTool({
      name: 'xiaohongshu-mcp_click',
      arguments: { element, x, y },
    });
  }

  /**
   * 输入文本
   */
  async type(text: string, submit: boolean = false): Promise<void> {
    if (!this.client) {
      throw new Error('MCP客户端未初始化');
    }

    await this.client.callTool({
      name: 'xiaohongshu-mcp_type',
      arguments: { text, submit },
    });
  }

  /**
   * 关闭MCP连接
   */
  async close() {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
    if (this.transport) {
      await this.transport.close();
      this.transport = null;
    }
  }
}

// 单例实例
let mcpClientInstance: XiaohongshuMCPClient | null = null;

/**
 * 获取小红书MCP客户端实例
 */
export async function getXiaohongshuMCPClient(): Promise<XiaohongshuMCPClient> {
  if (!mcpClientInstance) {
    mcpClientInstance = new XiaohongshuMCPClient();
    await mcpClientInstance.initialize();
  }
  return mcpClientInstance;
}
