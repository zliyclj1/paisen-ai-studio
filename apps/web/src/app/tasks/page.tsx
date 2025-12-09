'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { api } from '@/lib/api';
import { AiTask, AiTaskStatus, AiTaskType } from '@paisen/types';

const TASK_TYPE_LABELS: Record<AiTaskType, string> = {
  [AiTaskType.IMAGE_GENERATION]: '单张生成',
  [AiTaskType.BATCH_GENERATION]: '批量生成',
  [AiTaskType.IMAGE_RECOGNITION]: '图像识别',
  [AiTaskType.COPYWRITING]: '文案生成',
  [AiTaskType.IMAGE_EDIT]: '图像编辑',
  [AiTaskType.TEXT_GENERATION]: '文本生成',
  [AiTaskType.VIDEO_GENERATION]: '视频生成',
};

const TASK_STATUS_LABELS: Record<AiTaskStatus, string> = {
  [AiTaskStatus.PENDING]: '等待中',
  [AiTaskStatus.PROCESSING]: '生成中',
  [AiTaskStatus.COMPLETED]: '已完成',
  [AiTaskStatus.FAILED]: '失败',
};

const TASK_STATUS_COLORS: Record<AiTaskStatus, string> = {
  [AiTaskStatus.PENDING]: 'text-yellow-500',
  [AiTaskStatus.PROCESSING]: 'text-blue-500',
  [AiTaskStatus.COMPLETED]: 'text-green-500',
  [AiTaskStatus.FAILED]: 'text-red-500',
};

export default function TasksPage() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [tasks, setTasks] = useState<AiTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<AiTask | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadTasks();
  }, [isAuthenticated, router]);

  useEffect(() => {
    // 每 5 秒自动刷新一次任务列表（如果有进行中的任务）
    const interval = setInterval(() => {
      const hasActiveTasks = tasks.some(
        t => t.status === AiTaskStatus.PENDING || t.status === AiTaskStatus.PROCESSING
      );
      if (hasActiveTasks) {
        loadTasks();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [tasks]);

  const loadTasks = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/ai-generation/tasks');
      setTasks(response.data.data || []);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewTask = async (taskId: string) => {
    try {
      const response = await api.get(`/ai-generation/task/${taskId}`);
      setSelectedTask(response.data);
    } catch (error) {
      console.error('Failed to load task details:', error);
      alert('加载任务详情失败');
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-dark border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1
                className="text-2xl font-bold text-text-primary cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => router.push('/')}
              >
                任务中心
              </h1>
              <p className="text-text-light text-sm mt-1">查看所有 AI 生成任务</p>
            </div>

            <div className="flex items-center gap-4">
              <button
                className="btn-secondary"
                onClick={() => router.push('/images')}
              >
                返回图库
              </button>

              <button
                className="btn-secondary"
                onClick={() => router.push('/generate')}
              >
                创建任务
              </button>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-text-primary">{user?.name || user?.email}</p>
                  <p className="text-xs text-text-light">
                    {user?.role === 'ADMIN' ? '管理员' : '普通用户'}
                  </p>
                </div>
                <button
                  className="btn-secondary text-sm"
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
        ) : tasks.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="text-6xl mb-4">🎨</div>
            <h3 className="text-xl font-semibold text-text-primary mb-2">还没有任务</h3>
            <p className="text-text-light mb-6">创建你的第一个 AI 生成任务</p>
            <button
              className="btn-primary"
              onClick={() => router.push('/generate')}
            >
              创建任务
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {tasks.map((task) => (
              <div key={task.id} className="glass-card p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-text-primary">
                        {TASK_TYPE_LABELS[task.type]}
                      </h3>
                      <span
                        className={`text-sm font-medium ${
                          TASK_STATUS_COLORS[task.status]
                        }`}
                      >
                        {TASK_STATUS_LABELS[task.status]}
                      </span>
                      {task.status === AiTaskStatus.PROCESSING && (
                        <span className="text-sm text-text-light">
                          {task.progress}%
                        </span>
                      )}
                    </div>

                    <div className="text-sm text-text-secondary space-y-1">
                      <p>任务ID: {task.id}</p>
                      <p>创建时间: {formatDate(task.createdAt)}</p>
                      {task.completedAt && (
                        <p>完成时间: {formatDate(task.completedAt)}</p>
                      )}
                      {task.error && (
                        <p className="text-red-500">错误: {task.error}</p>
                      )}
                    </div>

                    {/* 进度条 */}
                    {(task.status === AiTaskStatus.PENDING ||
                      task.status === AiTaskStatus.PROCESSING) && (
                      <div className="mt-4">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-300"
                            style={{ width: `${task.progress}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {/* 生成的图片预览（最多显示 4 张） */}
                    {task.images && task.images.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm text-text-light mb-2">
                          生成结果 ({task.images.length} 张)
                        </p>
                        <div className="grid grid-cols-4 gap-2">
                          {task.images.slice(0, 4).map((image) => (
                            <img
                              key={image.id}
                              src={`http://localhost:3001${
                                image.originalPath.startsWith('/uploads')
                                  ? image.originalPath
                                  : `/uploads/${image.originalPath}`
                              }`}
                              alt="Generated"
                              className="w-full h-auto rounded"
                            />
                          ))}
                        </div>
                        {task.images.length > 4 && (
                          <p className="text-xs text-text-light mt-2">
                            + 还有 {task.images.length - 4} 张
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="ml-4">
                    <button
                      className="btn-secondary text-sm"
                      onClick={() => handleViewTask(task.id)}
                    >
                      查看详情
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Task Detail Modal */}
      {selectedTask && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setSelectedTask(null)}
        >
          <div
            className="glass-card max-w-4xl w-full mx-4 p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-text-primary">任务详情</h2>
              <button
                onClick={() => setSelectedTask(null)}
                className="text-text-light hover:text-text-primary transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-text-light">任务ID</p>
                <p className="font-mono text-sm text-text-primary">{selectedTask.id}</p>
              </div>

              <div>
                <p className="text-sm text-text-light">类型</p>
                <p className="text-text-primary">{TASK_TYPE_LABELS[selectedTask.type]}</p>
              </div>

              <div>
                <p className="text-sm text-text-light">状态</p>
                <p className={TASK_STATUS_COLORS[selectedTask.status]}>
                  {TASK_STATUS_LABELS[selectedTask.status]}
                </p>
              </div>

              {selectedTask.output && (
                <div>
                  <p className="text-sm text-text-light mb-2">提示词</p>
                  <div className="glass-card p-3 text-sm text-text-primary">
                    {selectedTask.output.prompt}
                  </div>
                </div>
              )}

              {selectedTask.images && selectedTask.images.length > 0 && (
                <div>
                  <p className="text-sm text-text-light mb-2">
                    生成的图片 ({selectedTask.images.length} 张)
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    {selectedTask.images.map((image) => (
                      <img
                        key={image.id}
                        src={`http://localhost:3001${
                          image.originalPath.startsWith('/uploads')
                            ? image.originalPath
                            : `/uploads/${image.originalPath}`
                        }`}
                        alt="Generated"
                        className="w-full h-auto rounded"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
