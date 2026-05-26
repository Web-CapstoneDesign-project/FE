import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getAccessToken, getRefreshToken, request } from '../services/apiClient';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  // localStorage에서 테마 설정 가져오기, 기본값은 'dark'
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme || 'dark';
  });

  // 테마 변경 시 localStorage 저장 및 document에 클래스 적용
  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    let mounted = true;

    const syncThemeFromServer = async () => {
      if (!getAccessToken() && !getRefreshToken()) return;

      try {
        const settings = await request('/api/users/me/settings', { method: 'GET' });
        if (!mounted || typeof settings?.darkModeEnabled !== 'boolean') return;
        setTheme(settings.darkModeEnabled ? 'dark' : 'light');
      } catch {
        // Keep the local theme if server settings are unavailable.
      }
    };

    syncThemeFromServer();
    window.addEventListener('studyapp:settings-updated', syncThemeFromServer);

    return () => {
      mounted = false;
      window.removeEventListener('studyapp:settings-updated', syncThemeFromServer);
    };
  }, []);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'dark' ? 'light' : 'dark');
  };

  const setThemeMode = useCallback((nextTheme) => {
    if (nextTheme === 'dark' || nextTheme === 'light') {
      setTheme(nextTheme);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error(' ThemeProvider 내에서 useTheme을 사용해야 합니다');
  }
  return context;
}
