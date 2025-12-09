export enum TagType {
  ANGLE = 'ANGLE',       // 视角
  SCENE = 'SCENE',       // 场景
  SEASON = 'SEASON',     // 季节
  ACCESSORY = 'ACCESSORY', // 配饰
  AESTHETIC = 'AESTHETIC', // 审美
  MODEL = 'MODEL',       // 模特特征
  OTHER = 'OTHER'
}

export interface Tag {
  id: string;
  label: string;
  type: TagType;
  promptEn: string;
  weight: number;
  enabled: boolean;
  sortOrder: number;
  imageUrl?: string; // 标签预览图片URL（可选）
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTagDto {
  label: string;
  type: TagType;
  promptEn: string;
  weight?: number;
  enabled?: boolean;
  sortOrder?: number;
  imageUrl?: string; // 标签预览图片URL（可选）
}

export interface UpdateTagDto {
  label?: string;
  type?: TagType;
  promptEn?: string;
  weight?: number;
  enabled?: boolean;
  sortOrder?: number;
  imageUrl?: string; // 标签预览图片URL（可选）
}

export interface TagListQuery {
  type?: TagType;
  enabled?: boolean;
  search?: string;
}

export interface BatchImportTagDto {
  tags: CreateTagDto[];
}

export interface TagStats {
  total: number;
  enabled: number;
  disabled: number;
  byType: Record<TagType, number>;
}
