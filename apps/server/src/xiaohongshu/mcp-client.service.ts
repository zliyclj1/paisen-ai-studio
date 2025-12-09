import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';

export interface XhsPublishParams {
  title: string;
  content: string;
  images: string[]; // 支持 base64、HTTP URL 或本地文件路径
  tags?: string[];
}

export interface XhsPublishResult {
  success: boolean;
  data?: any;
  error?: string;
}

export interface XhsLoginStatus {
  isLoggedIn: boolean;
  message?: string;
}

@Injectable()
export class McpClientService implements OnModuleDestroy {
  private readonly logger = new Logger(McpClientService.name);
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;
  private isConnected = false;

  /**
   * 连接到小红书 MCP server
   */
  async connect(): Promise<void> {
    if (this.isConnected && this.client) {
      this.logger.log('MCP client 已连接');
      return;
    }

    try {
      this.logger.log('🚀 启动小红书 MCP server...');

      // 创建 stdio transport（会自动管理进程）
      this.transport = new StdioClientTransport({
        command: 'npx',
        args: ['xiaohongshu-mcp@latest'],
      });

      // 创建 MCP 客户端
      this.client = new Client(
        {
          name: 'paisen-ai-studio',
          version: '1.0.0',
        },
        {
          capabilities: {},
        },
      );

      // 连接到 server
      await this.client.connect(this.transport);

      this.isConnected = true;
      this.logger.log('✅ 成功连接到小红书 MCP server');

      // 列出可用的工具
      const tools = await this.client.listTools();
      this.logger.log(`📋 可用工具: ${JSON.stringify(tools.tools.map(t => t.name))}`);
    } catch (error) {
      this.logger.error('❌ 连接 MCP server 失败:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`连接 MCP server 失败: ${errorMessage}`);
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.close();
        this.logger.log('✅ MCP client 已断开连接');
      } catch (error) {
        this.logger.error('断开连接失败:', error);
      }
    }

    this.client = null;
    this.transport = null;
    this.isConnected = false;
  }

  /**
   * 发布内容到小红书(使用浏览器自动化)
   */
  async publishContent(params: XhsPublishParams): Promise<XhsPublishResult> {
    let downloadedFilePath: string | null = null; // 跟踪下载的文件以便清理

    try {
      // 确保已连接
      await this.connect();

      // 等待连接完全建立（增加等待时间）
      this.logger.log('⏰ 等待 MCP 连接完全建立...');
      await this.wait(5);

      this.logger.log('📤 准备发布到小红书...');
      this.logger.log(`  标题: ${params.title}`);
      this.logger.log(`  内容: ${params.content.substring(0, 50)}...`);
      this.logger.log(`  图片数量: ${params.images.length}`);
      params.images.forEach((img, i) => {
        this.logger.log(`  图片${i + 1}: ${img.substring(0, 80)}...`);
      });
      this.logger.log(`  标签: ${params.tags?.join(', ') || '无'}`);

      // 步骤 1: 打开浏览器并导航到登录页获取二维码
      this.logger.log('🌐 步骤 1: 打开浏览器并获取登录二维码...');

      // 使用重试机制处理连接问题
      let browserOpenSuccess = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          this.logger.log(`  尝试第 ${attempt} 次打开浏览器...`);

          // 先导航到小红书首页
          await this.client.callTool({
            name: 'browser_navigate',
            arguments: { url: 'https://www.xiaohongshu.com/' },
          });

          // 获取二维码（这会触发登录页面）
          await this.client.callTool({
            name: 'browser_get_qr_code',
            arguments: {},
          });

          this.logger.log('✅ 浏览器已打开，请扫描二维码登录');
          browserOpenSuccess = true;
          break;
        } catch (e) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          this.logger.warn(`  ⚠️  第 ${attempt} 次尝试失败: ${errorMsg}`);

          if (errorMsg.includes('Not connected') && attempt < 3) {
            this.logger.log(`  等待 3 秒后重试...`);
            await this.wait(3);
          } else if (attempt === 3) {
            throw new Error(`打开浏览器失败（尝试 ${attempt} 次）: ${errorMsg}`);
          }
        }
      }

      if (!browserOpenSuccess) {
        throw new Error('无法打开浏览器，请检查MCP服务状态');
      }

      // 等待用户扫码登录
      await this.wait(5);

      // 步骤 2: 导航到发布页面
      this.logger.log('🌐 步骤 2: 导航到发布页面...');
      try {
        await this.client.callTool({
          name: 'browser_navigate',
          arguments: { url: 'https://creator.xiaohongshu.com/publish/publish' },
        });
        this.logger.log('✅ 已导航');
      } catch (e) {
        this.logger.warn('⚠️  导航时出现警告，继续...');
      }

      // 等待页面加载
      await this.wait(10);

      // 步骤 3: 处理图片上传
      this.logger.log('🖼️  步骤 3: 准备图片...');
      let localImagePath: string | null = null;

      if (params.images && params.images.length > 0) {
        const imageUrl = params.images[0];
        this.logger.log(`  图片URL: ${imageUrl}`);

        // 如果是HTTP URL,下载到本地
        if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
          this.logger.log('  下载远程图片到本地...');
          try {
            localImagePath = await this.downloadImage(imageUrl);
            downloadedFilePath = localImagePath; // 记录以便清理
            this.logger.log(`  ✅ 图片已下载: ${localImagePath}`);
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.logger.error(`  ❌ 下载图片失败: ${errMsg}`);
            throw new Error(`下载图片失败: ${errMsg}`);
          }
        } else {
          // 本地文件路径
          localImagePath = imageUrl;
          this.logger.log(`  使用本地图片: ${localImagePath}`);
        }
      } else {
        throw new Error('必须提供至少一张图片');
      }

      // 等待页面完全加载
      this.logger.log('⏳ 等待发布页面加载...');
      await this.wait(8);

      // 步骤 4: 自动上传图片
      this.logger.log('📤 步骤 4: 自动上传图片到小红书...');
      this.logger.log(`  图片路径: ${localImagePath}`);

      let uploadSuccess = false;

      // 尝试方案1: 查找并点击上传按钮，然后尝试自动选择文件
      try {
        const uploadSnapshot = await this.client.callTool({
          name: 'browser_snapshot',
          arguments: {},
        });
        const uploadPageText = uploadSnapshot.content?.[0]?.text || '';
        const uploadRefs = this.parsePageRefs(uploadPageText);

        this.logger.log('  🔍 搜索上传按钮...');

        // 查找上传相关的按钮或输入框
        for (const [ref, line] of uploadRefs.entries()) {
          const lower = line.toLowerCase();

          // 尝试点击上传按钮
          if ((lower.includes('上传') || lower.includes('选择') || lower.includes('添加图片') || lower.includes('upload')) &&
              (line.includes('button') || line.includes('input'))) {
            this.logger.log(`  尝试点击上传元素 [${ref}]: ${line.substring(0, 80)}`);
            try {
              await this.client.callTool({
                name: 'browser_click',
                arguments: { element: '上传按钮', ref },
              });
              this.logger.log('  ✅ 已点击上传按钮');

              // 等待文件选择器打开
              await this.wait(2);

              // 注意：由于MCP工具限制，无法直接自动选择文件
              // 这里需要等待用户手动选择，或者使用其他方法
              this.logger.log('  ⚠️  文件选择器已打开');
              this.logger.log('  📁 请在文件选择器中选择图片：');
              this.logger.log(`     ${localImagePath}`);
              this.logger.log('  ⏰ 等待 45 秒供您选择文件...');

              await this.wait(45);
              uploadSuccess = true;
              break;
            } catch (e) {
              const errorMsg = e instanceof Error ? e.message : String(e);
              this.logger.warn(`  点击失败: ${errorMsg}`);
            }
          }
        }

        if (!uploadSuccess) {
          this.logger.warn('  ⚠️  未找到上传按钮，尝试其他方法...');

          // 尝试方案2: 直接查找文件输入框
          for (const [ref, line] of uploadRefs.entries()) {
            if (line.includes('type=file') || (line.includes('input') && line.toLowerCase().includes('file'))) {
              this.logger.log(`  找到文件输入框 [${ref}]: ${line.substring(0, 80)}`);
              this.logger.log('  ⚠️  MCP工具限制：无法自动设置文件路径');
              this.logger.log('  📁 请手动上传图片：');
              this.logger.log(`     ${localImagePath}`);
              this.logger.log('  ⏰ 等待 45 秒...');

              await this.wait(45);
              uploadSuccess = true;
              break;
            }
          }
        }

      } catch (e) {
        this.logger.warn('  查找上传元素时出错，请手动上传');
      }

      if (!uploadSuccess) {
        this.logger.warn('  ⚠️  自动上传失败，请手动完成');
        this.logger.log('  📁 图片路径：');
        this.logger.log(`     ${localImagePath}`);
        this.logger.log('  ⏰ 等待 60 秒供您手动上传图片...');
        await this.wait(60);
      }

      this.logger.log('  ✅ 图片上传步骤完成，继续下一步...');

      // 步骤 5: 获取页面内容
      this.logger.log('📋 步骤 5: 分析页面...');
      const snapshot = await this.client.callTool({
        name: 'browser_snapshot',
        arguments: {},
      });

      const pageText = snapshot.content?.[0]?.text || '';
      this.logger.log(`📊 页面内容长度: ${pageText.length}`);

      // 解析页面元素
      const refs = this.parsePageRefs(pageText);
      this.logger.log(`🔍 找到 ${refs.size} 个元素`);

      // 检查是否在登录页
      if (pageText.includes('登录') && pageText.includes('手机号')) {
        this.logger.log('⚠️  检测到登录页面，等待用户登录...');
        await this.wait(45);

        // 重新导航
        await this.client.callTool({
          name: 'browser_navigate',
          arguments: { url: 'https://creator.xiaohongshu.com/publish/publish' },
        });
        await this.wait(10);

        // 重新获取页面
        const newSnapshot = await this.client.callTool({
          name: 'browser_snapshot',
          arguments: {},
        });
        const newPageText = newSnapshot.content?.[0]?.text || '';
        refs.clear();
        this.parsePageRefs(newPageText).forEach((value, key) => refs.set(key, value));
      }

      // 步骤 6: 填写内容
      this.logger.log('✍️  步骤 6: 填写内容...');

      // 显示所有输入元素以便调试
      this.logger.log('📝 可用的输入元素:');
      for (const [ref, line] of refs.entries()) {
        if (line.includes('textbox') || line.includes('input') || line.includes('textarea')) {
          this.logger.log(`  [${ref}] ${line.substring(0, 100)}`);
        }
      }

      const fullContent = `${params.content}\n\n${params.tags?.join(' ') || ''}`;

      // 查找并填写标题
      let titleFilled = false;
      for (const [ref, line] of refs.entries()) {
        const lower = line.toLowerCase();
        if ((lower.includes('标题') || lower.includes('title')) &&
            (lower.includes('textbox') || lower.includes('input'))) {
          this.logger.log(`  填写标题 [${ref}]`);
          try {
            await this.client.callTool({
              name: 'browser_type',
              arguments: { element: '标题输入框', ref, text: params.title, submit: false },
            });
            await this.wait(1);
            this.logger.log('  ✅ 标题已填写');
            titleFilled = true;
            break;
          } catch (e) {
            const errorMsg = e instanceof Error ? e.message : String(e);
            this.logger.warn(`  填写标题失败: ${errorMsg}`);
          }
        }
      }

      // 查找并填写内容
      let contentFilled = false;

      // 先尝试查找明确标识为内容的输入框
      for (const [ref, line] of refs.entries()) {
        const lower = line.toLowerCase();
        if ((lower.includes('内容') || lower.includes('正文') || lower.includes('textarea') || lower.includes('描述')) &&
            lower.includes('textbox') && !lower.includes('简介') && !lower.includes('标题')) {
          this.logger.log(`  填写内容 [${ref}]`);
          try {
            await this.client.callTool({
              name: 'browser_type',
              arguments: { element: '内容输入框', ref, text: fullContent, submit: false },
            });
            await this.wait(2);
            this.logger.log('  ✅ 内容已填写');
            contentFilled = true;
            break;
          } catch (e) {
            const errorMsg = e instanceof Error ? e.message : String(e);
            this.logger.warn(`  填写内容失败: ${errorMsg}`);
          }
        }
      }

      // 如果没找到，尝试填写第二个 textbox（通常第一个是标题，第二个是内容）
      if (!contentFilled) {
        this.logger.log('  尝试填写第二个textbox作为内容框...');
        let textboxIndex = 0;
        for (const [ref, line] of refs.entries()) {
          if (line.includes('textbox')) {
            textboxIndex++;
            if (textboxIndex === 2) {  // 第二个textbox
              this.logger.log(`  填写内容 [${ref}]`);
              try {
                await this.client.callTool({
                  name: 'browser_type',
                  arguments: { element: '内容输入框', ref, text: fullContent, submit: false },
                });
                await this.wait(2);
                this.logger.log('  ✅ 内容已填写');
                contentFilled = true;
                break;
              } catch (e) {
                const errorMsg = e instanceof Error ? e.message : String(e);
                this.logger.warn(`  填写内容失败: ${errorMsg}`);
              }
            }
          }
        }
      }

      if (!titleFilled || !contentFilled) {
        this.logger.warn('⚠️  部分内容未能自动填写');
        this.logger.log('  可用的 textbox 元素:');
        let count = 0;
        for (const [ref, line] of refs.entries()) {
          if (line.includes('textbox')) {
            this.logger.log(`    [${ref}] ${line.substring(0, 80)}`);
            count++;
            if (count >= 10) break;
          }
        }
        this.logger.log('  请在浏览器中手动完成填写');
        this.logger.log('  等待 90 秒...');
        await this.wait(90);
      }

      this.logger.log('  等待 5 秒...');
      await this.wait(5);

      // 步骤 7: 发布
      this.logger.log('🚀 步骤 7: 发布...');

      // 重新获取页面
      const finalSnapshot = await this.client.callTool({
        name: 'browser_snapshot',
        arguments: {},
      });
      const finalPageText = finalSnapshot.content?.[0]?.text || '';
      const finalRefs = this.parsePageRefs(finalPageText);

      // 显示所有按钮元素以便调试
      this.logger.log('🔘 可用的按钮元素:');
      for (const [ref, line] of finalRefs.entries()) {
        if (line.includes('button')) {
          this.logger.log(`  [${ref}] ${line.substring(0, 100)}`);
        }
      }

      let published = false;
      for (const [ref, line] of finalRefs.entries()) {
        if (line.includes('发布') && line.includes('button')) {
          this.logger.log(`  点击发布按钮 [${ref}]`);
          try {
            await this.client.callTool({
              name: 'browser_click',
              arguments: { element: '发布按钮', ref },
            });
            await this.wait(5);
            this.logger.log('✅ 已点击发布！');
            published = true;
            break;
          } catch (e) {
            const errorMsg = e instanceof Error ? e.message : String(e);
            this.logger.warn(`  点击发布按钮失败: ${errorMsg}`);
          }
        }
      }

      if (!published) {
        this.logger.warn('⚠️  未能自动点击发布，请手动点击');

        // 清理下载的临时文件
        if (downloadedFilePath) {
          try {
            fs.unlinkSync(downloadedFilePath);
            this.logger.log('🗑️  已清理临时文件');
          } catch (cleanupError) {
            this.logger.warn(`清理临时文件失败: ${cleanupError}`);
          }
        }

        return {
          success: false,
          error: '未能自动点击发布按钮，请在浏览器中手动完成发布',
        };
      }

      this.logger.log('✅ 发布流程完成！');

      // 清理下载的临时文件
      if (downloadedFilePath) {
        try {
          fs.unlinkSync(downloadedFilePath);
          this.logger.log('🗑️  已清理临时文件');
        } catch (cleanupError) {
          this.logger.warn(`清理临时文件失败: ${cleanupError}`);
        }
      }

      return {
        success: true,
        data: { message: '发布成功' },
      };
    } catch (error) {
      this.logger.error('❌ 发布失败:', error);

      // 清理下载的临时文件
      if (downloadedFilePath) {
        try {
          fs.unlinkSync(downloadedFilePath);
          this.logger.log('🗑️  已清理临时文件');
        } catch (cleanupError) {
          this.logger.warn(`清理临时文件失败: ${cleanupError}`);
        }
      }

      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        error: errorMessage || '发布失败',
      };
    }
  }

  /**
   * 解析页面元素引用
   */
  private parsePageRefs(pageText: string): Map<string, string> {
    const refs = new Map<string, string>();
    const lines = pageText.split('\n');

    for (const line of lines) {
      const match = line.match(/\[ref=([\w]+)\]/);
      if (match) {
        refs.set(match[1], line.trim());
      }
    }

    return refs;
  }

  /**
   * 等待指定秒数
   */
  private async wait(seconds: number): Promise<void> {
    this.logger.log(`⏰ 等待 ${seconds} 秒...`);
    return new Promise(resolve => setTimeout(resolve, seconds * 1000));
  }

  /**
   * 下载远程图片到本地临时文件
   */
  private async downloadImage(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const tempDir = '/tmp/xiaohongshu_images';
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const fileName = `image_${Date.now()}${path.extname(url) || '.jpg'}`;
      const filePath = path.join(tempDir, fileName);
      const file = fs.createWriteStream(filePath);

      const protocol = url.startsWith('https') ? https : http;

      protocol.get(url, (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`下载失败，状态码: ${response.statusCode}`));
          return;
        }

        response.pipe(file);

        file.on('finish', () => {
          file.close();
          resolve(filePath);
        });

        file.on('error', (err) => {
          fs.unlink(filePath, () => {});
          reject(err);
        });
      }).on('error', (err) => {
        fs.unlink(filePath, () => {});
        reject(err);
      });
    });
  }

  /**
   * 检查登录状态
   */
  async checkLoginStatus(): Promise<XhsLoginStatus> {
    try {
      // 确保已连接
      await this.connect();

      this.logger.log('🔍 检查小红书登录状态...');

      // 使用官方的 browser_is_login 工具
      const result = await this.client.callTool({
        name: 'browser_is_login',
        arguments: {},
      });

      this.logger.log(`📊 登录状态结果: ${JSON.stringify(result)}`);

      // 解析结果 - browser_is_login返回布尔值
      const resultText = result.content?.[0]?.text || '';
      const isLoggedIn = resultText === 'true' || resultText.includes('true');

      return {
        isLoggedIn,
        message: isLoggedIn ? '已登录小红书' : '未登录，请先扫码登录',
      };
    } catch (error) {
      this.logger.error('❌ 检查登录状态失败:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        isLoggedIn: false,
        message: errorMessage || '检查登录状态失败',
      };
    }
  }

  /**
   * 生成小红书封面图
   */
  async generateCover(params: {
    title: string;
    subtitle: string;
    template?: 'modern' | 'minimal' | 'pixel';
    emoji?: string;
    description?: string;
  }): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      // 确保已连接
      await this.connect();

      this.logger.log('🎨 生成小红书封面图...');

      // 调用 MCP 工具
      const result = await this.client.callTool({
        name: 'xhs_generate_cover',
        arguments: {
          title: params.title,
          subtitle: params.subtitle,
          template: params.template || 'modern',
          emoji: params.emoji,
          description: params.description,
        },
      });

      this.logger.log('✅ 封面图生成成功!');

      // 提取 URL
      const url = result.content?.[0]?.text || '';

      return {
        success: true,
        url,
      };
    } catch (error) {
      this.logger.error('❌ 生成封面图失败:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        error: errorMessage || '生成封面图失败',
      };
    }
  }

  /**
   * 模块销毁时断开连接
   */
  async onModuleDestroy() {
    await this.disconnect();
  }
}
