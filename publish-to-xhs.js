const fs = require('fs');
const path = require('path');

/**
 * 发布图片到小红书的辅助脚本
 * 使用方法：node publish-to-xhs.js <图片路径>
 */

async function main() {
  const imagePath = process.argv[2];

  if (!imagePath) {
    console.error('请提供图片路径！');
    console.error('使用方法: node publish-to-xhs.js /path/to/image.png');
    process.exit(1);
  }

  if (!fs.existsSync(imagePath)) {
    console.error('图片文件不存在:', imagePath);
    process.exit(1);
  }

  console.log('📸 读取图片:', imagePath);

  // 读取图片并转换为 base64
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = imageBuffer.toString('base64');
  const mimeType = imagePath.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const dataUrl = `data:${mimeType};base64,${base64Image}`;

  console.log('✅ 图片已转换为 base64 (大小:', Math.round(base64Image.length / 1024), 'KB)');

  // 准备发布数据
  const publishData = {
    title: '🌸春日出游必备！超百搭小白鞋',
    content: `姐妹们！今天给大家分享一双我最近超爱的小白鞋👟

这双鞋真的太太太好穿了！简约的设计搭配任何风格都不会出错，不管是运动休闲风还是通勤装，都能完美hold住✨

重点是脚感超级舒服，走一整天都不累脚！而且鞋底防滑设计特别贴心，下雨天也不用担心~

春天就要来了，赶紧入手一双小白鞋，开启元气满满的春日穿搭吧💪

你们喜欢这种简约风的鞋子吗？评论区告诉我！👇`,
    images: [dataUrl],
    tags: ['运动鞋穿搭', '春季穿搭', '小白鞋', '时尚博主', '好物分享', 'OOTD']
  };

  // 保存到临时文件供后续使用
  const tempFile = '/tmp/xhs-publish-data.json';
  fs.writeFileSync(tempFile, JSON.stringify(publishData, null, 2));

  console.log('\n📋 发布数据已准备好！');
  console.log('   标题:', publishData.title);
  console.log('   内容长度:', publishData.content.length, '字');
  console.log('   标签:', publishData.tags.join(', '));
  console.log('\n💾 数据已保存到:', tempFile);
  console.log('\n📱 下一步：');
  console.log('   1. 在浏览器中登录小红书 (https://www.xiaohongshu.com)');
  console.log('   2. 使用小红书 MCP 工具发布内容');
  console.log('   3. 数据格式: JSON.parse(fs.readFileSync("/tmp/xhs-publish-data.json", "utf8"))');

  return publishData;
}

main().catch(console.error);
