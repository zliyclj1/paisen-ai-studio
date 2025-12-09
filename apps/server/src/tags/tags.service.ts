import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TagType } from '@prisma/client';

export interface CreateTagDto {
  label: string;
  type: TagType;
  promptEn: string;
  weight?: number;
  enabled?: boolean;
  sortOrder?: number;
  imageUrl?: string;
}

export interface UpdateTagDto {
  label?: string;
  type?: TagType;
  promptEn?: string;
  weight?: number;
  enabled?: boolean;
  sortOrder?: number;
  imageUrl?: string;
}

@Injectable()
export class TagsService {
  constructor(private prisma: PrismaService) {}

  /**
   * 获取所有标签
   */
  async findAll(filters?: {
    type?: TagType;
    enabled?: boolean;
  }) {
    return this.prisma.tag.findMany({
      where: {
        ...(filters?.type && { type: filters.type }),
        ...(filters?.enabled !== undefined && { enabled: filters.enabled }),
      },
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    });
  }

  /**
   * 获取已启用的标签（按类型分组）
   */
  async findEnabledGrouped() {
    const tags = await this.prisma.tag.findMany({
      where: { enabled: true },
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    // 按类型分组
    const grouped: Record<TagType, typeof tags> = {} as any;
    tags.forEach(tag => {
      if (!grouped[tag.type]) {
        grouped[tag.type] = [];
      }
      grouped[tag.type].push(tag);
    });

    return grouped;
  }

  /**
   * 根据ID获取标签
   */
  async findOne(id: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
    });

    if (!tag) {
      throw new Error('标签不存在');
    }

    return tag;
  }

  /**
   * 创建标签
   */
  async create(dto: CreateTagDto) {
    console.log('📝 创建标签:', dto);

    return this.prisma.tag.create({
      data: {
        label: dto.label,
        type: dto.type,
        promptEn: dto.promptEn,
        weight: dto.weight ?? 1.0,
        enabled: dto.enabled ?? true,
        sortOrder: dto.sortOrder ?? 0,
        imageUrl: dto.imageUrl,
      },
    });
  }

  /**
   * 更新标签
   */
  async update(id: string, dto: UpdateTagDto) {
    console.log('✏️ 更新标签:', id, dto);

    // 检查标签是否存在
    await this.findOne(id);

    return this.prisma.tag.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * 删除标签
   */
  async remove(id: string) {
    console.log('🗑️ 删除标签:', id);

    // 检查标签是否存在
    await this.findOne(id);

    return this.prisma.tag.delete({
      where: { id },
    });
  }

  /**
   * 批量删除标签
   */
  async removeMany(ids: string[]) {
    console.log('🗑️ 批量删除标签:', ids);

    return this.prisma.tag.deleteMany({
      where: {
        id: { in: ids },
      },
    });
  }

  /**
   * 切换标签启用状态
   */
  async toggleEnabled(id: string) {
    const tag = await this.findOne(id);

    return this.prisma.tag.update({
      where: { id },
      data: {
        enabled: !tag.enabled,
      },
    });
  }

  /**
   * 批量创建默认标签
   */
  async createDefaults() {
    const defaultTags: CreateTagDto[] = [
      // 视角类
      { label: '侧面视角', type: 'ANGLE', promptEn: 'side view', sortOrder: 1 },
      { label: '正面视角', type: 'ANGLE', promptEn: 'front view', sortOrder: 2 },
      { label: '特写镜头', type: 'ANGLE', promptEn: 'close-up shot', sortOrder: 3 },
      { label: '全身照', type: 'ANGLE', promptEn: 'full body shot', sortOrder: 4 },

      // 场景类
      { label: '城市街头', type: 'SCENE', promptEn: 'urban street', sortOrder: 1 },
      { label: '咖啡厅', type: 'SCENE', promptEn: 'coffee shop', sortOrder: 2 },
      { label: '公园', type: 'SCENE', promptEn: 'park', sortOrder: 3 },
      { label: '海边', type: 'SCENE', promptEn: 'beach', sortOrder: 4 },
      { label: '樱花街道', type: 'SCENE', promptEn: 'cherry blossom street', sortOrder: 5 },

      // 季节类
      { label: '春季', type: 'SEASON', promptEn: 'spring', sortOrder: 1 },
      { label: '夏季', type: 'SEASON', promptEn: 'summer', sortOrder: 2 },
      { label: '秋季', type: 'SEASON', promptEn: 'autumn', sortOrder: 3 },
      { label: '冬季', type: 'SEASON', promptEn: 'winter', sortOrder: 4 },

      // 配饰类
      { label: '帆布袋', type: 'ACCESSORY', promptEn: 'canvas bag', sortOrder: 1 },
      { label: '围巾', type: 'ACCESSORY', promptEn: 'scarf', sortOrder: 2 },
      { label: '帽子', type: 'ACCESSORY', promptEn: 'hat', sortOrder: 3 },
      { label: '太阳镜', type: 'ACCESSORY', promptEn: 'sunglasses', sortOrder: 4 },

      // 审美类
      { label: '日系', type: 'AESTHETIC', promptEn: 'Japanese style', sortOrder: 1 },
      { label: '韩系', type: 'AESTHETIC', promptEn: 'Korean style', sortOrder: 2 },
      { label: '复古', type: 'AESTHETIC', promptEn: 'vintage', sortOrder: 3 },
      { label: '简约', type: 'AESTHETIC', promptEn: 'minimalist', sortOrder: 4 },
      { label: '街头', type: 'AESTHETIC', promptEn: 'street style', sortOrder: 5 },

      // 模特特征
      { label: '亚洲女性', type: 'MODEL', promptEn: 'Asian female', sortOrder: 1 },
      { label: '长发', type: 'MODEL', promptEn: 'long hair', sortOrder: 2 },
      { label: '短发', type: 'MODEL', promptEn: 'short hair', sortOrder: 3 },
      { label: '马尾', type: 'MODEL', promptEn: 'ponytail', sortOrder: 4 },

      // 图片尺寸（小红书推荐）
      { label: '1:1 正方形', type: 'SIZE', promptEn: '1:1 aspect ratio', sortOrder: 1 },
      { label: '3:4 竖版（推荐）', type: 'SIZE', promptEn: '3:4 aspect ratio vertical', sortOrder: 2, weight: 1.2 },
      { label: '4:3 横版', type: 'SIZE', promptEn: '4:3 aspect ratio horizontal', sortOrder: 3 },
      { label: '720×960', type: 'SIZE', promptEn: '720x960 resolution', sortOrder: 4 },
      { label: '768×1024', type: 'SIZE', promptEn: '768x1024 resolution', sortOrder: 5 },
      { label: '960×1280', type: 'SIZE', promptEn: '960x1280 resolution', sortOrder: 6 },
      { label: '1080×1440（高清）', type: 'SIZE', promptEn: '1080x1440 resolution high quality', sortOrder: 7, weight: 1.1 },
      { label: '9:16 竖屏', type: 'SIZE', promptEn: '9:16 aspect ratio portrait', sortOrder: 8 },
      { label: '1080×1920 全屏', type: 'SIZE', promptEn: '1080x1920 resolution full screen', sortOrder: 9 },
    ];

    console.log('🌱 创建默认标签...');

    const created = [];
    for (const tag of defaultTags) {
      const existing = await this.prisma.tag.findFirst({
        where: {
          label: tag.label,
          type: tag.type,
        },
      });

      if (!existing) {
        const newTag = await this.create(tag);
        created.push(newTag);
      }
    }

    console.log(`✅ 创建了 ${created.length} 个默认标签`);
    return created;
  }
}
