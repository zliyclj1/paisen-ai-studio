export enum ImageCategory {
  PRODUCT = 'PRODUCT',
  GENERATED_SHOE = 'GENERATED_SHOE',
  LIFESTYLE = 'LIFESTYLE',
  BANNER = 'BANNER',
  AVATAR = 'AVATAR',
  OTHER = 'OTHER',
}

export enum ImageStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface Image {
  id: string;
  originalPath: string;
  processedPath?: string;
  category: ImageCategory;
  tags: string[];
  width: number;
  height: number;
  size: number;
  mimeType: string;
  userId: string;
  taskId?: string;
  status: ImageStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface UploadImageDto {
  file: File;
  category?: ImageCategory;
  tags?: string[];
}

export interface ImageListQuery {
  page?: number;
  limit?: number;
  category?: ImageCategory;
  status?: ImageStatus;
  search?: string;
}

export interface ImageListResponse {
  data: Image[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
