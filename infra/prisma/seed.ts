import { PrismaClient, TagType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// V5.0 初始标签数据
const initialTags = [
  // 视角标签 (ANGLE)
  { label: '正面', type: TagType.ANGLE, promptEn: 'front view', weight: 1.0, sortOrder: 1 },
  { label: '侧面', type: TagType.ANGLE, promptEn: 'side view', weight: 1.0, sortOrder: 2 },
  { label: '背面', type: TagType.ANGLE, promptEn: 'back view', weight: 1.0, sortOrder: 3 },
  { label: '俯视', type: TagType.ANGLE, promptEn: 'top view', weight: 1.0, sortOrder: 4 },
  { label: '特写', type: TagType.ANGLE, promptEn: 'close-up shot', weight: 1.0, sortOrder: 5 },
  { label: '全身', type: TagType.ANGLE, promptEn: 'full body shot', weight: 1.0, sortOrder: 6 },
  { label: '半身', type: TagType.ANGLE, promptEn: 'half body shot', weight: 1.0, sortOrder: 7 },
  { label: '坐姿', type: TagType.ANGLE, promptEn: 'sitting pose', weight: 1.0, sortOrder: 8 },
  { label: '站姿', type: TagType.ANGLE, promptEn: 'standing pose', weight: 1.0, sortOrder: 9 },
  { label: '跑步姿态', type: TagType.ANGLE, promptEn: 'running pose', weight: 1.0, sortOrder: 10 },

  // 场景标签 (SCENE)
  { label: '街头', type: TagType.SCENE, promptEn: 'urban street', weight: 1.0, sortOrder: 11 },
  { label: '咖啡厅', type: TagType.SCENE, promptEn: 'cafe', weight: 1.0, sortOrder: 12 },
  { label: '公园', type: TagType.SCENE, promptEn: 'park', weight: 1.0, sortOrder: 13 },
  { label: '海滩', type: TagType.SCENE, promptEn: 'beach', weight: 1.0, sortOrder: 14 },
  { label: '健身房', type: TagType.SCENE, promptEn: 'gym', weight: 1.0, sortOrder: 15 },
  { label: '篮球场', type: TagType.SCENE, promptEn: 'basketball court', weight: 1.0, sortOrder: 16 },
  { label: '跑道', type: TagType.SCENE, promptEn: 'running track', weight: 1.0, sortOrder: 17 },
  { label: '室内简约背景', type: TagType.SCENE, promptEn: 'minimal indoor background', weight: 1.0, sortOrder: 18 },
  { label: '楼梯', type: TagType.SCENE, promptEn: 'stairs', weight: 1.0, sortOrder: 19 },
  { label: '都市天台', type: TagType.SCENE, promptEn: 'urban rooftop', weight: 1.0, sortOrder: 20 },
  { label: '森林小径', type: TagType.SCENE, promptEn: 'forest path', weight: 1.0, sortOrder: 21 },
  { label: '商业街', type: TagType.SCENE, promptEn: 'shopping street', weight: 1.0, sortOrder: 22 },
  { label: '滑板公园', type: TagType.SCENE, promptEn: 'skate park', weight: 1.0, sortOrder: 23 },
  { label: '涂鸦墙', type: TagType.SCENE, promptEn: 'graffiti wall', weight: 1.0, sortOrder: 24 },
  { label: '极简工作室', type: TagType.SCENE, promptEn: 'minimal studio', weight: 1.0, sortOrder: 25 },

  // 季节标签 (SEASON)
  { label: '春季', type: TagType.SEASON, promptEn: 'spring season', weight: 1.0, sortOrder: 26 },
  { label: '夏季', type: TagType.SEASON, promptEn: 'summer season', weight: 1.0, sortOrder: 27 },
  { label: '秋季', type: TagType.SEASON, promptEn: 'autumn season', weight: 1.0, sortOrder: 28 },
  { label: '冬季', type: TagType.SEASON, promptEn: 'winter season', weight: 1.0, sortOrder: 29 },
  { label: '樱花季', type: TagType.SEASON, promptEn: 'cherry blossom season', weight: 1.0, sortOrder: 30 },
  { label: '雪景', type: TagType.SEASON, promptEn: 'snowy scene', weight: 1.0, sortOrder: 31 },
  { label: '阳光明媚', type: TagType.SEASON, promptEn: 'sunny bright day', weight: 1.0, sortOrder: 32 },
  { label: '多云', type: TagType.SEASON, promptEn: 'cloudy day', weight: 1.0, sortOrder: 33 },
  { label: '黄昏', type: TagType.SEASON, promptEn: 'golden hour sunset', weight: 1.0, sortOrder: 34 },
  { label: '傍晚', type: TagType.SEASON, promptEn: 'evening', weight: 1.0, sortOrder: 35 },

  // 配饰标签 (ACCESSORY)
  { label: '背包', type: TagType.ACCESSORY, promptEn: 'backpack', weight: 1.0, sortOrder: 36 },
  { label: '帽子', type: TagType.ACCESSORY, promptEn: 'hat', weight: 1.0, sortOrder: 37 },
  { label: '墨镜', type: TagType.ACCESSORY, promptEn: 'sunglasses', weight: 1.0, sortOrder: 38 },
  { label: '手表', type: TagType.ACCESSORY, promptEn: 'watch', weight: 1.0, sortOrder: 39 },
  { label: '耳机', type: TagType.ACCESSORY, promptEn: 'headphones', weight: 1.0, sortOrder: 40 },
  { label: '手机', type: TagType.ACCESSORY, promptEn: 'smartphone', weight: 1.0, sortOrder: 41 },
  { label: '咖啡杯', type: TagType.ACCESSORY, promptEn: 'coffee cup', weight: 1.0, sortOrder: 42 },
  { label: '篮球', type: TagType.ACCESSORY, promptEn: 'basketball', weight: 1.0, sortOrder: 43 },
  { label: '滑板', type: TagType.ACCESSORY, promptEn: 'skateboard', weight: 1.0, sortOrder: 44 },
  { label: '健身包', type: TagType.ACCESSORY, promptEn: 'gym bag', weight: 1.0, sortOrder: 45 },
  { label: '围巾', type: TagType.ACCESSORY, promptEn: 'scarf', weight: 1.0, sortOrder: 46 },
  { label: '手套', type: TagType.ACCESSORY, promptEn: 'gloves', weight: 1.0, sortOrder: 47 },

  // 审美标签 (AESTHETIC)
  { label: '日系清新', type: TagType.AESTHETIC, promptEn: 'Japanese fresh style', weight: 1.0, sortOrder: 48 },
  { label: '韩系简约', type: TagType.AESTHETIC, promptEn: 'Korean minimal style', weight: 1.0, sortOrder: 49 },
  { label: '复古', type: TagType.AESTHETIC, promptEn: 'vintage retro', weight: 1.0, sortOrder: 50 },
  { label: '运动风', type: TagType.AESTHETIC, promptEn: 'sporty athletic', weight: 1.0, sortOrder: 51 },
  { label: '街头潮流', type: TagType.AESTHETIC, promptEn: 'streetwear fashion', weight: 1.0, sortOrder: 52 },
  { label: '学院风', type: TagType.AESTHETIC, promptEn: 'preppy college style', weight: 1.0, sortOrder: 53 },
  { label: '极简主义', type: TagType.AESTHETIC, promptEn: 'minimalist', weight: 1.0, sortOrder: 54 },
  { label: '温柔淑女', type: TagType.AESTHETIC, promptEn: 'soft feminine', weight: 1.0, sortOrder: 55 },
  { label: '酷帅', type: TagType.AESTHETIC, promptEn: 'cool edgy', weight: 1.0, sortOrder: 56 },
  { label: '可爱', type: TagType.AESTHETIC, promptEn: 'cute kawaii', weight: 1.0, sortOrder: 57 },
  { label: '高级感', type: TagType.AESTHETIC, promptEn: 'luxury premium', weight: 1.0, sortOrder: 58 },
  { label: '清爽', type: TagType.AESTHETIC, promptEn: 'fresh clean', weight: 1.0, sortOrder: 59 },
  { label: '温暖', type: TagType.AESTHETIC, promptEn: 'warm cozy', weight: 1.0, sortOrder: 60 },
  { label: '高饱和度', type: TagType.AESTHETIC, promptEn: 'vibrant saturated colors', weight: 1.0, sortOrder: 61 },
  { label: '莫兰迪色调', type: TagType.AESTHETIC, promptEn: 'muted pastel tones', weight: 1.0, sortOrder: 62 },

  // 模特特征标签 (MODEL)
  { label: '女性', type: TagType.MODEL, promptEn: 'female model', weight: 1.0, sortOrder: 63 },
  { label: '男性', type: TagType.MODEL, promptEn: 'male model', weight: 1.0, sortOrder: 64 },
  { label: '年轻', type: TagType.MODEL, promptEn: 'young person', weight: 1.0, sortOrder: 65 },
  { label: '成熟', type: TagType.MODEL, promptEn: 'mature person', weight: 1.0, sortOrder: 66 },
  { label: '亚洲面孔', type: TagType.MODEL, promptEn: 'Asian facial features', weight: 1.0, sortOrder: 67 },
  { label: '欧美面孔', type: TagType.MODEL, promptEn: 'Western facial features', weight: 1.0, sortOrder: 68 },
  { label: '运动体型', type: TagType.MODEL, promptEn: 'athletic body type', weight: 1.0, sortOrder: 69 },
  { label: '纤瘦体型', type: TagType.MODEL, promptEn: 'slim body type', weight: 1.0, sortOrder: 70 },
  { label: '长发', type: TagType.MODEL, promptEn: 'long hair', weight: 1.0, sortOrder: 71 },
  { label: '短发', type: TagType.MODEL, promptEn: 'short hair', weight: 1.0, sortOrder: 72 },
  { label: '马尾辫', type: TagType.MODEL, promptEn: 'ponytail', weight: 1.0, sortOrder: 73 },
  { label: '微笑', type: TagType.MODEL, promptEn: 'smiling', weight: 1.0, sortOrder: 74 },
  { label: '酷表情', type: TagType.MODEL, promptEn: 'cool expression', weight: 1.0, sortOrder: 75 },
  { label: '阳光活力', type: TagType.MODEL, promptEn: 'energetic cheerful', weight: 1.0, sortOrder: 76 },
];

async function main() {
  console.log('🌱 开始数据库种子数据填充...\n');

  // 创建管理员用户
  const adminPassword = await bcrypt.hash('Password123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: adminPassword,
      name: '管理员',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log('✅ 管理员账户已创建:');
  console.log('   邮箱: admin@example.com');
  console.log('   密码: Password123');
  console.log('   ID:', admin.id);

  // 创建测试用户
  const userPassword = await bcrypt.hash('User123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      password: userPassword,
      name: '测试用户',
      role: 'USER',
      status: 'ACTIVE',
    },
  });

  console.log('✅ 测试用户已创建:');
  console.log('   邮箱: user@example.com');
  console.log('   密码: User123');
  console.log('   ID:', user.id);

  // V5.0: 导入初始标签
  console.log('\n📋 开始导入初始标签...');

  const tagResults = await prisma.tag.createMany({
    data: initialTags.map(tag => ({
      ...tag,
      enabled: true,
    })),
    skipDuplicates: true,
  });

  console.log(`✅ 成功导入 ${tagResults.count} 个初始标签`);

  // 显示标签统计
  const tagStats = await prisma.tag.groupBy({
    by: ['type'],
    _count: true,
  });

  console.log('\n标签统计:');
  tagStats.forEach(stat => {
    const typeNames: Record<string, string> = {
      ANGLE: '视角',
      SCENE: '场景',
      SEASON: '季节',
      ACCESSORY: '配饰',
      AESTHETIC: '审美',
      MODEL: '模特特征',
      OTHER: '其他',
    };
    console.log(`  ${typeNames[stat.type] || stat.type}: ${stat._count} 个`);
  });

  console.log('\n🎉 数据库种子数据填充完成！');
}

main()
  .catch((e) => {
    console.error('❌ 种子数据填充失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
