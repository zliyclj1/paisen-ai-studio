'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { ImageGallery } from '@/components/ImageGallery';
import { UploadModal } from '@/components/UploadModal';
import { api } from '@/lib/api';
import { xiaohongshuApi } from '@/lib/xiaohongshu-api';
import { Image } from '@paisen/types';

export default function ImagesPage() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [images, setImages] = useState<Image[]>([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [_xhsLoginStatus, _setXhsLoginStatus] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadImages();
  }, [isAuthenticated, router]);

  const loadImages = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/images');
      setImages(response.data.data);
    } catch (error) {
      console.error('Failed to load images:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleUploadSuccess = () => {
    setIsUploadModalOpen(false);
    loadImages();
  };

  const handleOpenXiaohongshu = async () => {
    try {
      // 检查登录状态
      const statusResult = await xiaohongshuApi.checkLoginStatus();
      if (statusResult.data?.isLogin) {
        // 已登录，打开创作者中心
        await xiaohongshuApi.navigate('https://creator.xiaohongshu.com/publish/publish');
        alert('已打开小红书创作者中心，请在浏览器中完成发布');
      } else {
        // 未登录，获取二维码
        const _qrResult = await xiaohongshuApi.getQRCode();
        alert('请在打开的浏览器窗口中扫描二维码登录小红书');
      }
    } catch (error) {
      console.error('打开小红书失败:', error);
      alert('打开小红书失败，请稍后重试');
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass-dark border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="cursor-pointer" onClick={() => router.push('/')}>
              <h1 className="text-2xl font-bold gradient-text">鞋图AI工坊</h1>
              <p className="text-text-secondary text-sm mt-1">图片空间</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push('/generate')}
                className="btn-primary"
              >
                🎨 AI 生成
              </button>

              <button
                onClick={() => router.push('/tasks')}
                className="btn-secondary"
              >
                📋 任务中心
              </button>

              <button
                onClick={() => router.push('/tags')}
                className="btn-secondary"
              >
                🏷️ 标签管理
              </button>

              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="btn-secondary"
              >
                📤 上传图片
              </button>

              <button
                onClick={handleOpenXiaohongshu}
                className="btn-secondary"
                title="通过浏览器自动化打开小红书创作者中心"
              >
                📱 小红书
              </button>

              <div className="flex items-center gap-3 ml-2">
                <div className="text-right">
                  <p className="text-sm font-medium text-text-primary">{user?.name || user?.email}</p>
                  <p className="text-xs text-text-secondary">
                    {user?.role === 'ADMIN' ? '管理员' : '普通用户'}
                  </p>
                </div>
                <button onClick={handleLogout} className="btn-secondary">
                  退出
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
          </div>
        ) : images.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="text-6xl mb-4">📸</div>
            <h3 className="text-xl font-semibold text-text-primary mb-2">还没有图片</h3>
            <p className="text-text-secondary mb-6">上传你的第一张图片开始创作吧</p>
            <button onClick={() => setIsUploadModalOpen(true)} className="btn-primary">
              📤 上传图片
            </button>
          </div>
        ) : (
          <ImageGallery images={images} onDelete={loadImages} />
        )}
      </main>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <UploadModal
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={handleUploadSuccess}
        />
      )}
    </div>
  );
}
