'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { api } from '@/lib/api';
import { Tag } from '@paisen/types';

// 标签类型中文名
const TAG_TYPE_LABELS: Record<string, string> = {
  ANGLE: '视角',
  SCENE: '场景',
  SEASON: '季节',
  ACCESSORY: '配饰',
  AESTHETIC: '审美',
  MODEL: '模特',
  SIZE: '图片尺寸',
  OTHER: '其他',
};

export default function TagsPage() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedType, setSelectedType] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  
  // 新标签表单
  const [formData, setFormData] = useState({
    label: '',
    type: 'SCENE',
    promptEn: '',
    weight: 1.0,
    enabled: true,
    sortOrder: 0,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadTags();
  }, [isAuthenticated, router]);

  const loadTags = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/tags');
      console.log('📋 加载标签:', response.data);
      setTags(response.data || []);
    } catch (error) {
      console.error('加载标签失败:', error);
      alert('加载标签失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateDefaults = async () => {
    try {
      await api.post('/tags/defaults');
      alert('默认标签创建成功！');
      loadTags();
    } catch (error) {
      console.error('创建默认标签失败:', error);
      alert('创建默认标签失败');
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTag) {
        await api.put(`/tags/${editingTag.id}`, formData);
        alert('标签更新成功！');
      } else {
        await api.post('/tags', formData);
        alert('标签创建成功！');
      }
      setShowAddModal(false);
      setEditingTag(null);
      resetForm();
      loadTags();
    } catch (error) {
      console.error('保存标签失败:', error);
      alert('保存标签失败');
    }
  };

  const handleEdit = (tag: Tag) => {
    setEditingTag(tag);
    setFormData({
      label: tag.label,
      type: tag.type,
      promptEn: tag.promptEn,
      weight: tag.weight,
      enabled: tag.enabled,
      sortOrder: tag.sortOrder,
    });
    setShowAddModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个标签吗？')) return;
    
    try {
      await api.delete(`/tags/${id}`);
      alert('标签删除成功！');
      loadTags();
    } catch (error) {
      console.error('删除标签失败:', error);
      alert('删除标签失败');
    }
  };

  const handleToggleEnabled = async (id: string) => {
    try {
      await api.put(`/tags/${id}/toggle`);
      loadTags();
    } catch (error) {
      console.error('切换启用状态失败:', error);
      alert('操作失败');
    }
  };

  const resetForm = () => {
    setFormData({
      label: '',
      type: 'SCENE',
      promptEn: '',
      weight: 1.0,
      enabled: true,
      sortOrder: 0,
    });
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  // 过滤标签
  const filteredTags = selectedType === 'ALL' 
    ? tags 
    : tags.filter(tag => tag.type === selectedType);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-dark border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="cursor-pointer" onClick={() => router.push('/')}>
              <h1 className="text-2xl font-bold gradient-text">标签库管理</h1>
              <p className="text-text-light text-sm mt-1">自定义图片生成标签</p>
            </div>
            <div className="flex items-center gap-4">
              <button className="btn-secondary" onClick={() => router.push('/')}>
                返回首页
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Actions Bar */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedType('ALL')}
              className={`px-4 py-2 rounded-lg ${selectedType === 'ALL' ? 'bg-primary text-white' : 'bg-white/50 hover:bg-white/80'}`}
            >
              全部 ({tags.length})
            </button>
            {Object.entries(TAG_TYPE_LABELS).map(([type, label]) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-4 py-2 rounded-lg ${selectedType === type ? 'bg-primary text-white' : 'bg-white/50 hover:bg-white/80'}`}
              >
                {label} ({tags.filter(t => t.type === type).length})
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={handleCreateDefaults} className="btn-secondary">
              创建默认标签
            </button>
            <button
              onClick={() => {
                setEditingTag(null);
                resetForm();
                setShowAddModal(true);
              }}
              className="btn-primary"
            >
              + 添加标签
            </button>
          </div>
        </div>

        {/* Tags List */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTags.map((tag) => (
              <div
                key={tag.id}
                className={`glass-card p-4 ${tag.enabled ? '' : 'opacity-50'}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-lg text-text-primary">{tag.label}</h3>
                    <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                      {TAG_TYPE_LABELS[tag.type]}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleToggleEnabled(tag.id)}
                      className="text-xs px-2 py-1 rounded hover:bg-gray-100"
                      title={tag.enabled ? '禁用' : '启用'}
                    >
                      {tag.enabled ? '✓' : '✗'}
                    </button>
                    <button
                      onClick={() => handleEdit(tag)}
                      className="text-xs px-2 py-1 rounded hover:bg-gray-100"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(tag.id)}
                      className="text-xs px-2 py-1 rounded hover:bg-red-100 text-red-600"
                    >
                      删除
                    </button>
                  </div>
                </div>
                <p className="text-sm text-text-secondary mb-2">{tag.promptEn}</p>
                <div className="flex items-center gap-2 text-xs text-text-light">
                  <span>权重: {tag.weight}</span>
                  <span>•</span>
                  <span>排序: {tag.sortOrder}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredTags.length === 0 && !isLoading && (
          <div className="glass-card p-8 text-center">
            <div className="text-6xl mb-4">🏷️</div>
            <h3 className="text-xl font-semibold text-text-primary mb-2">
              还没有{selectedType !== 'ALL' ? TAG_TYPE_LABELS[selectedType] : ''}标签
            </h3>
            <p className="text-text-secondary mb-4">创建一些标签来丰富你的标签库</p>
            <button onClick={() => setShowAddModal(true)} className="btn-primary">
              添加第一个标签
            </button>
          </div>
        )}
      </main>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              {editingTag ? '编辑标签' : '添加新标签'}
            </h2>
            <form onSubmit={handleAddTag}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">标签名</label>
                  <input
                    type="text"
                    value={formData.label}
                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">类型</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {Object.entries(TAG_TYPE_LABELS).map(([type, label]) => (
                      <option key={type} value={type}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">英文提示词</label>
                  <input
                    type="text"
                    value={formData.promptEn}
                    onChange={(e) => setFormData({ ...formData, promptEn: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">权重</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">排序</label>
                    <input
                      type="number"
                      value={formData.sortOrder}
                      onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.enabled}
                    onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                    className="mr-2"
                  />
                  <label className="text-sm">启用此标签</label>
                </div>
              </div>
              <div className="mt-6 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingTag(null);
                    resetForm();
                  }}
                  className="btn-secondary"
                >
                  取消
                </button>
                <button type="submit" className="btn-primary">
                  {editingTag ? '保存' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
