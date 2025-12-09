import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import FormData from 'form-data';
import axios from 'axios';

export interface ImageUploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

@Injectable()
export class ImageUploadService {
  private readonly logger = new Logger(ImageUploadService.name);
  private readonly imgbbApiKey = process.env.IMGBB_API_KEY;

  /**
   * 上传图片到ImgBB
   */
  async uploadToImgBB(imagePath: string): Promise<ImageUploadResult> {
    try {
      // 检查API key
      if (!this.imgbbApiKey || this.imgbbApiKey === 'your-imgbb-api-key-here') {
        const errorMsg = '未配置有效的ImgBB API key。请在.env文件中设置IMGBB_API_KEY';
        this.logger.warn(`⚠️  ${errorMsg}`);
        this.logger.warn('   获取方法: https://imgbb.com/ 注册并访问 https://api.imgbb.com/');
        return {
          success: false,
          error: errorMsg,
        };
      }

      this.logger.log(`📤 上传图片到ImgBB: ${imagePath}`);

      // 读取图片文件
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');

      // 创建表单数据
      const formData = new FormData();
      formData.append('image', base64Image);

      // 发送请求到ImgBB
      const response = await axios.post(
        `https://api.imgbb.com/1/upload?key=${this.imgbbApiKey}`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000,
        }
      );

      if (response.data.success) {
        const url = response.data.data.url;
        this.logger.log(`✅ 图片上传成功: ${url}`);
        return {
          success: true,
          url,
        };
      } else {
        throw new Error('ImgBB API返回失败');
      }
    } catch (error) {
      this.logger.error('❌ 上传到ImgBB失败:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * 上传图片到图床(自动选择可用的服务)
   */
  async uploadImage(imagePath: string): Promise<ImageUploadResult> {
    // 验证文件是否存在
    if (!fs.existsSync(imagePath)) {
      return {
        success: false,
        error: '图片文件不存在',
      };
    }

    // 尝试上传到ImgBB
    const result = await this.uploadToImgBB(imagePath);

    if (!result.success) {
      this.logger.warn('ImgBB上传失败,可以配置其他图床服务');
    }

    return result;
  }

  /**
   * 批量上传图片
   */
  async uploadMultipleImages(imagePaths: string[]): Promise<ImageUploadResult[]> {
    const results: ImageUploadResult[] = [];

    for (const imagePath of imagePaths) {
      const result = await this.uploadImage(imagePath);
      results.push(result);
    }

    return results;
  }
}
