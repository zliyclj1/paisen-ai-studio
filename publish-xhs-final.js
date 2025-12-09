const fs = require('fs');

/**
 * 发布内容到小红书的最终脚本
 */

async function main() {
  // 读取准备好的数据
  const data = JSON.parse(fs.readFileSync('/tmp/xhs-publish-data.json', 'utf8'));

  console.log('\n📱 准备发布到小红书...\n');
  console.log('标题:', data.title);
  console.log('内容长度:', data.content.length, '字');
  console.log('图片数量:', data.images.length);
  console.log('标签:', data.tags.join(', '));
  console.log('\n图片大小:', Math.round(data.images[0].length / 1024), 'KB (base64)');

  console.log('\n✅ 数据已准备完成！');
  console.log('\n📋 发布参数:');
  console.log(JSON.stringify({
    title: data.title,
    content: data.content.substring(0, 100) + '...',
    images: ['[base64 image ' + Math.round(data.images[0].length / 1024) + 'KB]'],
    tags: data.tags
  }, null, 2));

  console.log('\n💡 下一步：使用小红书MCP工具发布');
  console.log('   完整数据已保存在: /tmp/xhs-publish-data.json');
}

main().catch(console.error);
