import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createDs, getColors } from '../theme/dashboard';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'themePreference';

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'system' || saved === 'light' || saved === 'dark') {
        setPreferenceState(saved);
      }
      setReady(true);
    });
  }, []);

  const isDark = useMemo(() => {
    if (preference === 'light') return false;
    if (preference === 'dark') return true;
    return systemScheme !== 'light';
  }, [preference, systemScheme]);

  const colors = useMemo(() => getColors(isDark), [isDark]);
  const ds = useMemo(() => createDs(colors), [colors]);

  const setThemePreference = async (next) => {
    if (next !== 'system' && next !== 'light' && next !== 'dark') return;
    setPreferenceState(next);
    await AsyncStorage.setItem(STORAGE_KEY, next);
  };

  const value = useMemo(() => ({
    colors,
    ds,
    isDark,
    themePreference: preference,
    setThemePreference,
    ready,
  }), [colors, ds, isDark, preference, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
