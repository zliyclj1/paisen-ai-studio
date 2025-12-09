# Apple 风格 UI 更新进度

## 更新时间
2025年11月15日 00:05

## ✅ 已完成更新

### 1. 图片空间页面 (/images)
**文件**: `apps/web/src/app/images/page.tsx`

**更新内容**:
- ✅ 移除旧的暗色主题 (bg-dark, bg-dark-gray)
- ✅ 应用 Apple 风格 header (glass-dark)
- ✅ 标题可点击返回首页
- ✅ 所有按钮改为 btn-primary / btn-secondary
- ✅ 文字颜色改为 text-text-primary / text-text-secondary
- ✅ 空状态卡片应用 glass-card
- ✅ Loading 动画改为苹果风格

### 2. 全局样式
**文件**: `apps/web/tailwind.config.js`, `apps/web/src/app/globals.css`

**更新内容**:
- ✅ 配色方案：Apple 冷色调
  - Primary: #007AFF (苹果蓝)
  - Secondary: #34C759 (苹果绿)
  - Background: #F5F5F7 → #EAEAF0 渐变
- ✅ 毛玻璃效果：blur(20px)
- ✅ 字体：PingFang SC + San Francisco
- ✅ 按钮样式：.btn-primary, .btn-secondary
- ✅ 卡片样式：.glass-card (hover 效果)

### 3. 首页 Dashboard (/)
**文件**: `apps/web/src/app/page.tsx`

**更新内容**:
- ✅ 已应用 Apple 风格
- ✅ 毛玻璃卡片
- ✅ 数据可视化
- ✅ 响应式布局

### 4. 登录/注册页面
**文件**: `apps/web/src/app/login/page.tsx`, `apps/web/src/app/register/page.tsx`

**更新内容**:
- ✅ 修复登录后跳转到首页 (原本跳转到 /images)

---

## 🔄 正在更新

### AI 生成页面 (/generate)
**进度**: 进行中

### 标签管理页面 (/tags)
**进度**: 等待中

### 任务中心页面 (/tasks)
**进度**: 等待中

---

## 📋 统一的 UI 组件规范

### Header 结构
```tsx
<header className="glass-dark border-b border-gray-200 sticky top-0 z-10">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
    {/* 标题可点击返回首页 */}
    <div className="cursor-pointer" onClick={() => router.push('/')}>
      <h1 className="text-2xl font-bold gradient-text">鞋图AI工坊</h1>
      <p className="text-text-secondary text-sm mt-1">页面标题</p>
    </div>

    {/* 导航按钮 */}
    <button className="btn-primary">Primary Action</button>
    <button className="btn-secondary">Secondary Action</button>
  </div>
</header>
```

### 卡片结构
```tsx
<div className="glass-card p-6">
  {/* 卡片内容 */}
</div>
```

### 空状态
```tsx
<div className="glass-card p-12 text-center">
  <div className="text-6xl mb-4">📋</div>
  <h3 className="text-xl font-semibold text-text-primary mb-2">标题</h3>
  <p className="text-text-secondary mb-6">描述文字</p>
  <button className="btn-primary">操作按钮</button>
</div>
```

### Loading 状态
```tsx
<div className="flex items-center justify-center h-64">
  <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
</div>
```

---

## 🎨 配色使用指南

### 文字颜色
- `text-text-primary` (#1C1C1E) - 标题、重要文字
- `text-text-secondary` (#3C3C43) - 辅助文字、说明
- `text-text-light` (#8E8E93) - 浅色文字
- `gradient-text` - 渐变文字 (蓝→绿)

### 背景颜色
- `glass-card` - 毛玻璃卡片
- `glass-dark` - 深色毛玻璃 (header)
- `bg-gray-50` - 浅灰背景
- `bg-gray-100` - 稍深灰背景

### 按钮
- `btn-primary` - 主要操作 (蓝绿渐变)
- `btn-secondary` - 次要操作 (白色边框)

### 边框
- `border-gray-200` - 浅灰色边框
- `border-gray-300` - 中等灰色边框

---

## 🔧 待完成工作

### 需要更新的页面
1. ⏳ AI 生成页面 (/generate)
   - 表单样式
   - 按钮样式
   - 模型选择下拉框

2. ⏳ 标签管理页面 (/tags)
   - 表格样式
   - 标签卡片
   - 操作按钮

3. ⏳ 任务中心页面 (/tasks)
   - 任务卡片
   - 进度条
   - 状态标签

4. ⏳ 登录/注册页面
   - 表单样式
   - 输入框样式
   - 按钮样式

### 需要更新的组件
1. ImageGallery - 图片网格组件
2. UploadModal - 上传弹窗
3. 其他共享组件

---

## 📝 注意事项

1. **保持一致性**: 所有页面使用相同的 header 结构
2. **响应式**: 确保移动端布局正常 (1-2列卡片)
3. **交互反馈**: 所有按钮都有 hover 效果
4. **返回首页**: header 标题可点击返回首页
5. **Loading 状态**: 使用统一的 loading spinner
6. **空状态**: 使用统一的空状态卡片

---

## 🚀 下一步

继续更新剩余页面，确保整个应用的 UI 风格统一。
