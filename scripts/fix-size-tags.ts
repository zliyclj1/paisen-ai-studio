import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 检查数据库中的SIZE标签...');

  // 查询SIZE类型的标签
  const sizeTags = await prisma.tag.findMany({
    where: {
      type: 'SIZE',
    },
    orderBy: {
      sortOrder: 'asc',
    },
  });

  console.log(`\n📊 当前数据库中有 ${sizeTags.length} 个SIZE标签`);

  if (sizeTags.length > 0) {
    console.log('\n标签列表:');
    sizeTags.forEach((tag, index) => {
      console.log(`  ${index + 1}. ${tag.label} - ${tag.promptEn}`);
    });
  }

  // 如果没有SIZE标签，或者数量不对，重新创建
  if (sizeTags.length === 0) {
    console.log('\n⚠️ 没有找到SIZE标签，正在创建默认SIZE标签...');

    const sizeTags = [
      { label: '1:1 正方形', promptEn: '1:1 aspect ratio', sortOrder: 1 },
      { label: '3:4 竖版（推荐）', promptEn: '3:4 aspect ratio vertical', sortOrder: 2, weight: 1.2 },
      { label: '4:3 横版', promptEn: '4:3 aspect ratio horizontal', sortOrder: 3 },
      { label: '720×960', promptEn: '720x960 resolution', sortOrder: 4 },
      { label: '768×1024', promptEn: '768x1024 resolution', sortOrder: 5 },
      { label: '960×1280', promptEn: '960x1280 resolution', sortOrder: 6 },
      { label: '1080×1440（高清）', promptEn: '1080x1440 resolution high quality', sortOrder: 7, weight: 1.1 },
      { label: '9:16 竖屏', promptEn: '9:16 aspect ratio portrait', sortOrder: 8 },
      { label: '1080×1920 全屏', promptEn: '1080x1920 resolution full screen', sortOrder: 9 },
    ];

    for (const tag of sizeTags) {
      await prisma.tag.create({
        data: {
          label: tag.label,
          type: 'SIZE',
          promptEn: tag.promptEn,
          weight: tag.weight || 1.0,
          enabled: true,
          sortOrder: tag.sortOrder,
        },
      });
      console.log(`  ✅ 创建标签: ${tag.label}`);
    }

    console.log('\n✅ SIZE标签创建完成！');
  } else if (sizeTags.length < 9) {
    console.log('\n⚠️ SIZE标签数量不足（应该有9个），正在补充缺失的标签...');

    const allSizeTags = [
      { label: '1:1 正方形', promptEn: '1:1 aspect ratio', sortOrder: 1 },
      { label: '3:4 竖版（推荐）', promptEn: '3:4 aspect ratio vertical', sortOrder: 2, weight: 1.2 },
      { label: '4:3 横版', promptEn: '4:3 aspect ratio horizontal', sortOrder: 3 },
      { label: '720×960', promptEn: '720x960 resolution', sortOrder: 4 },
      { label: '768×1024', promptEn: '768x1024 resolution', sortOrder: 5 },
      { label: '960×1280', promptEn: '960x1280 resolution', sortOrder: 6 },
      { label: '1080×1440（高清）', promptEn: '1080x1440 resolution high quality', sortOrder: 7, weight: 1.1 },
      { label: '9:16 竖屏', promptEn: '9:16 aspect ratio portrait', sortOrder: 8 },
      { label: '1080×1920 全屏', promptEn: '1080x1920 resolution full screen', sortOrder: 9 },
    ];

    for (const tag of allSizeTags) {
      const existing = await prisma.tag.findFirst({
        where: {
          label: tag.label,
          type: 'SIZE',
        },
      });

      if (!existing) {
        await prisma.tag.create({
          data: {
            label: tag.label,
            type: 'SIZE',
            promptEn: tag.promptEn,
            weight: tag.weight || 1.0,
            enabled: true,
            sortOrder: tag.sortOrder,
          },
        });
        console.log(`  ✅ 创建缺失的标签: ${tag.label}`);
      }
    }

    console.log('\n✅ 缺失标签补充完成！');
  } else {
    console.log('\n✅ SIZE标签完整，无需修复！');
  }

  // 再次查询并显示
  const finalTags = await prisma.tag.findMany({
    where: {
      type: 'SIZE',
    },
    orderBy: {
      sortOrder: 'asc',
    },
  });

  console.log(`\n📊 最终SIZE标签数量: ${finalTags.length}`);
  console.log('\n最终标签列表:');
  finalTags.forEach((tag, index) => {
    console.log(`  ${index + 1}. ${tag.label} - ${tag.promptEn} (权重: ${tag.weight})`);
  });
}

main()
  .catch((e) => {
    console.error('❌ 错误:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
