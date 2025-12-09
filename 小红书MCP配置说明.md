# 小红书 MCP 配置与使用说明

## 📋 目录
1. [MCP 工作原理](#mcp-工作原理)
2. [当前架构说明](#当前架构说明)
3. [配置方法](#配置方法)
4. [可用工具列表](#可用工具列表)
5. [使用流程](#使用流程)
6. [常见问题](#常见问题)

---

## 🔍 MCP 工作原理

### 什么是 MCP？
**Model Context Protocol (MCP)** 是一个标准化协议，让AI模型能够通过结构化的方式与外部工具交互。

### 小红书 MCP 的工作方式
```
你的后端服务 (NestJS)
    ↓ 通过 MCP SDK
xiaohongshu-mcp 进程 (Playwright)
    ↓ 控制
Chrome/Chromium 浏览器
    ↓ 操作
小红书网页
```

**关键点**:
- xiaohongshu-mcp 是独立的 Node.js 进程
- 使用 Playwright 自动化浏览器
- 你的后端通过 MCP 协议与它通信
- **不是浏览器插件**，是命令行工具

---

## 🏗️ 当前架构说明

### 已实现的功能

#### 1. **后端 MCP 客户端** (`apps/server/src/xiaohongshu/mcp-client.service.ts`)
```typescript
export class McpClientService {
  // 启动 xiaohongshu-mcp 进程
  async connect(): Promise<void>

  // 发布内容到小红书
  async publishContent(params: XhsPublishParams): Promise<XhsPublishResult>

  // 检查登录状态
  async checkLoginStatus(): Promise<XhsLoginStatus>

  // 生成封面图
  async generateCover(params): Promise<{}>
}
```

#### 2. **工作流程**
```
前端 (localhost:3000/xiaohongshu)
    ↓ HTTP POST /api/xiaohongshu/publish
后端 API (NestJS Controller)
    ↓ 调用
后端 Service
    ↓ 调用
MCP Client Service
    ↓ 启动并通信
xiaohongshu-mcp 进程
    ↓ 控制
浏览器自动发布
```

---

## ⚙️ 配置方法

### 方式一：在 NestJS 后端中使用（当前实现）✅

**无需额外配置**，代码已经实现：

```typescript
// apps/server/src/xiaohongshu/mcp-client.service.ts
this.childProcess = spawn('npx', ['xiaohongshu-mcp@latest'], {
  stdio: ['pipe', 'pipe', 'pipe'],
});

this.transport = new StdioClientTransport({
  command: 'npx',
  args: ['xiaohongshu-mcp@latest'],
});

this.client = new Client(
  { name: 'paisen-ai-studio', version: '1.0.0' },
  { capabilities: {} },
);

await this.client.connect(this.transport);
```

### 方式二：在 Claude Desktop 中配置（可选）

如果你想在 Claude Desktop 中使用小红书MCP：

1. **打开配置文件**
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`

2. **添加配置**
```json
{
  "mcpServers": {
    "xiaohongshu": {
      "command": "npx",
      "args": ["xiaohongshu-mcp@latest"]
    }
  }
}
```

3. **使用无头模式**（后台运行，不显示浏览器）
```json
{
  "mcpServers": {
    "xiaohongshu": {
      "command": "npx",
      "args": ["xiaohongshu-mcp@latest", "--headless"]
    }
  }
}
```

---

## 🛠️ 可用工具列表

根据官方源代码，xiaohongshu-mcp 提供以下工具：

### 基础浏览器操作
| 工具名 | 说明 | 参数 |
|--------|------|------|
| `browser_navigate` | 导航到指定URL | url: string |
| `browser_snapshot` | 获取页面快照（推荐） | 无 |
| `browser_wait` | 等待指定秒数 | time: number |
| `browser_go_back` | 返回上一页 | 无 |
| `browser_go_forward` | 前进到下一页 | 无 |
| `browser_close` | 关闭页面 | 无 |
| `browser_save_as_pdf` | 保存为PDF | 无 |

### 交互操作（需要 ref 参数）
| 工具名 | 说明 | 参数 |
|--------|------|------|
| `browser_click` | 点击元素 | element: string, ref: string |
| `browser_type` | 输入文本 | element: string, ref: string, text: string, submit: boolean |
| `browser_hover` | 悬停在元素上 | element: string, ref: string |
| `browser_drag` | 拖拽元素 | startRef: string, endRef: string |
| `browser_press_key` | 按键 | key: string |

### 小红书专用工具
| 工具名 | 说明 | 参数 |
|--------|------|------|
| `browser_get_qr_code` | 获取登录二维码 | 无 |
| `browser_is_login` | 检查是否已登录 | 无 |
| `browser_get_xiaohongshu_cookie` | 获取Cookie | 无 |

### 重要：ref 参数

在快照模式下（默认），需要先调用 `browser_snapshot` 获取页面元素，然后使用返回的 `ref` 来定位元素：

```typescript
// 1. 获取页面快照
const snapshot = await this.client.callTool({
  name: 'browser_snapshot',
  arguments: {},
});

// 2. 解析 ref（格式：[ref=abc123]）
const refs = this.parsePageRefs(snapshot.content[0].text);

// 3. 使用 ref 点击或输入
await this.client.callTool({
  name: 'browser_type',
  arguments: {
    element: '标题输入框',
    ref: 'abc123',  // 从 snapshot 中提取的 ref
    text: '我的标题',
    submit: false
  },
});
```

---

## 📱 使用流程

### 一键发布流程（已实现）

```
1. 前端：用户点击"一键发布到小红书"
   ↓
2. 后端接收请求：POST /api/xiaohongshu/publish
   {
     title: "标题",
     content: "内容",
     imageUrl: "图片URL",
     tags: ["#标签1", "#标签2"]
   }
   ↓
3. MCP Client 启动流程：

   步骤1: 打开浏览器并获取登录二维码
   - browser_navigate → https://www.xiaohongshu.com/
   - browser_get_qr_code → 显示二维码
   - 等待用户扫码登录（5秒）

   步骤2: 导航到发布页面
   - browser_navigate → https://creator.xiaohongshu.com/publish/publish
   - 等待页面加载（10秒）

   步骤3: 分析页面元素
   - browser_snapshot → 获取页面所有元素及其ref
   - 解析ref：标题输入框、内容输入框、发布按钮等
   - 检查是否还在登录页（如果是，等待45秒让用户登录）

   步骤4: 填写内容
   - browser_type → 填写标题（使用ref）
   - browser_type → 填写内容+标签（使用ref）
   - 如果自动填写失败，等待90秒让用户手动填写

   步骤5: 发布
   - browser_snapshot → 重新获取页面状态
   - browser_click → 点击"发布"按钮（使用ref）
   ↓
4. 返回结果
   {
     success: true/false,
     message: "发布成功/失败原因"
   }
```

### 检查登录状态

```typescript
// API: GET /api/xiaohongshu/login-status
const status = await api.get('/xiaohongshu/login-status');

// 返回:
{
  success: true,
  isLoggedIn: true/false,
  message: "已登录小红书" / "未登录，请先扫码登录"
}
```

---

## ❓ 常见问题

### Q1: "谷歌浏览器里的小红书MCP助手"是什么？

**A**: 这可能是一个误解。xiaohongshu-mcp **不是浏览器插件/扩展**，而是：
- 一个 **Node.js 命令行工具**
- 通过 Playwright 自动化控制浏览器
- 你的后端通过 MCP 协议与它通信

### Q2: 如何与"浏览器里的助手"无缝对接？

**A**: 当前的实现已经是正确的对接方式：
```
你的后端 ←MCP→ xiaohongshu-mcp ←Playwright→ Chrome浏览器
```

如果你想在 **Claude Desktop** 中也能使用，需要：
1. 配置 Claude Desktop 的 `claude_desktop_config.json`
2. 添加 xiaohongshu MCP server 配置
3. 重启 Claude Desktop

### Q3: 发布时浏览器会自动打开吗？

**A**:
- **默认模式**: 会打开可见的浏览器窗口（方便调试和扫码登录）
- **无头模式**: 后台运行，不显示窗口（需要已经登录过并保存了Cookie）

```typescript
// 在 mcp-client.service.ts 中切换到无头模式：
this.childProcess = spawn('npx', ['xiaohongshu-mcp@latest', '--headless'], {
  stdio: ['pipe', 'pipe', 'pipe'],
});
```

### Q4: 为什么需要扫码登录？

**A**: 小红书的安全策略要求：
- 首次使用必须扫码登录验证身份
- 登录后会保存 Cookie/Session
- 后续使用可能不需要重新登录（取决于 Cookie 有效期）

### Q5: 发布失败怎么办？

**A**: 常见原因和解决方案：

1. **未登录**
   - 检查：`GET /api/xiaohongshu/login-status`
   - 解决：在浏览器中扫码登录

2. **找不到输入框/按钮**
   - 检查：后端日志中的 `📝 可用的输入元素` 和 `🔘 可用的按钮元素`
   - 解决：等待页面完全加载，或者手动完成操作

3. **网络问题**
   - 检查：浏览器能否正常访问小红书
   - 解决：检查网络连接，确保能访问 `creator.xiaohongshu.com`

### Q6: 如何调试？

**A**: 查看后端日志：
```bash
# 后端日志会显示详细的执行步骤
apps/server dev: 🌐 步骤 1: 打开浏览器并获取登录二维码...
apps/server dev: 📝 可用的输入元素:
apps/server dev:   [ref=abc123] textbox "输入标题"
apps/server dev:   [ref=def456] textbox
apps/server dev: ✅ 标题已填写
apps/server dev: ✅ 内容已填写
apps/server dev: 🔘 可用的按钮元素:
apps/server dev:   [ref=ghi789] button "发布"
apps/server dev: ✅ 已点击发布！
```

---

## 🎯 总结

### 当前实现特点
✅ **完全自动化**: 从打开浏览器到发布，全程自动化
✅ **官方工具**: 使用正确的官方MCP工具名称和参数
✅ **智能降级**: 如果自动填写失败，允许手动操作
✅ **登录持久化**: 登录后保存Session，减少重复登录
✅ **详细日志**: 每一步都有清晰的日志输出

### 使用建议
1. **首次使用**: 保持浏览器窗口可见，完成扫码登录
2. **调试阶段**: 使用默认模式（有界面），观察自动化过程
3. **生产环境**: 切换到无头模式，提高性能

### 下一步
- 已完成配置，可以直接测试
- 访问 http://localhost:3000/xiaohongshu
- 选择图片 → 生成内容 → 点击"一键发布到小红书"
- 观察浏览器自动化过程

---

## 📚 参考资料

- **官方仓库**: https://github.com/xpzouying/xiaohongshu-mcp
- **MCP 协议**: https://modelcontextprotocol.io/
- **Playwright**: https://playwright.dev/
