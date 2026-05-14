'use client';

import { App, ConfigProvider, theme } from 'antd';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const THEME_KEY = 'jadwal-solat-theme';

interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({ isDark: true, toggleTheme: () => {} });

export function useTheme() {
  return useContext(ThemeContext);
}

function AntdProvider({ children }: { children: ReactNode }) {
  const { isDark } = useTheme();
  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: '#c9a84c',
          borderRadius: 12,
          ...(isDark
            ? {
                colorBgContainer: '#1a1d2e',
                colorBgElevated: '#1a1d2e',
                colorBorder: '#2e3250',
                colorText: '#e2e8f0',
                colorTextSecondary: '#94a3b8',
              }
            : {}),
        },
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved !== null) {
      setIsDark(saved === 'dark');
    } else {
      setIsDark(window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
      return next;
    });
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      <AntdProvider>{children}</AntdProvider>
    </ThemeContext.Provider>
  );
}
