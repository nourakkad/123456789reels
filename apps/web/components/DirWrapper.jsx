'use client';

import { useI18n } from '../lib/i18n';

export function DirWrapper({ children }) {
  const { dir } = useI18n();
  return <div dir={dir}>{children}</div>;
}
