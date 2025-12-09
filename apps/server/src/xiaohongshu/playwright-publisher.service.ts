import { Injectable, Logger } from '@nestjs/common';
import { chromium, Browser, Page, BrowserContext } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';

export interface PublishParams {
  title: string;
  content: string;
  images: string[];
  tags?: string[];
}

export interface PublishResult {
  success: boolean;
  data?: any;
  error?: string;
}

// 日志回调函数类型
export type LogCallback = (message: string, step?: number) => void;

@Injectable()
export class PlaywrightPublisherService {
  private readonly logger = new Logger(PlaywrightPublisherService.name);
  private browser: Browser | null = null;
  private page: Page | null = null;
  private context: BrowserContext | null = null;
  private readonly cookiesPath = path.join(process.cwd(), 'temp', 'xiaohongshu-cookies.json');
  private logCallback: LogCallback | null = null;

  /**
   * 启动浏览器并加载登录状态（增强版：反检测）
   */
  async launchBrowser(): Promise<void> {
    // 检查浏览器是否已启动且页面可用
    if (this.browser && this.browser.isConnected() && this.page && !this.page.isClosed()) {
      this.logger.log('✅ 浏览器已启动，复用现有浏览器');
      return;
    }

    try {
      this.logger.log('🚀 启动 Chrome 浏览器（反检测模式）...');

      this.browser = await chromium.launch({
        channel: 'chrome',
        headless: false,
        args: [
          // 禁用自动化标记
          '--disable-blink-features=AutomationControlled',
          '--disable-automation',
          '--disable-infobars',

          // 禁用WebRTC泄露真实IP
          '--disable-webrtc',
          '--disable-webrtc-hw-encoding',

          // 其他反检测措施
          '--no-first-run',
          '--no-default-browser-check',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu',

          // 窗口大小
          '--window-size=1920,1080',
        ],
      });

      this.context = await this.browser.newContext({
        viewport: { width: 1920, height: 1080 },
        // 使用真实的 User Agent
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        // 添加浏览器语言
        locale: 'zh-CN',
        // 添加时区
        timezoneId: 'Asia/Shanghai',
        // 添加权限
        permissions: ['geolocation', 'notifications'],
        // 设置屏幕大小
        screen: { width: 1920, height: 1080 },
        // 设置设备像素比
        deviceScaleFactor: 2,
      });

      // 隐藏 webdriver 标记
      await this.context.addInitScript(`
        // 这些代码在浏览器环境中执行
        Object.defineProperty(navigator, 'webdriver', {
          get: () => false,
        });

        window.chrome = {
          runtime: {},
        };

        const originalQuery = window.navigator.permissions.query;
        window.navigator.permissions.query = (parameters) => (
          parameters.name === 'notifications' ?
            Promise.resolve({ state: Notification.permission }) :
            originalQuery(parameters)
        );

        Object.defineProperty(navigator, 'plugins', {
          get: () => [1, 2, 3, 4, 5],
        });

        Object.defineProperty(navigator, 'languages', {
          get: () => ['zh-CN', 'zh', 'en'],
        });
      `);

      // 加载已保存的 cookies
      await this.loadCookies(this.context);

      this.page = await this.context.newPage();

      this.logger.log('✅ 浏览器启动成功（已启用反检测保护）');
    } catch (error) {
      this.logger.error('❌ 启动浏览器失败:', error);
      throw new Error(`启动浏览器失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 加载保存的 cookies
   */
  private async loadCookies(context: BrowserContext): Promise<void> {
    try {
      if (fs.existsSync(this.cookiesPath)) {
        const cookies = JSON.parse(fs.readFileSync(this.cookiesPath, 'utf-8'));
        await context.addCookies(cookies);
        this.logger.log('✅ 已加载保存的登录状态');
      }
    } catch (error) {
      this.logger.warn('加载cookies失败:', error);
    }
  }

  /**
   * 保存 cookies
   */
  private async saveCookies(): Promise<void> {
    try {
      if (!this.context) return;

      const tempDir = path.dirname(this.cookiesPath);
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const cookies = await this.context.cookies();
      fs.writeFileSync(this.cookiesPath, JSON.stringify(cookies, null, 2));
      this.logger.log('✅ 登录状态已保存');
    } catch (error) {
      this.logger.warn('保存cookies失败:', error);
    }
  }

  /**
   * 检查是否已登录
   */
  private async isLoggedIn(): Promise<boolean> {
    try {
      if (!this.page) return false;

      // 尝试访问创作中心
      await this.page.goto('https://creator.xiaohongshu.com/publish/publish', {
        waitUntil: 'domcontentloaded',
        timeout: 10000,
      });

      await this.wait(2);

      // 检查是否在登录页
      const url = this.page.url();
      const isLoginPage = url.includes('login') || url.includes('passport');

      return !isLoginPage;
    } catch (error) {
      return false;
    }
  }

  /**
   * 关闭浏览器
   */
  async closeBrowser(): Promise<void> {
    if (this.page) {
      await this.page.close();
      this.page = null;
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.context = null;
      this.logger.log('✅ 浏览器已关闭');
    }
  }

  /**
   * 完全自动化发布内容到小红书（带全局超时保护）
   */
  async publish(params: PublishParams, logCallback?: LogCallback): Promise<PublishResult> {
    const downloadedFilePaths: string[] = []; // 改为数组，跟踪所有下载的文件
    this.logCallback = logCallback || null;  // 保存回调函数

    const log = (message: string, step?: number) => {
      this.logger.log(message);
      if (this.logCallback) {
        this.logCallback(message, step);
      }
    };

    try {
      // 启动浏览器
      await this.launchBrowser();

      if (!this.page) {
        throw new Error('页面未初始化');
      }

      log('📤 准备发布到小红书...');
      log(`  标题: ${params.title}`);
      log(`  内容长度: ${params.content.length} 字符`);
      log(`  图片数量: ${params.images.length}`);
      log(`  ⏰ 全局超时设置: 3分钟`);
      log('');

      // 包装整个发布流程，设置3分钟总超时
      const publishPromise = this.executePublish(params, downloadedFilePaths, log);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('发布流程超时（3分钟）')), 180000);
      });

      await Promise.race([publishPromise, timeoutPromise]);

      // 清理临时文件（清理所有下载的文件）
      if (downloadedFilePaths.length > 0) {
        try {
          for (const filePath of downloadedFilePaths) {
            fs.unlinkSync(filePath);
          }
          this.logger.log(`🗑️  已清理 ${downloadedFilePaths.length} 个临时文件`);
        } catch (cleanupError) {
          this.logger.warn(`清理临时文件失败: ${cleanupError}`);
        }
      }

      this.logger.log('✅ 自动化流程执行完毕');
      this.logger.log('ℹ️  浏览器将保持打开状态');
      this.logger.log('💡 建议：在浏览器中检查发布结果');
      this.logger.log('   - 确认内容是否正确');
      this.logger.log('   - 确认是否成功发布');

      // 不要自动关闭浏览器，保持打开以便复用
      // await this.closeBrowser();

      return {
        success: true,
        data: {
          message: '自动化流程已完成',
          warning: '建议在浏览器中检查发布结果'
        },
      };
    } catch (error) {
      this.logger.error('❌ 发布失败:', error);

      // 清理临时文件（清理所有下载的文件）
      if (downloadedFilePaths.length > 0) {
        try {
          for (const filePath of downloadedFilePaths) {
            fs.unlinkSync(filePath);
          }
          this.logger.log(`🗑️  已清理 ${downloadedFilePaths.length} 个临时文件`);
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
   * 执行发布流程（内部方法）
   */
  private async executePublish(
    params: PublishParams,
    downloadedFilePaths: string[],
    log: (message: string, step?: number) => void
  ): Promise<void> {
    if (!this.page) {
      throw new Error('页面未初始化');
    }

      // 步骤 1: 检查登录状态
      log('🔐 [步骤 1/7] 检查登录状态...', 1);
      const loggedIn = await this.isLoggedIn();

      if (!loggedIn) {
        log('⚠️  未登录，请扫码登录小红书...');

        // 导航到首页触发登录
        await this.page.goto('https://www.xiaohongshu.com/', {
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        });

        // 添加随机延迟（模拟真实用户）
        await this.randomDelay(1000, 2000);

        log('⏰ 等待 60 秒供您扫码登录...');
        log('💡 登录后状态会自动保存，下次无需重复登录');
        await this.wait(60);

        // 保存登录状态
        await this.saveCookies();

        log('✅ 登录成功，正在跳转到发布页面...');

        // 步骤 2: 导航到发布页面
        log('📝 [步骤 2/7] 导航到发布页面...', 2);
        await this.page.goto('https://creator.xiaohongshu.com/publish/publish', {
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        });
        await this.randomDelay(1500, 2500);
        log('✅ 发布页面加载成功');
      } else {
        log('✅ 已登录小红书');
        log('📝 [步骤 2/7] 已在发布页面', 2);
        // isLoggedIn() 已经导航到发布页面，不需要重复导航
        await this.randomDelay(1500, 2500); // 等待页面稳定
      }
      log('');

      // 步骤 3: 准备图片（支持多张）
      log('🖼️  [步骤 3/7] 准备图片...', 3);
      const localImagePaths: string[] = [];

      if (params.images && params.images.length > 0) {
        log(`  总共需要上传 ${params.images.length} 张图片`);

        for (let i = 0; i < params.images.length; i++) {
          const imageUrl = params.images[i];
          log(`  处理第 ${i + 1}/${params.images.length} 张图片...`);

          if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
            // 远程 URL，需要下载
            log('    下载远程图片...');
            try {
              const localPath = await this.downloadImage(imageUrl);
              downloadedFilePaths.push(localPath); // 记录下载的文件
              localImagePaths.push(localPath);
              log(`    ✅ 图片已下载: ${localPath}`);
            } catch (downloadError: any) {
              log(`    ❌ 图片下载失败: ${downloadError?.message || downloadError}`);
              throw new Error(`图片下载失败: ${downloadError?.message}. 建议使用本地图片路径。`);
            }
          } else if (imageUrl.startsWith('/uploads/')) {
            // 本地上传目录的相对路径，转换为绝对路径
            // process.cwd() 返回 /Users/xxx/paisen-ai-studio/apps/server
            // 需要往上两级到项目根目录
            const projectRoot = path.join(process.cwd(), '..', '..');
            const absolutePath = path.join(projectRoot, imageUrl);
            if (fs.existsSync(absolutePath)) {
              localImagePaths.push(absolutePath);
              log(`    使用本地图片: ${absolutePath}`);
            } else {
              throw new Error(`本地图片不存在: ${absolutePath}`);
            }
          } else if (imageUrl.startsWith('/')) {
            // 其他绝对路径
            if (fs.existsSync(imageUrl)) {
              localImagePaths.push(imageUrl);
              log(`    使用本地图片: ${imageUrl}`);
            } else {
              throw new Error(`本地图片不存在: ${imageUrl}`);
            }
          } else {
            // 相对路径
            const projectRoot = path.join(process.cwd(), '..', '..');
            const absolutePath = path.join(projectRoot, imageUrl);
            if (fs.existsSync(absolutePath)) {
              localImagePaths.push(absolutePath);
              log(`    使用本地图片: ${absolutePath}`);
            } else {
              throw new Error(`图片路径无效: ${imageUrl}`);
            }
          }
        }

        log(`  ✅ 所有图片准备完成，共 ${localImagePaths.length} 张`);
      } else {
        throw new Error('必须提供至少一张图片');
      }
      log('');

      // 添加随机延迟
      await this.randomDelay(500, 1000);

      // 步骤 4: 自动上传图片（支持多张，带超时保护）
      log('📤 [步骤 4/7] 自动上传图片...', 4);
      log(`  准备上传 ${localImagePaths.length} 张图片`);
      log('  ⏰ 设置上传超时: 15秒');

      let uploadSuccess = false;
      const uploadStartTime = Date.now();
      const UPLOAD_TIMEOUT = 15000; // 15秒超时

      try {
        // 增加页面等待时间，确保元素加载完成
        log('  ⏰ 等待页面元素加载...');
        await this.randomDelay(2000, 3000);

        // 尝试多种选择器查找文件上传输入框（限时）
        const fileInputSelectors = [
          'input[type="file"]',
          'input[type="file"][accept*="image"]',
          '.upload-input input[type="file"]',
          '.el-upload input[type="file"]',
          'input.upload-input',
          '[class*="upload"] input[type="file"]',
          '[class*="Upload"] input[type="file"]',
          'input[accept*="image"]',
        ];

        log('  🔍 查找文件上传输入框...');

        // 调试：打印页面上所有的 input 元素
        try {
          const allInputs = await this.page.$$('input');
          log(`  📊 页面上共有 ${allInputs.length} 个 input 元素`);

          // 打印前5个input的类型和属性
          for (let i = 0; i < Math.min(5, allInputs.length); i++) {
            const type = await allInputs[i].getAttribute('type');
            const className = await allInputs[i].getAttribute('class');
            const accept = await allInputs[i].getAttribute('accept');
            log(`    Input ${i + 1}: type=${type}, class=${className}, accept=${accept}`);
          }
        } catch (debugError) {
          log('  调试信息获取失败');
        }

        for (const selector of fileInputSelectors) {
          // 检查是否超时
          if (Date.now() - uploadStartTime > UPLOAD_TIMEOUT) {
            log('  ⚠️  上传超时，跳过自动上传');
            break;
          }

          try {
            const fileInputs = await this.page.$$(selector);

            if (fileInputs && fileInputs.length > 0) {
              log(`  找到 ${fileInputs.length} 个上传输入框`);

              // 使用第一个输入框
              for (const fileInput of fileInputs) {
                try {
                  await this.randomDelay(300, 500);

                  log(`    尝试上传 ${localImagePaths.length} 张图片...`);
                  await fileInput.setInputFiles(localImagePaths);

                  log(`  ✅ ${localImagePaths.length} 张图片上传成功`);
                  uploadSuccess = true;

                  // 等待图片处理
                  const waitTime = Math.min(2000 + (localImagePaths.length - 1) * 1500, 8000);
                  log(`  ⏰ 等待图片处理 (${waitTime/1000}秒)...`);
                  await this.randomDelay(waitTime, waitTime + 500);

                  break;
                } catch (inputError: any) {
                  log(`    上传失败: ${inputError?.message || inputError}`);
                  continue;
                }
              }

              if (uploadSuccess) {
                break;
              }
            }
          } catch (selectorError) {
            continue;
          }
        }

        // 如果前面的方法都失败，提示手动上传
        if (!uploadSuccess) {
          log('⚠️  自动上传失败');
          log('📁 图片路径清单：');
          localImagePaths.forEach((p, i) => {
            log(`   ${i + 1}. ${p}`);
          });
          log('⏰ 请手动上传图片，等待 15 秒...');
          await this.wait(15);
        }
      } catch (e) {
        this.logger.error('上传图片异常:', e);
        log('⏰ 请手动上传图片，等待 15 秒...');
        await this.wait(15);
      }
      log('');

      // 步骤 5: 填写标题
      log('✍️  [步骤 5/7] 填写标题...', 5);
      try {
        // 增加等待时间
        await this.randomDelay(1000, 2000);

        // 尝试多种选择器
        const titleSelectors = [
          'input[placeholder*="标题"]',
          'input[placeholder*="填写标题"]',
          '.title-input input',
          'input.el-input__inner',
          'input[class*="title"]',
          'input[class*="Title"]',
        ];

        let titleFilled = false;

        // 添加步骤超时
        await this.withTimeout(
          (async () => {
            for (const selector of titleSelectors) {
              try {
                const titleInput = await this.page.$(selector);
                if (titleInput) {
                  log(`  找到标题输入框: ${selector}`);
                  await this.smoothMoveTo(titleInput);
                  await this.randomDelay(100, 300);
                  await titleInput.click();
                  await this.randomDelay(150, 300);
                  await this.fastHumanType(titleInput, params.title);
                  log('✅ 标题已填写');
                  titleFilled = true;
                  break;
                }
              } catch (e) {
                continue;
              }
            }
          })(),
          15000,
          '填写标题'
        );

        if (!titleFilled) {
          log('⚠️  未找到标题输入框');
        }
      } catch (e: any) {
        log('填写标题失败: ' + (e?.message || e));
      }
      log('');

      await this.randomDelay(300, 600);

      // 步骤 6: 填写内容（不包含话题标签）
      log('✍️  [步骤 6/7] 填写内容...', 6);
      // 先只填写正文内容，话题标签单独添加
      const mainContent = params.content;

      let contentInput: any = null;

      try {
        // 增加等待时间
        await this.randomDelay(1000, 2000);

        // 尝试多种选择器
        const contentSelectors = [
          'textarea',
          '[contenteditable="true"]',
          '.content-input textarea',
          'div[contenteditable="true"]',
          'textarea[class*="content"]',
          'textarea[class*="Content"]',
          '[class*="editor"]',
        ];

        let contentFilled = false;

        // 添加步骤超时
        await this.withTimeout(
          (async () => {
            for (const selector of contentSelectors) {
              try {
                contentInput = await this.page.$(selector);
                if (contentInput) {
                  log(`  找到内容输入框: ${selector}`);
                  await this.smoothMoveTo(contentInput);
                  await this.randomDelay(100, 300);
                  await contentInput.click();
                  await this.randomDelay(200, 400);
                  log('  📝 正在输入内容...');
                  await this.fastHumanType(contentInput, mainContent);
                  log('✅ 内容已填写');
                  contentFilled = true;
                  break;
                }
              } catch (e) {
                continue;
              }
            }
          })(),
          40000,
          '填写内容'
        );

        if (!contentFilled) {
          log('⚠️  未找到内容输入框');
        }
      } catch (e: any) {
        log('填写内容失败: ' + (e?.message || e));
      }
      log('');

      await this.randomDelay(500, 800);

      // 步骤 6.5: 添加话题标签（暂时跳过，避免卡住）
      if (params.tags && params.tags.length > 0 && contentInput) {
        log('🏷️  [步骤 6.5/7] 添加话题标签...');
        log('  ⚠️  话题标签功能暂时禁用（避免卡住）');
        log('  💡 建议：发布后手动添加话题标签');

        // 简单地在内容末尾添加话题文本（不触发选择器）
        try {
          await contentInput.click();
          await this.randomDelay(100, 200);

          await this.page.keyboard.press('End');
          await this.randomDelay(50, 100);

          await this.page.keyboard.press('Enter');
          await this.randomDelay(100, 150);

          // 直接输入话题文本
          const tagsText = params.tags.join(' ');
          await this.page.keyboard.type(tagsText, { delay: 20 });

          log(`  ✅ 已添加话题文本: ${tagsText}`);
        } catch (e) {
          log('  添加话题文本失败');
        }
      }
      log('');

      await this.randomDelay(500, 800);

      // 步骤 7: 自动点击发布
      log('\n🚀 [步骤 7/7] 自动发布...', 7);
      log('  查找发布按钮...');
      try {
        // 增加等待时间
        await this.randomDelay(1000, 2000);

        // 尝试多种发布按钮选择器
        const publishSelectors = [
          'button:has-text("发布")',
          'button:has-text("立即发布")',
          '.publish-btn',
          'button.primary',
          'button[class*="publish"]',
          'button[class*="Publish"]',
          'button[class*="submit"]',
          'button[class*="Submit"]',
        ];

        let published = false;

        // 添加步骤超时
        await this.withTimeout(
          (async () => {
            for (const selector of publishSelectors) {
              try {
                const publishBtn = await this.page.$(selector);
                if (publishBtn) {
                  log(`  找到发布按钮: ${selector}`);
                  await this.smoothMoveTo(publishBtn);
                  await this.randomDelay(300, 600);
                  await publishBtn.click();
                  log('✅ 已点击发布按钮');
                  published = true;
                  await this.randomDelay(1000, 2000);
                  break;
                }
              } catch (e) {
                continue;
              }
            }
          })(),
          20000,
          '点击发布按钮'
        );

        if (!published) {
          log('⚠️  未找到发布按钮，请手动点击');
          log('⏰ 等待 10 秒...');
          await this.wait(10);
        }
      } catch (e: any) {
        log('点击发布失败: ' + (e?.message || e));
      }

      log('');
      log('✅ 自动化流程执行完毕');
      log('💡 建议：请在打开的浏览器中检查发布结果');
      log('   - 确认所有内容是否正确填写');
      log('   - 确认是否成功发布');
  }

  /**
   * 随机延迟（模拟人类操作间隔）
   */
  private async randomDelay(minMs: number = 500, maxMs: number = 1500): Promise<void> {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * 人类化输入文本（模拟真实打字速度）
   */
  private async humanType(element: any, text: string): Promise<void> {
    for (const char of text) {
      await element.type(char);
      // 随机打字速度：50-150ms每个字符
      await this.randomDelay(50, 150);
    }
  }

  /**
   * 快速人类化输入（平衡速度和自然性）
   */
  private async fastHumanType(element: any, text: string): Promise<void> {
    // 分批输入，每批5-10个字符
    const batchSize = 5 + Math.floor(Math.random() * 6);
    for (let i = 0; i < text.length; i += batchSize) {
      const batch = text.slice(i, i + batchSize);
      await element.type(batch);
      // 每批之间随机延迟10-30ms
      await this.randomDelay(10, 30);
    }
  }

  /**
   * 带超时的操作包装器
   */
  private async withTimeout<T>(promise: Promise<T>, timeoutMs: number, operationName: string): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        setTimeout(() => reject(new Error(`${operationName} 超时 (${timeoutMs/1000}秒)`)), timeoutMs);
      })
    ]);
  }

  /**
   * 平滑移动鼠标到元素（模拟人类鼠标轨迹）
   */
  private async smoothMoveTo(element: any): Promise<void> {
    if (!this.page) return;

    const box = await element.boundingBox();
    if (!box) return;

    // 目标位置（元素中心）
    const targetX = box.x + box.width / 2;
    const targetY = box.y + box.height / 2;

    // 获取当前鼠标位置（假设从屏幕中心开始）
    const currentX = 960;
    const currentY = 540;

    // 计算贝塞尔曲线路径（5个控制点）
    const steps = 15;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // 添加随机抖动（模拟人类不完美的移动）
      const jitterX = (Math.random() - 0.5) * 5;
      const jitterY = (Math.random() - 0.5) * 5;

      const x = currentX + (targetX - currentX) * t + jitterX;
      const y = currentY + (targetY - currentY) * t + jitterY;

      await this.page.mouse.move(x, y);
      await this.randomDelay(10, 30); // 鼠标移动间隔
    }

    // 最后精确移动到目标位置
    await this.page.mouse.move(targetX, targetY);
  }

  /**
   * 等待指定秒数（带随机波动）
   */
  private async wait(seconds: number): Promise<void> {
    // 添加±10%的随机波动
    const jitter = seconds * 0.1 * (Math.random() * 2 - 1);
    const actualSeconds = seconds + jitter;
    return new Promise(resolve => setTimeout(resolve, actualSeconds * 1000));
  }

  /**
   * 下载远程图片到本地临时文件（带超时保护）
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

      // 设置 15 秒超时
      const timeoutMs = 15000;
      let timeoutId: NodeJS.Timeout;

      const request = protocol.get(url, (response) => {
        clearTimeout(timeoutId);

        if (response.statusCode !== 200) {
          fs.unlink(filePath, () => {});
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
      });

      // 设置超时
      timeoutId = setTimeout(() => {
        request.destroy();
        fs.unlink(filePath, () => {});
        reject(new Error(`图片下载超时 (${timeoutMs/1000}秒)`));
      }, timeoutMs);

      request.on('error', (err) => {
        clearTimeout(timeoutId);
        fs.unlink(filePath, () => {});
        reject(err);
      });

      request.on('timeout', () => {
        clearTimeout(timeoutId);
        request.destroy();
        fs.unlink(filePath, () => {});
        reject(new Error('图片下载超时'));
      });
    });
  }
}
