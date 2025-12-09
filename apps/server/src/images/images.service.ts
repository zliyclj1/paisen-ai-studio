import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ImageCategory, ImageStatus } from '@prisma/client';

export interface CreateImageDto {
  originalPath: string;
  category?: ImageCategory;
  tags?: string[];
  width: number;
  height: number;
  size: number;
  mimeType: string;
  userId: string;
  taskId?: string;
}

export interface ImageListQuery {
  page?: number;
  limit?: number;
  category?: ImageCategory;
  status?: ImageStatus;
  search?: string;
  userId?: string;
}

@Injectable()
export class ImagesService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateImageDto) {
    return this.prisma.image.create({
      data: {
        originalPath: data.originalPath,
        category: data.category || ImageCategory.PRODUCT, // 默认为PRODUCT类型（白底鞋图）
        tags: data.tags || [],
        width: data.width,
        height: data.height,
        size: data.size,
        mimeType: data.mimeType,
        userId: data.userId,
        taskId: data.taskId,
        status: ImageStatus.COMPLETED,
      },
    });
  }

  async findAll(query: ImageListQuery) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.userId) {
      where.userId = query.userId;
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.status) {
      where.status = query.status;
    }

    const [data, total] = await Promise.all([
      this.prisma.image.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.image.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      hasMore: skip + data.length < total,
    };
  }

  async findById(id: string) {
    return this.prisma.image.findUnique({
      where: { id },
    });
  }

  async delete(id: string, userId: string) {
    return this.prisma.image.delete({
      where: { id, userId },
    });
  }
}
