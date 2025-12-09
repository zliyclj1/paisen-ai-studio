# 小红书内容生成和发布指南

## 功能概述

你的应用已经集成了完整的小红书内容生成功能,可以:
1. 分析生成的鞋类图片
2. 自动生成小红书标题、文案和热门话题标签
3. 一键复制内容到剪贴板,方便发布

## 使用流程

### 第一步:生成图片
1. 访问 http://localhost:3000/generate
2. 输入想要的鞋子描述(比如:"一双白色运动鞋搭配樱花街景")
3. 点击"生成图片"

### 第二步:生成小红书内容
1. 访问 http://localhost:3000/xiaohongshu
2. 从图库中选择刚生成的图片(点击图片会有蓝色边框和✓标记)
3. 点击"生成小红书内容"按钮
4. 等待AI分析图片并生成内容(通常需要5-10秒)

### 第三步:查看生成的内容

系统会自动生成:
- **吸引人的标题**(带emoji,如:🌸春季必备！舒适又百搭的白色运动鞋👟)
- **种草文案**(150-250字,包含产品描述、使用场景、搭配建议)
- **热门话题标签**(8个相关标签,如:#运动鞋穿搭 #春季穿搭 #时尚博主)
- **图片分析**(鞋子类型、颜色、场景、氛围等)

### 第四步:发布到小红书

#### 方法一:手动复制发布(推荐)
1. 在内容生成页面,点击"📋 复制全部内容"按钮
2. 打开小红书APP或网页版(https://www.xiaohongshu.com)
3. 点击发布笔记
4. 上传图片(下载 http://localhost:3001/uploads/generated/xxx.png)
5. 粘贴刚复制的内容
6. 发布!

#### 方法二:使用辅助脚本
```bash
# 在项目根目录运行
cd /Users/wuzhengle/paisen-ai-studio

# 指定图片路径生成发布数据
node publish-to-xhs.js uploads/generated/xxx.png

# 这会生成 /tmp/xhs-publish-data.json文件
# 包含完整的发布内容和base64编码的图片
```

## 技术细节

### 使用的AI模型
- **图片识别**: Moonshot AI (Kimi) - `moonshot-v1-8k-vision-preview`
- **文案生成**: Moonshot AI (Kimi) - `moonshot-v1-8k`
- **热门话题**: 基于图片分析智能生成

### API配置
在 `apps/server/.env` 中配置:
```env
# Moonshot AI API Key
MOONSHOT_API_KEY=sk-BJOC56z6RJSPSIyaDiUThnUrc7CbMjxFhH1v8CvStUNwW5BU
```

### 文件位置
- **前端页面**: `apps/web/src/app/xiaohongshu/page.tsx`
- **后端服务**: `apps/server/src/xiaohongshu/xiaohongshu.service.ts`
- **图片分析**: `apps/server/src/ai-providers/vision-analyzer.ts`
- **AI客户端**: `apps/server/src/ai-providers/moonshot-client.ts`

## 常见问题

### Q: 为什么生成失败?
A: 检查以下几点:
1. 确保后端服务正在运行(`pnpm dev`)
2. 确认MOONSHOT_API_KEY已正确配置
3. 查看服务器日志,确认API调用成功

### Q: 生成的内容可以编辑吗?
A: 可以!复制到剪贴板后,你可以在小红书编辑器中自由修改文案和标签

### Q: 一键发布功能为什么不能直接发布?
A: 小红书MCP工具需要特定的图片格式和登录状态。目前最可靠的方式是手动复制内容后在小红书平台发布。

### Q: 可以批量生成吗?
A: 可以!后端已经提供了批量生成API:
```javascript
POST /api/xiaohongshu/batch-generate
{
  "imageIds": ["id1", "id2", "id3"]
}
```

## 下一步优化

可以考虑的功能:
- [ ] 支持自定义文案风格(活泼/专业/文艺)
- [ ] 记录发布历史
- [ ] 内容效果分析
- [ ] 多图拼接功能
- [ ] 封面图自动生成

## 联系支持

如有问题,请查看:
- Moonshot AI文档: https://platform.moonshot.cn/docs
- 小红书MCP项目: https://github.com/xpzouying/xiaohongshu-mcp

---

**享受你的智能小红书内容创作之旅!** 🎉
