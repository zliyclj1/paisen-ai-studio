'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { api } from '@/lib/api';
import { Image, Tag, TagType } from '@paisen/types';

const TAG_TYPE_LABELS: Record<TagType, string> = {
  [TagType.ANGLE]: '视角',
  [TagType.SCENE]: '场景',
  [TagType.SEASON]: '季节',
  [TagType.ACCESSORY]: '配饰',
  [TagType.AESTHETIC]: '审美',
  [TagType.MODEL]: '模特特征',
  [TagType.OTHER]: '其他',
};

const TAG_TYPE_COLORS: Record<TagType, string> = {
  [TagType.ANGLE]: 'bg-blue-500',
  [TagType.SCENE]: 'bg-green-500',
  [TagType.SEASON]: 'bg-yellow-500',
  [TagType.ACCESSORY]: 'bg-purple-500',
  [TagType.AESTHETIC]: 'bg-pink-500',
  [TagType.MODEL]: 'bg-orange-500',
  [TagType.OTHER]: 'bg-gray-500',
};

interface GroupedTags {
  [key: string]: Tag[];
}

export default function GeneratePage() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();

  const [productImages, setProductImages] = useState<Image[]>([]);
  const [groupedTags, setGroupedTags] = useState<GroupedTags>({});
  const [selectedImage, setSelectedImage] = useState<Image | null>(null);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [numImages, setNumImages] = useState(1);
  const [customNumImages, setCustomNumImages] = useState('');
  const [quality, setQuality] = useState<'standard' | 'high' | 'ultra'>('high');
  const [selectedModel, _setSelectedModel] = useState('nanobanana');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showImagePicker, setShowImagePicker] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadData();
  }, [isAuthenticated, router]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      // 加载所有图片（不限制category）
      const imagesResponse = await api.get('/images');
      setProductImages(imagesResponse.data.data || []);

      // 加载启用的标签
      const tagsResponse = await api.get('/tags/grouped', {
        params: { enabled: 'true' },
      });
      setGroupedTags(tagsResponse.data);
    } catch (error) {
      console.error('Failed to load data:', error);
      alert('加载数据失败，请刷新页面重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTagToggle = (tagId: string) => {
    const newSelectedTags = new Set(selectedTags);
    if (newSelectedTags.has(tagId)) {
      newSelectedTags.delete(tagId);
    } else {
      newSelectedTags.add(tagId);
    }
    setSelectedTags(newSelectedTags);
  };

  const handleGenerate = async () => {
    if (selectedTags.size === 0) {
      alert('请至少选择一个标签');
      return;
    }

    try {
      setIsGenerating(true);

      // 🔍 调试日志：查看当前选择的图片
      console.log('🖼️  当前选中的图片:', selectedImage);
      console.log('   图片ID:', selectedImage?.id);
      console.log('   图片路径:', selectedImage?.originalPath);

      const requestBody = {
        ...(selectedImage && { sourceImageId: selectedImage.id }),
        tagIds: Array.from(selectedTags),
        numImages,
        quality,
        model: selectedModel,
      };

      console.log('📤 发送到后端的请求体:', requestBody);

      const response = await api.post('/ai-generation/generate', requestBody);

      const taskId = response.data.taskId;

      // 使用 confirm 询问用户是否查看任务
      const viewTask = confirm(
        `生成任务已创建！\n任务ID: ${taskId}\n\n正在后台生成，是否前往任务中心查看进度？`
      );

      if (viewTask) {
        router.push('/tasks');
      }

      // 清空选择
      setSelectedTags(new Set());
    } catch (error: unknown) {
      console.error('Generation failed:', error);
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      alert('生成失败：' + (err.response?.data?.message || err.message || '未知错误'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-dark border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div
              className="cursor-pointer"
              onClick={() => router.push('/')}
            >
              <h1 className="text-2xl font-bold gradient-text">鞋图AI工坊</h1>
              <p className="text-text-light text-sm mt-1">AI 图像生成</p>
            </div>

            <div className="flex items-center gap-4">
              <button
                className="btn-secondary"
                onClick={() => router.push('/images')}
              >
                返回图库
              </button>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-text-primary">{user?.name || user?.email}</p>
                  <p className="text-xs text-text-light">
                    {user?.role === 'ADMIN' ? '管理员' : '普通用户'}
                  </p>
                </div>
                <button
                  className="btn-secondary"
                  onClick={handleLogout}
                >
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
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: 源图片选择 */}
            <div className="lg:col-span-1">
              <h2 className="text-xl font-bold text-text-primary mb-4">1. 选择白底鞋图（可选）</h2>

              {selectedImage ? (
                <div className="glass-card p-3">
                  <img
                    src={`http://localhost:3001${
                      selectedImage.originalPath.startsWith('/uploads')
                        ? selectedImage.originalPath
                        : `/uploads/${selectedImage.originalPath}`
                    }`}
                    alt="已选择的图片"
                    className="w-full h-auto rounded mb-3"
                  />
                  <p className="text-xs text-text-light text-center mb-3">
                    {selectedImage.width} × {selectedImage.height}
                  </p>
                  <div className="flex gap-2">
                    <button
                      className="btn-secondary flex-1"
                      onClick={() => setShowImagePicker(true)}
                    >
                      重新选择
                    </button>
                    <button
                      className="btn-secondary flex-1"
                      onClick={() => setSelectedImage(null)}
                    >
                      清除
                    </button>
                  </div>
                </div>
              ) : (
                <div className="glass-card p-6 text-center">
                  <div className="text-6xl mb-4">📸</div>
                  <p className="text-text-secondary mb-4">还未选择图片</p>
                  <button
                    className="btn-primary"
                    onClick={() => setShowImagePicker(true)}
                  >
                    从图片空间选择
                  </button>
                </div>
              )}
            </div>

            {/* Middle: 标签选择 */}
            <div className="lg:col-span-1">
              <h2 className="text-xl font-bold text-text-primary mb-4">
                2. 选择标签 ({selectedTags.size})
              </h2>
              <div className="space-y-6 max-h-[600px] overflow-y-auto">
                {Object.entries(groupedTags).map(([type, tags]) => {
                  if (tags.length === 0) return null;

                  return (
                    <div key={type}>
                      <div className="flex items-center gap-2 mb-3">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium text-white ${
                            TAG_TYPE_COLORS[type as TagType]
                          }`}
                        >
                          {TAG_TYPE_LABELS[type as TagType]}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {tags.map((tag) => (
                          <button
                            key={tag.id}
                            onClick={() => handleTagToggle(tag.id)}
                            className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                              selectedTags.has(tag.id)
                                ? 'bg-primary text-white'
                                : 'glass-card text-text-secondary hover:bg-white/80'
                            }`}
                          >
                            {tag.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: 生成参数与执行 */}
            <div className="lg:col-span-1">
              <h2 className="text-xl font-bold text-text-primary mb-4">3. 设置参数</h2>

              <div className="glass-card p-6 space-y-6">
                {/* 模型选择 - 使用 OpenRouter Gemini 2.5 Flash Image */}
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-2">AI 模型</label>
                  <div className="w-full px-4 py-3 rounded-xl border border-primary bg-primary/10 backdrop-blur-sm text-text-primary font-medium">
                    Gemini 2.5 Flash Image (OpenRouter)
                  </div>
                  <p className="text-xs text-text-light mt-2">使用 OpenRouter 提供的 Gemini 图像生成模型，图片直接保存到本地服务器</p>
                </div>

                {/* 生成数量 */}
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-2">生成数量</label>
                  <div className="flex gap-2">
                    <div className="grid grid-cols-4 gap-2 flex-1">
                      {[1, 4, 8, 12].map((num) => (
                        <button
                          key={num}
                          onClick={() => {
                            setNumImages(num);
                            setCustomNumImages('');
                          }}
                          className={`px-3 py-2 rounded-lg transition-all ${
                            numImages === num && !customNumImages
                              ? 'bg-primary text-white'
                              : 'glass-card text-text-secondary hover:bg-white/80'
                          }`}
                        >
                          {num}张
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      placeholder="自定义"
                      value={customNumImages}
                      onChange={(e) => {
                        const value = e.target.value;
                        setCustomNumImages(value);
                        if (value && parseInt(value) > 0) {
                          setNumImages(parseInt(value));
                        }
                      }}
                      className="w-24 px-3 py-2 rounded-xl border border-gray-300 bg-white/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-primary text-text-primary"
                    />
                  </div>
                  <p className="text-xs text-text-light mt-2">
                    建议1-12张，最多50张。使用预设或输入自定义数量
                  </p>
                </div>

                {/* 质量 */}
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-2">生成质量</label>
                  <div className="space-y-2">
                    {[
                      { value: 'standard', label: '标准', desc: '快速生成' },
                      { value: 'high', label: '高质量', desc: '推荐' },
                      { value: 'ultra', label: '超高质量', desc: '精细生成' },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setQuality(option.value as any)}
                        className={`w-full px-4 py-3 rounded-xl transition-all text-left ${
                          quality === option.value
                            ? 'bg-primary text-white'
                            : 'glass-card text-text-secondary hover:bg-white/80'
                        }`}
                      >
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs opacity-75">{option.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 生成按钮 */}
                <button
                  onClick={handleGenerate}
                  disabled={selectedTags.size === 0 || isGenerating}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGenerating
                    ? '生成中...'
                    : selectedImage
                    ? `🖼️ 图生图：生成 ${numImages} 张（${selectedTags.size} 个标签）`
                    : `📝 文生图：生成 ${numImages} 张（${selectedTags.size} 个标签）`}
                </button>

                {/* 提示信息 */}
                <div className="text-xs text-text-light space-y-1">
                  <p>• 可选择一张白底鞋图作为源图片（文生图模式下可不选）</p>
                  <p>• 选择标签描述期望的风格和场景</p>
                  <p>• 生成的图片将保存到图库</p>
                  <p>• 生成需要一定时间，请耐心等待</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Image Picker Modal */}
      {showImagePicker && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-lg max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-text-primary">选择白底鞋图</h2>
              <button
                onClick={() => setShowImagePicker(false)}
                className="text-text-light hover:text-text-primary transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {productImages.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-6xl mb-4">📸</div>
                  <h3 className="text-xl font-semibold text-text-primary mb-2">还没有白底鞋图</h3>
                  <p className="text-text-secondary mb-6">先去上传一些图片吧</p>
                  <button
                    className="btn-primary"
                    onClick={() => router.push('/images')}
                  >
                    前往图片空间
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {productImages.map((image) => (
                    <div
                      key={image.id}
                      className={`glass-card p-3 cursor-pointer transition-all ${
                        selectedImage?.id === image.id
                          ? 'ring-2 ring-primary bg-primary/10'
                          : 'hover:bg-white/80'
                      }`}
                      onClick={() => {
                        setSelectedImage(image);
                        setShowImagePicker(false);
                      }}
                    >
                      <img
                        src={`http://localhost:3001${
                          image.originalPath.startsWith('/uploads')
                            ? image.originalPath
                            : `/uploads/${image.originalPath}`
                        }`}
                        alt="产品图"
                        className="w-full h-auto rounded"
                      />
                      <p className="text-xs text-text-light mt-2 text-center">
                        {image.width} × {image.height}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 flex justify-end gap-2">
              <button
                className="btn-secondary"
                onClick={() => setShowImagePicker(false)}
              >
                取消
              </button>
              <button
                className="btn-primary"
                onClick={() => router.push('/images')}
              >
                前往图片空间上传
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
