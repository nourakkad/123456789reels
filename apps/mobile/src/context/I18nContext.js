import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';
import { translations } from '../lib/i18n';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState('ar');

  useEffect(() => {
    AsyncStorage.getItem('locale').then((saved) => {
      if (saved === 'ar' || saved === 'en') setLocaleState(saved);
    });
  }, []);

  const setLocale = async (l) => {
    setLocaleState(l);
    await AsyncStorage.setItem('locale', l);
    const isRTL = l === 'ar';
    if (I18nManager.isRTL !== isRTL) {
      I18nManager.allowRTL(isRTL);
      I18nManager.forceRTL(isRTL);
    }
  };

  const value = useMemo(() => ({
    locale,
    dir: locale === 'ar' ? 'rtl' : 'ltr',
    t: (key) => translations[locale][key] || key,
    setLocale,
  }), [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
