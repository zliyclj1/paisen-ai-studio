import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TagsService, CreateTagDto, UpdateTagDto } from './tags.service';
import { TagType } from '@prisma/client';

@Controller('tags')
@UseGuards(JwtAuthGuard)
export class TagsController {
  constructor(private tagsService: TagsService) {}

  // 获取所有标签
  @Get()
  async findAll(
    @Query('type') type?: TagType,
    @Query('enabled') enabled?: string,
  ) {
    return this.tagsService.findAll({
      type,
      enabled: enabled !== undefined ? enabled === 'true' : undefined,
    });
  }

  // 获取已启用的标签（按类型分组）
  @Get('grouped')
  async findEnabledGrouped() {
    return this.tagsService.findEnabledGrouped();
  }

  // 获取单个标签
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.tagsService.findOne(id);
  }

  // 创建标签
  @Post()
  async create(@Body() dto: CreateTagDto) {
    return this.tagsService.create(dto);
  }

  // 创建默认标签
  @Post('defaults')
  async createDefaults() {
    return this.tagsService.createDefaults();
  }

  // 更新标签
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTagDto,
  ) {
    return this.tagsService.update(id, dto);
  }

  // 切换启用状态
  @Put(':id/toggle')
  async toggleEnabled(@Param('id') id: string) {
    return this.tagsService.toggleEnabled(id);
  }

  // 删除标签
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.tagsService.remove(id);
  }

  // 批量删除标签
  @Delete()
  async removeMany(@Body() body: { ids: string[] }) {
    return this.tagsService.removeMany(body.ids);
  }
}
