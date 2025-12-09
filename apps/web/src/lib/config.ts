// API 和静态资源配置
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
export const STATIC_BASE_URL = process.env.NEXT_PUBLIC_STATIC_URL || 'http://localhost:3001';

// 构建图片URL
export function buildImageUrl(path: string): string {
  // 如果路径已经是完整URL，直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // 确保路径以 /uploads 开头
  const normalizedPath = path.startsWith('/uploads') ? path : `/uploads/${path}`;

  return `${STATIC_BASE_URL}${normalizedPath}`;
}
