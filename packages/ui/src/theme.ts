export const theme = {
  colors: {
    primary: '#FF007A',
    secondary: '#00D9FF',
    dark: '#0B0B0D',
    darkGray: '#1A1A1C',
    mediumGray: '#2A2A2C',
    lightGray: '#9A9A9C',
    white: '#FFFFFF',
    success: '#00D97E',
    error: '#FF3860',
    warning: '#FFD700',
  },
  fonts: {
    main: "'Inter', 'PingFang SC', 'Helvetica Neue', Arial, sans-serif",
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },
  borderRadius: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    full: '9999px',
  },
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.15)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.2)',
    glow: '0 0 20px rgba(255, 0, 122, 0.3)',
  },
};

export type Theme = typeof theme;
