const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixImagePaths() {
  console.log('开始修复图片路径...');

  // 获取所有图片
  const images = await prisma.image.findMany();

  console.log(`找到 ${images.length} 张图片`);

  let fixed = 0;
  for (const image of images) {
    const uploadsIndex = image.originalPath.indexOf('/uploads/');

    if (uploadsIndex >= 0) {
      // 需要修复
      const newPath = image.originalPath.substring(uploadsIndex);

      if (newPath !== image.originalPath) {
        await prisma.image.update({
          where: { id: image.id },
          data: { originalPath: newPath },
        });

        console.log(`修复: ${image.id}`);
        console.log(`  旧: ${image.originalPath}`);
        console.log(`  新: ${newPath}`);
        fixed++;
      }
    } else if (image.originalPath.startsWith('/uploads/')) {
      // 已经是正确格式，跳过
      console.log(`跳过(已正确): ${image.id}`);
    } else {
      console.log(`警告: 未知格式: ${image.originalPath}`);
    }
  }

  console.log(`\n修复完成！共修复 ${fixed} 张图片`);
}

fixImagePaths()
  .then(() => {
    console.log('脚本执行成功');
    process.exit(0);
  })
  .catch((error) => {
    console.error('脚本执行失败:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
