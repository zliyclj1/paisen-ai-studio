import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function resetAdmin() {
  try {
    const email = 'admin@example.com';
    const password = 'Password123';
    const hashedPassword = await bcrypt.hash(password, 10);

    // 查找现有用户
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      // 更新现有用户的密码
      await prisma.user.update({
        where: { email },
        data: { password: hashedPassword },
      });
      console.log('✅ 管理员密码已重置');
      console.log(`📧 Email: ${email}`);
      console.log(`🔑 Password: ${password}`);
    } else {
      // 创建新的管理员用户
      await prisma.user.create({
        data: {
          email,
          name: 'Admin',
          password: hashedPassword,
          role: 'ADMIN',
        },
      });
      console.log('✅ 管理员账户已创建');
      console.log(`📧 Email: ${email}`);
      console.log(`🔑 Password: ${password}`);
    }

    // 显示数据库中的所有用户
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    console.log('\n📊 数据库中的所有用户:');
    console.table(allUsers);
  } catch (error) {
    console.error('❌ 错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

resetAdmin();
