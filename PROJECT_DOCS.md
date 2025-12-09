# 派森AI工坊 - 项目文档

> 鞋类图片AI生成 + 小红书内容自动化发布平台
>
> 版本：v1.0.0
> 最后更新：2025-11-18

---

## 📋 目录

1. [项目概述](#项目概述)
2. [技术栈](#技术栈)
3. [核心功能](#核心功能)
4. [项目结构](#项目结构)
5. [环境配置](#环境配置)
6. [数据库设计](#数据库设计)
7. [API接口文档](#api接口文档)
8. [关键模块说明](#关键模块说明)
9. [已知问题](#已知问题)
10. [未来升级方向](#未来升级方向)

---

## 项目概述

### 简介
派森AI工坊是一个集AI图片生成、小红书内容创作、自动化发布于一体的全栈应用。主要用于批量生成鞋类产品图片，并自动生成小红书营销文案，最终实现一键发布到小红书平台。

### 核心价值
- **AI图片生成**：基于Moonshot AI，根据提示词批量生成高质量鞋类产品图
- **智能内容创作**：自动分析图片，生成符合小红书风格的标题、正文和话题标签
- **自动化发布**：使用Playwright实现浏览器自动化，完全无人值守发布

### 适用场景
- 电商运营：批量生成产品展示图
- 社交媒体营销：自动化小红书内容发布
- 设计师工具：快速生成创意鞋款图片

---

## 技术栈

### 前端
- **框架**: Next.js 15.5.6 (App Router)
- **语言**: TypeScript
- **状态管理**: Zustand
- **样式**: TailwindCSS
- **HTTP客户端**: Axios
- **构建工具**: Turbo (Monorepo)

### 后端
- **框架**: NestJS
- **语言**: TypeScript
- **数据库ORM**: Prisma
- **数据库**: PostgreSQL (通过Docker)
- **认证**: JWT + Passport
- **文件上传**: Multer
- **浏览器自动化**: Playwright

### AI服务
- **图片生成（图生图）**: OpenRouter API (NanoBanana/Flux/DALL-E等模型)
- **图片分析（图生文）**: Moonshot AI (Kimi) Vision API
- **内容生成（文本）**: Moonshot AI (Kimi) Text Generation API

**重要说明**：
- 📸 **图片生成** = OpenRouter：生成AI鞋图
- 🔍 **图片分析** = Moonshot (Kimi)：分析图片内容
- ✍️ **文本生成** = Moonshot (Kimi)：生成小红书文案

### 基础设施
- **包管理**: pnpm (Workspace)
- **容器化**: Docker & Docker Compose
- **开发工具**: ESLint, Prettier
- **版本控制**: Git

---

## 核心功能

### 1. 用户认证系统
- 用户注册/登录
- JWT Token认证
- 角色权限管理（ADMIN/USER）

### 2. AI图片生成
**核心文件**: `apps/server/src/ai-generation/image-generation.service.ts`

```typescript
// 生成流程
1. 用户输入提示词 (prompt) 或选择标签
2. 调用 OpenRouter API 生成图片（支持多种模型）
   - NanoBanana（默认）
   - Flux
   - Stable Diffusion
   - Midjourney
   - DALL-E
3. 下载图片到本地 (/uploads目录)
4. 保存图片记录到数据库
5. 返回生成结果给前端
```

**关键配置**:
- API提供商: **OpenRouter**
- 默认模型: `nanobanana`
- 默认图片尺寸: 1024x1024
- 超时时间: 180秒
- 最大重试次数: 3次

### 3. 小红书内容生成
**核心文件**: `apps/server/src/xiaohongshu/xiaohongshu.service.ts`

```typescript
// 生成流程
1. 使用 Moonshot AI (Kimi) Vision API 分析图片内容
2. 提取：鞋子类型、颜色、场景、氛围等
3. 调用 Moonshot AI (Kimi) Text API 生成标题
4. 生成正文内容（150-250字）
5. 生成8个热门话题标签
6. 上传图片到imgbb图床（可选）
```

**生成的内容结构**:
```typescript
{
  imageId: string;
  imageUrl: string;          // 本地路径
  publicImageUrl?: string;   // 图床URL
  analysis: {
    shoeStyle: string;       // 鞋子风格
    shoeColor: string;       // 颜色
    shoeBrand?: string;      // 品牌
    scene: string;           // 场景
    mood: string;            // 氛围
  };
  title: string;             // 小红书标题
  content: string;           // 正文
  hashtags: string[];        // 话题标签
  trendingTopics: string[];  // 热门话题
}
```

### 4. 小红书自动化发布
**核心文件**: `apps/server/src/xiaohongshu/playwright-publisher.service.ts`

```typescript
// 发布流程（7步）
步骤1: 检查登录状态
步骤2: 导航到发布页面
步骤3: 准备图片（下载/路径转换）
步骤4: 自动上传图片
步骤5: 填写标题
步骤6: 填写内容
步骤7: 点击发布按钮
```

**反检测机制**:
```typescript
// 禁用自动化标记
'--disable-blink-features=AutomationControlled'
'--disable-automation'

// 隐藏webdriver标记
navigator.webdriver = false

// 模拟真实浏览器环境
window.chrome = { runtime: {} }
navigator.plugins = [1, 2, 3, 4, 5]
navigator.languages = ['zh-CN', 'zh', 'en']
```

**人性化操作**:
- 随机延迟: 500-2500ms
- 批量输入: 5-10字符/批次
- 平滑鼠标移动: 贝塞尔曲线 + 随机抖动
- 登录状态持久化: Cookies自动保存

---

## 项目结构

```
paisen-ai-studio/
├── apps/
│   ├── server/                    # NestJS后端
│   │   ├── src/
│   │   │   ├── auth/              # 认证模块
│   │   │   ├── users/             # 用户管理
│   │   │   ├── images/            # 图片管理
│   │   │   ├── image-generation/  # AI图片生成
│   │   │   ├── xiaohongshu/       # 小红书模块
│   │   │   │   ├── xiaohongshu.service.ts          # 核心业务逻辑
│   │   │   │   ├── playwright-publisher.service.ts # 浏览器自动化
│   │   │   │   └── mcp-client.service.ts           # MCP客户端
│   │   │   ├── ai-providers/      # AI服务提供商
│   │   │   │   ├── vision-analyzer.ts    # 图片分析
│   │   │   │   └── moonshot-client.ts    # Moonshot客户端
│   │   │   ├── image-upload/      # 图片上传服务
│   │   │   └── prisma/            # 数据库
│   │   └── prisma/
│   │       └── schema.prisma      # 数据库模型
│   │
│   └── web/                       # Next.js前端
│       ├── src/
│       │   ├── app/               # App Router页面
│       │   │   ├── login/         # 登录页
│       │   │   ├── register/      # 注册页
│       │   │   ├── generate/      # AI生成页
│       │   │   ├── images/        # 图片库
│       │   │   └── xiaohongshu/   # 小红书页面
│       │   ├── components/        # 公共组件
│       │   ├── lib/               # 工具函数
│       │   │   └── api.ts         # API客户端
│       │   └── store/             # Zustand状态管理
│       │       └── auth.ts        # 认证状态
│       └── public/                # 静态资源
│
├── packages/
│   ├── types/                     # TypeScript类型定义
│   └── ui/                        # 共享UI组件
│
├── uploads/                       # 图片存储目录
│   └── images/
│
├── temp/                          # 临时文件
│   └── xiaohongshu-cookies.json   # 小红书登录状态
│
├── docker-compose.yml             # Docker配置
├── pnpm-workspace.yaml            # pnpm工作区配置
└── .env                           # 环境变量

```

---

## 环境配置

### 必需的环境变量

创建 `.env` 文件:

```bash
# 数据库配置
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/paisen_ai_studio?schema=public"

# JWT密钥（生产环境请使用强随机字符串）
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# OpenRouter API Key（用于图片生成）
OPENROUTER_API_KEY="sk-or-v1-xxxxxxxxxxxxxxxxxxxxxx"

# Moonshot AI API Key（用于图片分析和文本生成）
MOONSHOT_API_KEY="sk-xxxxxxxxxxxxxxxxxxxxxx"

# imgbb API Key（可选，用于图片上传图床）
IMGBB_API_KEY="xxxxxxxxxxxxxxxxxxxxxx"

# 服务端口
PORT=3001
```

### 启动数据库

```bash
# 启动PostgreSQL容器
pnpm docker:up

# 运行数据库迁移
pnpm prisma:migrate

# 填充初始数据（可选）
pnpm prisma:seed
```

### 安装依赖

```bash
pnpm install
```

### 启动开发服务器

```bash
# 同时启动前后端
pnpm dev

# 前端: http://localhost:3000
# 后端: http://localhost:3001/api
```

---

## 数据库设计

### Schema概览

```prisma
// 用户表
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String
  name      String?
  role      Role     @default(USER)
  images    Image[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

enum Role {
  ADMIN
  USER
}

// 图片表
model Image {
  id           String         @id @default(cuid())
  originalPath String         // 本地文件路径
  thumbnailPath String?       // 缩略图路径
  category     ImageCategory  @default(UPLOADED)
  prompt       String?        // AI生成提示词
  width        Int?
  height       Int?
  format       String?
  size         Int?           // 文件大小（字节）
  userId       String
  user         User           @relation(fields: [userId], references: [id])
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
}

enum ImageCategory {
  UPLOADED         // 用户上传
  GENERATED_SHOE   // AI生成的鞋图
  GENERATED_OTHER  // 其他AI生成图片
}

// 标签表（用于分类和搜索）
model Tag {
  id        String   @id @default(cuid())
  name      String   @unique
  category  String   // 分类：style/color/scene等
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### 数据库操作示例

```typescript
// 创建图片记录
const image = await prisma.image.create({
  data: {
    originalPath: '/uploads/images/xxx.png',
    category: 'GENERATED_SHOE',
    prompt: '一双白色运动鞋',
    width: 1024,
    height: 1024,
    userId: user.id,
  },
});

// 查询用户的所有图片
const images = await prisma.image.findMany({
  where: {
    userId: user.id,
    category: 'GENERATED_SHOE',
  },
  orderBy: { createdAt: 'desc' },
});
```

---

## API接口文档

### 认证相关

#### POST /api/auth/register
注册新用户

**请求体**:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "用户名"
}
```

**响应**:
```json
{
  "user": {
    "id": "xxx",
    "email": "user@example.com",
    "name": "用户名",
    "role": "USER"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### POST /api/auth/login
用户登录

**请求体**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### 图片生成

#### POST /api/ai-generation/generate
生成单张图片

**请求头**:
```
Authorization: Bearer {access_token}
```

**请求体**:
```json
{
  "prompt": "一双白色运动鞋，樱花背景，专业摄影",
  "width": 1024,
  "height": 1024
}
```

**响应**:
```json
{
  "success": true,
  "image": {
    "id": "xxx",
    "originalPath": "/uploads/images/xxx.png",
    "prompt": "一双白色运动鞋...",
    "width": 1024,
    "height": 1024
  }
}
```

#### POST /api/ai-generation/batch-generate
批量生成图片

**请求体**:
```json
{
  "basePrompt": "运动鞋，专业摄影",
  "variations": [
    "白色，樱花背景",
    "黑色，街头风格",
    "红色，室内场景"
  ],
  "width": 1024,
  "height": 1024
}
```

### 小红书相关

#### POST /api/xiaohongshu/generate
生成小红书内容

**请求体**:
```json
{
  "imageId": "xxx"
}
```

**响应**:
```json
{
  "imageId": "xxx",
  "imageUrl": "/uploads/images/xxx.png",
  "publicImageUrl": "https://i.ibb.co/xxx/xxx.png",
  "analysis": {
    "shoeStyle": "运动鞋",
    "shoeColor": "白色",
    "scene": "樱花公园",
    "mood": "清新活力"
  },
  "title": "樱花下的白色运动鞋，活力满满！",
  "content": "今天分享一双超好看的白色运动鞋...",
  "trendingTopics": ["#运动鞋穿搭", "#时尚博主", "#街拍look"]
}
```

#### POST /api/xiaohongshu/publish
发布到小红书

**请求体**:
```json
{
  "title": "樱花下的白色运动鞋",
  "content": "今天分享一双...",
  "imageUrl": "/uploads/images/xxx.png",
  "tags": ["#运动鞋穿搭", "#时尚博主"]
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "message": "自动化流程已完成",
    "warning": "建议在浏览器中检查发布结果"
  }
}
```

---

## 关键模块说明

### 1. Vision Analyzer（图片分析器）

**位置**: `apps/server/src/ai-providers/vision-analyzer.ts`

```typescript
// 核心功能
class VisionAnalyzer {
  // 分析图片内容
  async analyzeImage(imagePath: string): Promise<ImageAnalysisResult>

  // 提取信息
  - 鞋子类型（运动鞋/高跟鞋/靴子等）
  - 颜色
  - 品牌（如果可识别）
  - 场景（室内/户外/街头等）
  - 氛围（运动/休闲/正式等）
  - 自动生成小红书标题
  - 自动生成话题标签
}
```

### 2. Playwright Publisher（浏览器自动化）

**位置**: `apps/server/src/xiaohongshu/playwright-publisher.service.ts`

**核心方法**:

```typescript
class PlaywrightPublisherService {
  // 启动浏览器（反检测模式）
  async launchBrowser(): Promise<void>

  // 检查登录状态
  private async isLoggedIn(): Promise<boolean>

  // 保存登录状态
  private async saveCookies(): Promise<void>

  // 执行发布流程
  async publish(params: PublishParams): Promise<PublishResult>

  // 人性化输入
  private async fastHumanType(element: any, text: string): Promise<void>

  // 平滑移动鼠标
  private async smoothMoveTo(element: any): Promise<void>

  // 随机延迟
  private async randomDelay(minMs: number, maxMs: number): Promise<void>
}
```

**选择器策略**（多重备份）:

```typescript
// 文件上传输入框（8种选择器）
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

// 标题输入框（6种选择器）
const titleSelectors = [
  'input[placeholder*="标题"]',
  'input[placeholder*="填写标题"]',
  '.title-input input',
  'input.el-input__inner',
  'input[class*="title"]',
  'input[class*="Title"]',
];

// 内容输入框（7种选择器）
const contentSelectors = [
  'textarea',
  '[contenteditable="true"]',
  '.content-input textarea',
  'div[contenteditable="true"]',
  'textarea[class*="content"]',
  'textarea[class*="Content"]',
  '[class*="editor"]',
];

// 发布按钮（8种选择器）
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
```

### 3. Image Upload Service（图片上传服务）

**位置**: `apps/server/src/image-upload/image-upload.service.ts`

```typescript
class ImageUploadService {
  // 上传到imgbb图床
  async uploadImage(imagePath: string): Promise<UploadResult>

  // 返回格式
  {
    success: boolean;
    url?: string;      // 图床URL
    error?: string;
  }
}
```

**imgbb特性**:
- 支持最大32MB图片
- 永久存储（免费版）
- CDN加速
- 无需登录即可使用API

### 4. 前端状态管理

**位置**: `apps/web/src/store/auth.ts`

```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;
}

// 使用示例
const { isAuthenticated, user, login, logout } = useAuthStore();
```

---

## 已知问题

### 1. ⚠️ 浏览器缓存问题

**问题描述**:
前端使用 React 状态保存生成的内容（xhsContent），其中包含 imgbb 图床URL。即使刷新浏览器，状态仍然保留旧的远程URL，导致发布时下载超时。

**当前解决方案**:
- 后端添加远程URL拦截保护
- 前端从当前选中图片重新获取本地路径

**建议优化**:
```typescript
// 方案1：清除状态缓存
useEffect(() => {
  return () => {
    setXhsContent(null); // 组件卸载时清除状态
  };
}, []);

// 方案2：始终使用最新数据
const imageUrl = images.find(img => img.id === selectedImageId)?.originalPath;
```

### 2. ⚠️ 小红书页面元素变化

**问题描述**:
小红书可能更新页面结构，导致选择器失效。

**当前解决方案**:
- 使用多重选择器策略（8种备份）
- 添加详细日志输出
- 支持手动操作兜底

**建议监控**:
定期检查选择器是否仍然有效，建议每月测试一次。

### 3. ⚠️ 图片下载超时

**问题描述**:
imgbb等图床在中国大陆访问不稳定。

**当前解决方案**:
- 15秒下载超时
- 前端强制使用本地路径
- 后端拦截远程URL

**建议优化**:
完全移除图床上传功能，或使用国内CDN（如七牛云、阿里云OSS）。

### 4. ⚠️ 编译缓存问题

**问题描述**:
NestJS watch模式有时不会自动重新编译最新代码。

**临时解决方案**:
```bash
# 手动触发重新编译
touch apps/server/src/xiaohongshu/xiaohongshu.service.ts
```

**建议优化**:
使用 `nodemon` 或重启开发服务器。

---

## 未来升级方向

### Phase 2: 功能增强

#### 1. 多平台支持
- [ ] 抖音自动发布
- [ ] 快手自动发布
- [ ] 微博自动发布

#### 2. 内容优化
- [ ] AI生成多种文案风格（种草/评测/开箱等）
- [ ] 文案A/B测试
- [ ] 热门标签智能推荐

#### 3. 数据分析
- [ ] 发布数据统计
- [ ] 阅读量/点赞数追踪
- [ ] 最佳发布时间分析

#### 4. 协作功能
- [ ] 多用户协作
- [ ] 内容审核流程
- [ ] 定时发布队列

### Phase 3: 技术升级

#### 1. 性能优化
- [ ] 图片压缩和格式转换
- [ ] Redis缓存热门数据
- [ ] CDN加速图片访问
- [ ] 批量操作队列化（Bull/BullMQ）

#### 2. 稳定性提升
- [ ] 错误监控（Sentry）
- [ ] 日志系统（Winston/Pino）
- [ ] 健康检查端点
- [ ] 自动化测试（Jest/Playwright Test）

#### 3. 部署优化
- [ ] Docker多阶段构建
- [ ] Kubernetes部署
- [ ] CI/CD流水线（GitHub Actions）
- [ ] 蓝绿部署/滚动更新

### Phase 4: 商业化

#### 1. 付费功能
- [ ] 会员等级系统
- [ ] 生成次数限制
- [ ] 高级模板库
- [ ] 优先发布队列

#### 2. 数据安全
- [ ] 图片水印
- [ ] 内容加密存储
- [ ] 操作审计日志
- [ ] 数据备份和恢复

#### 3. API开放
- [ ] RESTful API文档（Swagger）
- [ ] API Key管理
- [ ] 速率限制
- [ ] Webhook回调

---

## 开发注意事项

### 1. 代码规范

```typescript
// 命名规范
- 文件名：kebab-case（如：xiaohongshu.service.ts）
- 类名：PascalCase（如：XiaohongshuService）
- 方法名：camelCase（如：publishToXiaohongshu）
- 常量：UPPER_SNAKE_CASE（如：UPLOAD_TIMEOUT）

// 注释规范
/**
 * 函数功能描述
 * @param params 参数说明
 * @returns 返回值说明
 */
```

### 2. Git提交规范

```bash
# 提交格式
<type>(<scope>): <subject>

# 类型
feat:     新功能
fix:      修复bug
docs:     文档更新
style:    代码格式调整
refactor: 重构
test:     测试相关
chore:    构建/工具链相关

# 示例
feat(xiaohongshu): 添加自动发布功能
fix(auth): 修复token过期问题
docs(readme): 更新安装说明
```

### 3. 环境隔离

```bash
# 开发环境
.env.development

# 生产环境
.env.production

# 测试环境
.env.test
```

### 4. 安全最佳实践

```typescript
// ❌ 不要将敏感信息硬编码
const apiKey = "sk-xxxxxxxxx"; // 错误

// ✅ 使用环境变量
const apiKey = process.env.MOONSHOT_API_KEY;

// ❌ 不要在前端暴露API密钥
// ✅ 所有API调用通过后端代理
```

---

## 故障排查

### 常见问题

#### Q1: 数据库连接失败
```bash
# 检查PostgreSQL是否启动
docker ps | grep postgres

# 重启数据库
docker-compose restart postgres

# 检查连接字符串
echo $DATABASE_URL
```

#### Q2: AI服务调用失败

**OpenRouter（图片生成）**
```bash
# 检查API Key是否正确
echo $OPENROUTER_API_KEY

# 测试API连接
curl https://openrouter.ai/api/v1/models \
  -H "Authorization: Bearer $OPENROUTER_API_KEY"
```

**Moonshot（图片分析和文本生成）**
```bash
# 检查API Key是否正确
echo $MOONSHOT_API_KEY

# 测试API连接
curl https://api.moonshot.cn/v1/models \
  -H "Authorization: Bearer $MOONSHOT_API_KEY"
```

#### Q3: 前端无法访问后端API
```bash
# 检查后端是否启动
curl http://localhost:3001/api

# 检查CORS配置
apps/server/src/main.ts:
app.enableCors({
  origin: 'http://localhost:3000',
  credentials: true,
});
```

#### Q4: Playwright浏览器无法启动
```bash
# 安装Playwright浏览器
npx playwright install chromium

# 如果是Linux服务器，安装依赖
npx playwright install-deps
```

---

## 联系方式

- **项目维护者**: 派森AI工坊团队
- **技术支持**: 参考本文档或提交Issue
- **更新日志**: 见 CHANGELOG.md（待创建）

---

**最后更新**: 2025-11-18
**文档版本**: v1.0.0
