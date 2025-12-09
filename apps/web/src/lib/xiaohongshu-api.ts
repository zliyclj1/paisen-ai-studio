import { api } from './api';

/**
 * 小红书API客户端
 */
export const xiaohongshuApi = {
  /**
   * 检查小红书登录状态
   */
  checkLoginStatus: async () => {
    const response = await api.get('/xiaohongshu/login-status');
    return response.data;
  },

  /**
   * 获取小红书登录二维码
   */
  getQRCode: async () => {
    const response = await api.get('/xiaohongshu/qr-code');
    return response.data;
  },

  /**
   * 获取小红书Cookie
   */
  getCookie: async () => {
    const response = await api.get('/xiaohongshu/cookie');
    return response.data;
  },

  /**
   * 发布到小红书
   */
  publish: async (data: {
    title: string;
    content: string;
    images: string[];
    tags?: string[];
  }) => {
    const response = await api.post('/xiaohongshu/publish', data);
    return response.data;
  },

  /**
   * 导航到指定URL
   */
  navigate: async (url: string) => {
    const response = await api.post('/xiaohongshu/navigate', { url });
    return response.data;
  },
};
