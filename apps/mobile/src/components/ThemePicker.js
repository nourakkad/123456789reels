import React from 'react';
import { TouchableOpacity, Text, View } from 'react-native';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';

export default function ThemePicker() {
  const { t } = useI18n();
  const { ds, themePreference, setThemePreference } = useTheme();

  const options = [
    { id: 'system', label: t('themeSystem') },
    { id: 'light', label: t('themeLight') },
    { id: 'dark', label: t('themeDark') },
  ];

  return (
    <View style={ds.row}>
      {options.map((option) => {
        const active = themePreference === option.id;
        return (
          <TouchableOpacity
            key={option.id}
            style={[ds.chip, active && ds.chipActive]}
            onPress={() => setThemePreference(option.id)}
          >
            <Text style={active ? ds.chipTextActive : ds.chipText}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
