import React, { useCallback, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useRegion } from '../context/RegionContext';
import { useI18n } from '../context/I18nContext';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

export default function RegionScreen() {
  const { regions, regionId, setRegionId, reloadRegions } = useRegion();
  const { t, locale } = useI18n();
  const { ds } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reloadRegions();
    } finally {
      setRefreshing(false);
    }
  }, [reloadRegions]);

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={onRefresh}>
      <DashboardHero
        kicker={t('regions')}
        title={t('selectRegion')}
        subtitle={t('orderArea')}
      />

      <Text style={ds.sectionTitle}>{t('regions')}</Text>
      {regions.map((r) => {
        const name = locale === 'ar' ? r.nameAr : r.nameEn;
        const selected = r._id === regionId;
        return (
          <TouchableOpacity
            key={r._id}
            style={[ds.listItem, selected && ds.listItemActive]}
            onPress={() => setRegionId(r._id)}
          >
            <Text style={ds.listItemText}>{name}</Text>
          </TouchableOpacity>
        );
      })}
    </ScreenScroll>
  );
}
