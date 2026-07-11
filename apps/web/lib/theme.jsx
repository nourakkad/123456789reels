'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'themePreference';

function resolveIsDark(preference) {
  if (preference === 'light') return false;
  if (preference === 'dark') return true;
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState('system');
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'system' || saved === 'light' || saved === 'dark') {
      setPreferenceState(saved);
    }
  }, []);

  useEffect(() => {
    const nextIsDark = resolveIsDark(preference);
    setIsDark(nextIsDark);
    document.documentElement.dataset.theme = nextIsDark ? 'dark' : 'light';

    if (preference !== 'system') return undefined;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const systemDark = media.matches;
      setIsDark(systemDark);
      document.documentElement.dataset.theme = systemDark ? 'dark' : 'light';
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [preference]);

  const setThemePreference = (next) => {
    if (next !== 'system' && next !== 'light' && next !== 'dark') return;
    setPreferenceState(next);
    localStorage.setItem(STORAGE_KEY, next);
  };

  const value = useMemo(() => ({
    isDark,
    themePreference: preference,
    setThemePreference,
  }), [isDark, preference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
