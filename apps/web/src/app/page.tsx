'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { api } from '@/lib/api';
import { xiaohongshuApi } from '@/lib/xiaohongshu-api';

interface DashboardStats {
  totalImages: number;
  productImages: number;
  generatedImages: number;
  totalTags: number;
  enabledTags: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  processingTasks: number;
}

interface RecentTask {
  id: string;
  type: string;
  status: string;
  progress: number;
  createdAt: string;
  completedAt?: string;
}

export default function Home() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTasks, setRecentTasks] = useState<RecentTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadDashboardData();
  }, [isAuthenticated, router]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);

      // 并行加载所有数据
      const [imagesRes, tagsRes, tasksRes] = await Promise.all([
        api.get('/images'),
        api.get('/tags'),
        api.get('/ai-generation/tasks'),
      ]);

      const images = imagesRes.data.data || [];
      const tags = tagsRes.data.data || [];
      const tasks = tasksRes.data.data || [];

      // 计算统计数据
      const productImages = images.filter((img: any) => img.category === 'PRODUCT').length;
      const generatedImages = images.filter((img: any) => img.category === 'GENERATED_SHOE').length;
      const enabledTags = tags.filter((tag: any) => tag.enabled).length;
      const completedTasks = tasks.filter((task: any) => task.status === 'COMPLETED').length;
      const pendingTasks = tasks.filter((task: any) => task.status === 'PENDING').length;
      const processingTasks = tasks.filter((task: any) => task.status === 'PROCESSING').length;

      setStats({
        totalImages: images.length,
        productImages,
        generatedImages,
        totalTags: tags.length,
        enabledTags,
        totalTasks: tasks.length,
        completedTasks,
        pendingTasks,
        processingTasks,
      });

      // 获取最近5个任务
      setRecentTasks(tasks.slice(0, 5));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const _handleOpenXiaohongshu = async () => {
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

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'PROCESSING':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'FAILED':
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getTaskStatusText = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return '已完成';
      case 'PROCESSING':
        return '处理中';
      case 'PENDING':
        return '等待中';
      case 'FAILED':
        return '失败';
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass-dark border-b border-warm-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold gradient-text">鞋图AI工坊</h1>
              <p className="text-text-secondary text-sm mt-1">智能鞋图生成平台</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-text-primary">{user?.name || user?.email}</p>
                  <p className="text-xs text-text-secondary">
                    {user?.role === 'ADMIN' ? '管理员' : '普通用户'}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-lg glass-card text-text-primary hover:shadow-warm transition-all"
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
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="glass-card p-8 warm-glow">
              <h2 className="text-2xl font-bold text-text-primary mb-2">
                欢迎回来, {user?.name || '用户'}! 👋
              </h2>
              <p className="text-text-secondary">
                今天准备创作什么精彩的鞋图呢？
              </p>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              <button
                onClick={() => router.push('/images')}
                className="glass-card p-6 hover:shadow-warm transition-all group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📸</div>
                <h3 className="font-semibold text-text-primary mb-1">图片空间</h3>
                <p className="text-sm text-text-secondary">管理您的图片</p>
              </button>

              <button
                onClick={() => router.push('/generate')}
                className="glass-card p-6 hover:shadow-warm transition-all group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">✨</div>
                <h3 className="font-semibold text-text-primary mb-1">AI 生成</h3>
                <p className="text-sm text-text-secondary">创作新图片</p>
              </button>

              <button
                onClick={() => router.push('/tags')}
                className="glass-card p-6 hover:shadow-warm transition-all group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🏷️</div>
                <h3 className="font-semibold text-text-primary mb-1">标签管理</h3>
                <p className="text-sm text-text-secondary">配置生成标签</p>
              </button>

              <button
                onClick={() => router.push('/tasks')}
                className="glass-card p-6 hover:shadow-warm transition-all group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📋</div>
                <h3 className="font-semibold text-text-primary mb-1">任务中心</h3>
                <p className="text-sm text-text-secondary">查看生成进度</p>
              </button>

              <button
                onClick={() => router.push('/xiaohongshu')}
                className="glass-card p-6 hover:shadow-warm transition-all group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📱</div>
                <h3 className="font-semibold text-text-primary mb-1">小红书内容生成</h3>
                <p className="text-sm text-text-secondary">AI生成营销文案</p>
              </button>
            </div>

            {/* Statistics */}
            <div>
              <h2 className="text-xl font-bold text-text-primary mb-4">数据概览</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 图片统计 */}
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-3xl">🖼️</div>
                    <div className="text-right">
                      <div className="text-3xl font-bold gradient-text">{stats?.totalImages || 0}</div>
                      <div className="text-xs text-text-secondary mt-1">总图片数</div>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">白底鞋图:</span>
                      <span className="font-semibold text-text-primary">{stats?.productImages || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">AI生成:</span>
                      <span className="font-semibold text-text-primary">{stats?.generatedImages || 0}</span>
                    </div>
                  </div>
                </div>

                {/* 标签统计 */}
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-3xl">🏷️</div>
                    <div className="text-right">
                      <div className="text-3xl font-bold gradient-text">{stats?.totalTags || 0}</div>
                      <div className="text-xs text-text-secondary mt-1">总标签数</div>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">已启用:</span>
                      <span className="font-semibold text-text-primary">{stats?.enabledTags || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">已禁用:</span>
                      <span className="font-semibold text-text-primary">
                        {(stats?.totalTags || 0) - (stats?.enabledTags || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 任务统计 */}
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-3xl">📊</div>
                    <div className="text-right">
                      <div className="text-3xl font-bold gradient-text">{stats?.totalTasks || 0}</div>
                      <div className="text-xs text-text-secondary mt-1">总任务数</div>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">已完成:</span>
                      <span className="font-semibold text-green-600">{stats?.completedTasks || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">处理中:</span>
                      <span className="font-semibold text-blue-600">{stats?.processingTasks || 0}</span>
                    </div>
                  </div>
                </div>

                {/* 成功率 */}
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-3xl">✅</div>
                    <div className="text-right">
                      <div className="text-3xl font-bold gradient-text">
                        {stats?.totalTasks
                          ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
                          : 0}
                        %
                      </div>
                      <div className="text-xs text-text-secondary mt-1">成功率</div>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">等待中:</span>
                      <span className="font-semibold text-yellow-600">{stats?.pendingTasks || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">失败:</span>
                      <span className="font-semibold text-red-600">
                        {(stats?.totalTasks || 0) - (stats?.completedTasks || 0) - (stats?.processingTasks || 0) - (stats?.pendingTasks || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Tasks */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text-primary">最近任务</h2>
                <button
                  onClick={() => router.push('/tasks')}
                  className="text-sm text-secondary hover:text-primary transition-colors"
                >
                  查看全部 →
                </button>
              </div>

              {recentTasks.length === 0 ? (
                <div className="glass-card p-12 text-center">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className="text-lg font-semibold text-text-primary mb-2">还没有任务</h3>
                  <p className="text-text-secondary mb-4">开始创建您的第一个 AI 生成任务吧！</p>
                  <button
                    onClick={() => router.push('/generate')}
                    className="px-6 py-3 rounded-lg gradient-bg text-white font-medium hover:shadow-warm transition-all"
                  >
                    开始生成
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentTasks.map((task) => (
                    <div key={task.id} className="glass-card p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="text-2xl">
                            {task.type === 'IMAGE_GENERATION' ? '✨' : '📦'}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-text-primary">
                                {task.type === 'IMAGE_GENERATION' ? '图片生成' : '批量生成'}
                              </h3>
                              <span
                                className={`px-2 py-1 rounded-full text-xs border ${getTaskStatusColor(
                                  task.status
                                )}`}
                              >
                                {getTaskStatusText(task.status)}
                              </span>
                            </div>
                            <div className="text-sm text-text-secondary">
                              {new Date(task.createdAt).toLocaleString('zh-CN')}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {task.status === 'PROCESSING' && (
                            <div className="w-24">
                              <div className="w-full bg-warm-200 rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full transition-all"
                                  style={{ width: `${task.progress}%` }}
                                ></div>
                              </div>
                              <div className="text-xs text-text-secondary mt-1 text-center">
                                {task.progress}%
                              </div>
                            </div>
                          )}
                          <button
                            onClick={() => router.push('/tasks')}
                            className="px-4 py-2 rounded-lg glass text-text-primary hover:shadow-warm transition-all text-sm"
                          >
                            查看
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
