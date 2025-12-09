import { Image } from './image';

export enum AiTaskType {
  IMAGE_GENERATION = 'IMAGE_GENERATION',      // M1 单张生成
  BATCH_GENERATION = 'BATCH_GENERATION',      // M1 批量生成
  IMAGE_RECOGNITION = 'IMAGE_RECOGNITION',    // M2 图像识别
  COPYWRITING = 'COPYWRITING',                // M2 文案生成
  IMAGE_EDIT = 'IMAGE_EDIT',
  TEXT_GENERATION = 'TEXT_GENERATION',
  VIDEO_GENERATION = 'VIDEO_GENERATION',
}

export enum AiTaskStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

// M1 图像生成的输入
export interface ImageGenerationInput {
  sourceImageId: string;
  tagIds: string[];
  numImages: number;
  quality: 'standard' | 'high' | 'ultra';
}

// M1 批量生成的输入
export interface BatchGenerationInput {
  sourceImageIds: string[];
  tagIds: string[];
  numImagesPerShoe: number;
  quality: 'standard' | 'high' | 'ultra';
}

// M1 图像生成的输出
export interface ImageGenerationOutput {
  generatedImageIds: string[];
  prompt: string;
  tags: Array<{ label: string; type: string; }>;
  cost?: number;
}

export interface AiTask {
  id: string;
  type: AiTaskType;
  status: AiTaskStatus;
  input: ImageGenerationInput | BatchGenerationInput | any;
  output?: ImageGenerationOutput | any;
  error?: string;
  userId: string;

  batchSize?: number;
  progress: number;
  selectedTags: string[];
  modelConfigId?: string;

  createdAt: string;
  updatedAt: string;
  completedAt?: string;

  images?: Image[];
}

// API 响应类型
export interface TaskStatusResponse {
  id: string;
  type: AiTaskType;
  status: AiTaskStatus;
  progress: number;
  error?: string;
  input: any;
  output?: any;
  images: Image[];
  createdAt: string;
  completedAt?: string;
}
