/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Apple 风格配色 - 冷色调
        primary: '#007AFF',      // 苹果蓝
        secondary: '#34C759',    // 苹果绿
        accent: '#5AC8FA',       // 浅蓝色
        gray: {
          50: '#F5F5F7',
          100: '#EAEAF0',
          200: '#D1D1D6',
          300: '#C7C7CC',
          400: '#AEAEB2',
          500: '#8E8E93',
          600: '#636366',
          700: '#48484A',
          800: '#3C3C43',
          900: '#1C1C1E',
        },
        bg: {
          primary: '#F5F5F7',    // 背景主色
          secondary: '#EAEAF0',  // 背景次色
          glass: 'rgba(255, 255, 255, 0.6)', // 毛玻璃背景
        },
        text: {
          primary: '#1C1C1E',    // 深色文字
          secondary: '#3C3C43',  // 中等深度文字
          light: '#8E8E93',      // 浅色文字
          muted: 'rgba(60, 60, 67, 0.6)', // 半透明文字
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'PingFang SC', 'SF Pro Display', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
        apple: '20px',
      },
      boxShadow: {
        'glass': '0 4px 12px rgba(0, 0, 0, 0.08)',
        'glass-hover': '0 8px 24px rgba(0, 0, 0, 0.12)',
        'apple': '0 4px 12px rgba(0, 0, 0, 0.08)',
        'apple-lg': '0 8px 24px rgba(0, 0, 0, 0.12)',
      },
      borderRadius: {
        'apple': '12px',
        'apple-lg': '16px',
      },
    },
  },
  plugins: [],
};
