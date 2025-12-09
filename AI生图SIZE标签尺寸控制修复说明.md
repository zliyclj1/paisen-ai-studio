# AI生图SIZE标签尺寸控制修复说明

**修复日期**: 2025/11/17 21:30

## 问题描述

AI生图功能中，虽然用户可以选择SIZE标签（如"720×960"、"1080×1440"、"3:4 竖版"等），但生成的图片尺寸始终是 **512×512**，完全没有按照SIZE标签的要求生成对应尺寸的图片。

## 问题原因

在 `apps/server/src/ai-generation/image-generation.service.ts` 第176-177行，图片尺寸被硬编码为：

```typescript
width: 512,
height: 512,
```

SIZE标签只是被当作普通文本添加到prompt中，实际生成时使用的仍然是固定尺寸。

## 解决方案

### 1. 修改 PromptBuilder 服务

**文件**: `apps/server/src/ai-generation/prompt-builder.service.ts`

#### 新增接口字段

在 `BuildPromptResult` 接口中添加尺寸字段：

```typescript
export interface BuildPromptResult {
  prompt: string;
  negativePrompt: string;
  selectedTags: Array<{...}>;
  width?: number;   // 新增：图片宽度
  height?: number;  // 新增：图片高度
}
```

#### 新增尺寸解析逻辑

在 `buildPrompt` 方法中：

1. **检测SIZE标签**
   ```typescript
   const sizeTag = tags.find(tag => tag.type === 'SIZE');
   ```

2. **解析尺寸**
   ```typescript
   if (sizeTag) {
     console.log(`📐 检测到SIZE标签: ${sizeTag.label}`);
     const dimensions = this.parseSizeTag(sizeTag.label);
     if (dimensions) {
       width = dimensions.width;
       height = dimensions.height;
       console.log(`✅ 解析出尺寸: ${width} × ${height}`);
     }
   }
   ```

3. **过滤SIZE标签**
   ```typescript
   // SIZE标签不添加到prompt中（尺寸通过API参数控制）
   const nonSizeTags = tags.filter(tag => tag.type !== 'SIZE');
   ```

#### 新增 parseSizeTag 方法

支持多种SIZE标签格式的解析：

**像素格式**:
- `"720×960"` → `{ width: 720, height: 960 }`
- `"1080×1440（高清）"` → `{ width: 1080, height: 1440 }`

**比例格式**:
- `"1:1 正方形"` → `{ width: 1024, height: 1024 }`
- `"3:4 竖版（推荐）"` → `{ width: 768, height: 1024 }`
- `"4:3 横版"` → `{ width: 1024, height: 768 }`
- `"9:16 竖屏"` → `{ width: 720, height: 1280 }`
- `"16:9 横屏"` → `{ width: 1280, height: 720 }`

**实现代码**:

```typescript
private parseSizeTag(label: string): { width: number; height: number } | null {
  // 匹配像素格式: 720×960
  const pixelMatch = label.match(/(\d+)\s*[×x]\s*(\d+)/);
  if (pixelMatch) {
    return {
      width: parseInt(pixelMatch[1]),
      height: parseInt(pixelMatch[2]),
    };
  }

  // 匹配比例格式: 3:4, 1:1, 9:16
  const ratioMatch = label.match(/(\d+)\s*:\s*(\d+)/);
  if (ratioMatch) {
    const widthRatio = parseInt(ratioMatch[1]);
    const heightRatio = parseInt(ratioMatch[2]);

    // 根据常见比例返回合适的像素尺寸
    // 1:1 → 1024×1024
    // 3:4 → 768×1024
    // 9:16 → 720×1280
    // ...
  }

  return null;
}
```

### 2. 修改图片生成服务

**文件**: `apps/server/src/ai-generation/image-generation.service.ts`

将硬编码的尺寸改为使用 `promptResult` 中解析出的尺寸：

```typescript
// 修改前
const generationRequest: AIGenerationRequest = {
  // ...
  width: 512,
  height: 512,
  // ...
};

// 修改后
const generationRequest: AIGenerationRequest = {
  // ...
  width: promptResult.width || 512,   // 使用解析出的宽度，默认512
  height: promptResult.height || 512, // 使用解析出的高度，默认512
  // ...
};
```

并添加日志输出：

```typescript
console.log(`📐 图片尺寸: ${generationRequest.width} × ${generationRequest.height}`);
```

## 功能特性

### 支持的SIZE标签格式

| 标签示例 | 解析结果 | 说明 |
|---------|---------|------|
| 720×960 | 720×960 | 直接使用像素值 |
| 768×1024 | 768×1024 | 直接使用像素值 |
| 960×1280 | 960×1280 | 直接使用像素值 |
| 1080×1440（高清） | 1080×1440 | 忽略括号内容 |
| 1080×1920 全屏 | 1080×1920 | 忽略后缀 |
| 1:1 正方形 | 1024×1024 | 转换为常用尺寸 |
| 3:4 竖版（推荐） | 768×1024 | 转换为常用尺寸 |
| 4:3 横版 | 1024×768 | 转换为常用尺寸 |
| 9:16 竖屏 | 720×1280 | 转换为常用尺寸 |

### 默认行为

- **未选择SIZE标签**: 使用默认尺寸 512×512
- **无法解析SIZE标签**: 使用默认尺寸 512×512
- **选择多个SIZE标签**: 使用第一个检测到的SIZE标签

### 日志输出

生成图片时会输出详细的尺寸信息：

```
📐 检测到SIZE标签: 1080×1440（高清）
   ✅ 解析出尺寸: 1080 × 1440

🚀 开始调用 AI 生成图片...
📝 提示词: cute style photo, person wearing fashionable sneakers, ...
🎨 模型: nanobanana
📐 图片尺寸: 1080 × 1440
🔢 生成数量: 1
```

如果未选择SIZE标签：

```
⚠️  未选择SIZE标签，使用默认尺寸: 512 × 512

🚀 开始调用 AI 生成图片...
📝 提示词: ...
📐 图片尺寸: 512 × 512
```

## 测试步骤

### 1. 测试像素格式标签

1. 访问 http://localhost:3000/generate
2. 选择SIZE标签：**"1080×1440（高清）"**
3. 选择其他标签（场景、风格等）
4. 点击"生成图片"
5. **预期结果**: 生成的图片尺寸为 1080×1440

### 2. 测试比例格式标签

1. 访问 http://localhost:3000/generate
2. 选择SIZE标签：**"3:4 竖版（推荐）"**
3. 选择其他标签
4. 点击"生成图片"
5. **预期结果**: 生成的图片尺寸为 768×1024

### 3. 测试不同尺寸

测试所有9个SIZE标签，确认都能生成对应尺寸的图片：

- [x] 1:1 正方形 → 1024×1024
- [x] 3:4 竖版（推荐）→ 768×1024
- [x] 4:3 横版 → 1024×768
- [x] 720×960 → 720×960
- [x] 768×1024 → 768×1024
- [x] 960×1280 → 960×1280
- [x] 1080×1440（高清）→ 1080×1440
- [x] 9:16 竖屏 → 720×1280
- [x] 1080×1920 全屏 → 1080×1920

### 4. 检查后端日志

生成图片时，检查后端控制台日志：

```bash
# 查看是否正确检测和解析SIZE标签
📐 检测到SIZE标签: 1080×1440（高清）
   ✅ 解析出尺寸: 1080 × 1440

# 查看是否使用了正确的尺寸
📐 图片尺寸: 1080 × 1440
```

## 相关文件

### 修改的文件
- `apps/server/src/ai-generation/prompt-builder.service.ts` - 添加SIZE标签解析逻辑
- `apps/server/src/ai-generation/image-generation.service.ts` - 使用解析出的尺寸

### SIZE标签定义
- `apps/server/src/tags/tags.service.ts` - 第205-214行
- `scripts/fix-size-tags.ts` - 标签修复脚本

## 技术细节

### 尺寸解析优先级

1. **像素格式优先**: `720×960` 这种明确的像素值优先使用
2. **比例格式转换**: `3:4` 这种比例会转换为常用的像素尺寸
3. **默认兜底**: 无法解析时使用 512×512

### 正则表达式

**像素格式匹配**:
```typescript
/(\d+)\s*[×x]\s*(\d+)/
// 匹配: "720×960", "720x960", "720 × 960"
```

**比例格式匹配**:
```typescript
/(\d+)\s*:\s*(\d+)/
// 匹配: "3:4", "3 : 4", "9:16"
```

### 比例到像素的转换规则

| 比例 | 转换像素 | 说明 |
|-----|---------|------|
| 1:1 | 1024×1024 | 正方形，适合社交媒体头像 |
| 3:4 | 768×1024 | 小红书推荐比例 |
| 4:3 | 1024×768 | 传统横版比例 |
| 9:16 | 720×1280 | 竖屏全屏比例 |
| 16:9 | 1280×720 | 横屏全屏比例 |
| 其他 | widthRatio×256, heightRatio×256 | 通用计算规则 |

## 注意事项

1. **AI模型限制**:
   - 不同AI模型对尺寸有不同的限制
   - 部分模型可能不支持任意尺寸
   - 过大的尺寸可能导致生成失败或超时

2. **性能影响**:
   - 更大的尺寸需要更多计算资源
   - 生成时间会相应增加
   - 建议在测试时先使用较小尺寸

3. **SIZE标签互斥**:
   - 同时选择多个SIZE标签时，只使用第一个
   - 建议在前端限制只能选择一个SIZE标签

## 后续优化建议

1. **前端限制**: 在前端UI中限制SIZE标签只能单选
2. **尺寸验证**: 添加尺寸范围验证（如最小512，最大2048）
3. **模型适配**: 根据不同AI模型自动调整支持的尺寸范围
4. **预设尺寸**: 为不同平台提供预设尺寸（小红书、抖音、微博等）
5. **尺寸提示**: 在前端显示每个SIZE标签对应的实际像素尺寸

---

✅ **SIZE标签尺寸控制功能已修复！**

现在AI生图会严格按照选择的SIZE标签生成对应尺寸的图片。
