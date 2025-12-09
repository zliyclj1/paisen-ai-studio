'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { api } from '@/lib/api';
import { Image } from '@paisen/types';
import { _xhsMcpClient } from '@/lib/xhs-mcp-client';

export default function XiaohongshuPage() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [images, setImages] = useState<Image[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [xhsContent, setXhsContent] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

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
      const response = await api.get('/images', {
        params: { category: 'GENERATED_SHOE' },
      });
      console.log('🖼️ 加载图片:', response.data.data);
      setImages(response.data.data || []);
    } catch (error) {
      console.error('Failed to load images:', error);
      alert('加载图片失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageClick = (imageId: string) => {
    console.log('🖱️ 点击图片:', imageId);
    console.log('   当前选中的ID:', selectedImageId);
    console.log('   是否相同:', selectedImageId === imageId);

    // 如果点击的是同一张图片，取消选中
    if (selectedImageId === imageId) {
      setSelectedImageId(null);
      console.log('   取消选中');
    } else {
      setSelectedImageId(imageId);
      console.log('   选中新图片:', imageId);
    }
  };

  // 监控选中状态变化
  useEffect(() => {
    console.log('✅ selectedImageId 已更新为:', selectedImageId);
  }, [selectedImageId]);

  const handleGenerate = async () => {
    if (!selectedImageId) {
      alert('请先选择一张图片');
      return;
    }

    try {
      setIsGenerating(true);
      const response = await api.post('/xiaohongshu/generate', {
        imageId: selectedImageId,
      });
      setXhsContent(response.data);
    } catch (error: any) {
      console.error('生成失败:', error);
      alert('生成失败：' + (error.response?.data?.message || error.message));
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('已复制到剪贴板！');
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handlePublishToXhs = async () => {
    if (!xhsContent) {
      alert('请先生成内容');
      return;
    }

    if (!selectedImageId) {
      alert('请确保已选中图片');
      return;
    }

    try {
      setIsPublishing(true);

      // 🔥 关键修复：从当前选中的图片对象获取本地路径，而不是使用 xhsContent 中的 imageUrl
      // 这样可以避免使用旧的缓存数据（可能是 imgbb URL）
      const selectedImage = images.find(img => img.id === selectedImageId);
      if (!selectedImage) {
        alert('未找到选中的图片');
        return;
      }

      // 使用当前选中图片的本地路径
      const imageUrl = selectedImage.originalPath;

      console.log('📤 发布到小红书（使用本地图片路径）...');
      console.log('标题:', xhsContent.title);
      console.log('内容:', xhsContent.content);
      console.log('✅ 本地图片路径:', imageUrl);
      console.log('话题:', xhsContent.trendingTopics);

      // 调用后端API发布到小红书
      const response = await api.post('/xiaohongshu/publish', {
        title: xhsContent.title,
        content: xhsContent.content,
        imageUrl: imageUrl,
        tags: xhsContent.trendingTopics,
      });

      console.log('✅ 发布响应:', response.data);

      if (response.data.success) {
        const warning = response.data.data?.warning;
        if (warning) {
          alert(`✅ 自动发布流程已完成\n\n${warning}\n\n💡 建议：请在打开的浏览器中检查发布结果\n- 确认内容是否正确\n- 确认发布是否成功`);
        } else {
          alert('✅ 自动发布完成！\n\n系统已自动完成所有发布步骤\n\n💡 建议：在浏览器中检查发布状态');
        }
      } else {
        alert('❌ 发布失败\n\n' + (response.data.message || '请检查小红书登录状态'));
      }

    } catch (error: any) {
      console.error('❌ 发布失败:', error);
      const errorMessage = error.response?.data?.message || error.message || '发布失败';
      alert('❌ 发布失败：' + errorMessage + '\n\n请确保：\n1. 已登录小红书账号\n2. 后端服务正常运行\n3. MCP工具已配置');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="glass-dark border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="cursor-pointer" onClick={() => router.push('/')}>
              <h1 className="text-2xl font-bold gradient-text">鞋图AI工坊</h1>
              <p className="text-text-light text-sm mt-1">小红书内容生成</p>
            </div>
            <div className="flex items-center gap-4">
              <button className="btn-secondary" onClick={() => router.push('/images')}>
                返回图库
              </button>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-text-primary">{user?.name || user?.email}</p>
                  <p className="text-xs text-text-light">
                    {user?.role === 'ADMIN' ? '管理员' : '普通用户'}
                  </p>
                </div>
                <button className="btn-secondary" onClick={handleLogout}>
                  退出
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <div className="mb-4">
              <h2 className="text-xl font-bold text-text-primary">
                1. 选择生成的图片
              </h2>
              <p className="text-sm text-text-secondary mt-1">
                当前选中: {selectedImageId ? selectedImageId.substring(0, 8) + '...' : '未选中'}
              </p>
            </div>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
              </div>
            ) : images.length === 0 ? (
              <div className="glass-card p-8 text-center">
                <div className="text-6xl mb-4">📸</div>
                <h3 className="text-xl font-semibold text-text-primary mb-2">
                  还没有生成的图片
                </h3>
                <p className="text-text-secondary mb-6">先去生成一些图片吧</p>
                <button className="btn-primary" onClick={() => router.push('/generate')}>
                  前往生成
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 max-h-[600px] overflow-y-auto">
                  {images.map((image) => {
                    const isSelected = selectedImageId === image.id;
                    return (
                      <div
                        key={image.id}
                        className={`
                          glass-card p-3 cursor-pointer transition-all relative
                          ${isSelected
                            ? 'ring-4 ring-blue-500 bg-blue-50 shadow-lg shadow-blue-200'
                            : 'hover:bg-white/80 hover:shadow-md'
                          }
                        `}
                        onClick={() => handleImageClick(image.id)}
                      >
                        {isSelected && (
                          <div className="absolute top-1 right-1 bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold z-10">
                            ✓
                          </div>
                        )}
                        <img
                          src={'http://localhost:3001' + image.originalPath}
                          alt="生成的图片"
                          className="w-full h-auto rounded pointer-events-none"
                        />
                        <p className={`text-xs mt-2 text-center ${isSelected ? 'text-blue-700 font-semibold' : 'text-text-light'}`}>
                          {image.width} × {image.height}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <button
                  onClick={handleGenerate}
                  disabled={!selectedImageId || isGenerating}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGenerating ? '生成中...' : '生成小红书内容'}
                </button>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xl font-bold text-text-primary mb-4">
              2. 生成的内容
            </h2>
            {xhsContent ? (
              <div className="space-y-4">
                <div className="glass-card p-4">
                  <h3 className="font-semibold text-text-primary mb-2">图片预览</h3>
                  <img
                    src={'http://localhost:3001' + xhsContent.imageUrl}
                    alt="Selected"
                    className="w-full h-auto rounded"
                  />
                  {xhsContent.publicImageUrl && (
                    <div className="mt-2 p-2 bg-green-50 rounded">
                      <p className="text-xs text-green-700">
                        ✅ 图片已上传到公共图床
                      </p>
                      <p className="text-xs text-green-600 break-all mt-1">
                        {xhsContent.publicImageUrl}
                      </p>
                    </div>
                  )}
                  {!xhsContent.publicImageUrl && (
                    <div className="mt-2 p-2 bg-yellow-50 rounded">
                      <p className="text-xs text-yellow-700">
                        ⚠️ 图片上传图床失败，使用本地URL
                      </p>
                    </div>
                  )}
                </div>
                <div className="glass-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-text-primary">标题</h3>
                    <button
                      className="btn-secondary text-sm"
                      onClick={() => copyToClipboard(xhsContent.title)}
                    >
                      复制
                    </button>
                  </div>
                  <p className="text-text-secondary">{xhsContent.title}</p>
                </div>
                <div className="glass-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-text-primary">正文</h3>
                    <button
                      className="btn-secondary text-sm"
                      onClick={() => copyToClipboard(xhsContent.content)}
                    >
                      复制
                    </button>
                  </div>
                  <p className="text-text-secondary whitespace-pre-wrap">
                    {xhsContent.content}
                  </p>
                </div>
                <div className="glass-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-text-primary">热门话题</h3>
                    <button
                      className="btn-secondary text-sm"
                      onClick={() => copyToClipboard(xhsContent.trendingTopics.join(' '))}
                    >
                      复制
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {xhsContent.trendingTopics.map((topic: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="glass-card p-4">
                  <h3 className="font-semibold text-text-primary mb-3">图片分析</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-light">鞋子类型：</span>
                      <span className="text-text-primary font-medium">
                        {xhsContent.analysis.shoeStyle}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-light">颜色：</span>
                      <span className="text-text-primary font-medium">
                        {xhsContent.analysis.shoeColor}
                      </span>
                    </div>
                    {xhsContent.analysis.shoeBrand && (
                      <div className="flex justify-between">
                        <span className="text-text-light">品牌：</span>
                        <span className="text-text-primary font-medium">
                          {xhsContent.analysis.shoeBrand}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-text-light">场景：</span>
                      <span className="text-text-primary font-medium">
                        {xhsContent.analysis.scene}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-light">氛围：</span>
                      <span className="text-text-primary font-medium">
                        {xhsContent.analysis.mood}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  className="btn-primary w-full"
                  onClick={() => {
                    const fullContent = xhsContent.title + '\n\n' + xhsContent.content + '\n\n' + xhsContent.trendingTopics.join(' ');
                    copyToClipboard(fullContent);
                  }}
                >
                  📋 复制全部内容
                </button>
                <button
                  className="btn-primary w-full bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600"
                  onClick={handlePublishToXhs}
                  disabled={isPublishing}
                >
                  {isPublishing ? '发布中...' : '📱 自动发布到小红书'}
                </button>
                <div className="glass-card p-4 bg-blue-50">
                  <p className="text-sm text-blue-800 font-semibold mb-2">
                    ℹ️ 自动发布说明
                  </p>
                  <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                    <li>点击"自动发布"后，系统会自动打开浏览器并执行以下操作：</li>
                    <li className="ml-4">✓ 自动上传图片</li>
                    <li className="ml-4">✓ 自动填写标题和内容</li>
                    <li className="ml-4">✓ 自动添加话题标签</li>
                    <li className="ml-4">✓ 自动点击发布按钮</li>
                    <li className="mt-2">💡 <strong>建议</strong>：发布完成后在浏览器中检查发布状态</li>
                    <li>⚠️ 注意：首次使用需要扫码登录，登录状态会自动保存</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <div className="text-6xl mb-4">📱</div>
                <h3 className="text-xl font-semibold text-text-primary mb-2">
                  还没有生成内容
                </h3>
                <p className="text-text-secondary">
                  选择一张图片并点击「生成小红书内容」
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
