'use client';

import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';

export function ThemePicker() {
  const { t } = useI18n();
  const { themePreference, setThemePreference } = useTheme();

  const options = [
    { id: 'system', label: t('themeSystem') },
    { id: 'light', label: t('themeLight') },
    { id: 'dark', label: t('themeDark') },
  ];

  return (
    <div className="chip-row">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={`chip${themePreference === option.id ? ' chip-active' : ''}`}
          onClick={() => setThemePreference(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
