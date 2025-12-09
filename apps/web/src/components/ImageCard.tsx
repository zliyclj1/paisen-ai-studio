import { Image, ImageCategory } from '@paisen/types';
import { api } from '@/lib/api';
import { buildImageUrl } from '@/lib/config';
import { useState } from 'react';
import { ImagePreview } from './ImagePreview';

interface ImageCardProps {
  image: Image;
  onDelete: () => void;
}

const categoryLabels: Record<ImageCategory, string> = {
  [ImageCategory.PRODUCT]: '产品',
  [ImageCategory.LIFESTYLE]: '生活方式',
  [ImageCategory.BANNER]: '横幅',
  [ImageCategory.AVATAR]: '头像',
  [ImageCategory.GENERATED_SHOE]: 'AI生成',
  [ImageCategory.OTHER]: '其他',
};

const categoryColors: Record<ImageCategory, string> = {
  [ImageCategory.PRODUCT]: 'bg-primary',
  [ImageCategory.LIFESTYLE]: 'bg-secondary',
  [ImageCategory.BANNER]: 'bg-purple-500',
  [ImageCategory.AVATAR]: 'bg-green-500',
  [ImageCategory.GENERATED_SHOE]: 'bg-gradient-to-r from-purple-500 to-pink-500',
  [ImageCategory.OTHER]: 'bg-gray-500',
};

export function ImageCard({ image, onDelete }: ImageCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const handleDelete = async () => {
    if (!confirm('确定要删除这张图片吗？')) return;

    try {
      setIsDeleting(true);
      await api.delete(`/images/${image.id}`);
      onDelete();
    } catch (error) {
      console.error('Failed to delete image:', error);
      alert('删除失败，请重试');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      const imageUrl = buildImageUrl(image.originalPath);
      console.log('下载图片URL:', imageUrl);

      // 下载图片
      const response = await fetch(imageUrl);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // 从路径中提取文件名，或使用默认名称
      const pathParts = image.originalPath.split('/');
      const originalFilename = pathParts[pathParts.length - 1];
      const filename = originalFilename || `image-${image.id}.png`;

      // 创建下载链接
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();

      // 清理
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      console.log('✅ 图片下载成功:', filename);
    } catch (error) {
      console.error('❌ 下载图片失败:', error);
      alert(`下载失败：${error instanceof Error ? error.message : '未知错误'}`);
    }
  };

  return (
    <div className="glass-card mb-4 group relative overflow-hidden transition-all duration-300 hover:shadow-apple">
      {/* Category Badge */}
      <div className="absolute top-2 left-2 z-10">
        <span
          className={`px-2 py-1 rounded-md text-xs font-medium text-white ${
            categoryColors[image.category]
          }`}
        >
          {categoryLabels[image.category]}
        </span>
      </div>

      {/* Image */}
      <div className="relative w-full overflow-hidden rounded-t-lg cursor-pointer" onClick={() => setShowPreview(true)}>
        <img
          src={buildImageUrl(image.originalPath)}
          alt="上传的图片"
          className="w-full h-auto max-h-[400px] object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-primary hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            下载
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete();
            }}
            disabled={isDeleting}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {isDeleting ? '删除中...' : '删除'}
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-center justify-between text-xs text-text-light">
          <span>
            {image.width} × {image.height}
          </span>
          <span>{(image.size / 1024).toFixed(1)} KB</span>
        </div>

        {image.tags && image.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {image.tags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-0.5 bg-gray-200 rounded text-xs text-text-secondary"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {showPreview && (
        <ImagePreview image={image} onClose={() => setShowPreview(false)} />
      )}
    </div>
  );
}
