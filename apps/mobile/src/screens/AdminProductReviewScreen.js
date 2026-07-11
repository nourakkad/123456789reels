import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api, resolveMediaUrl } from '../lib/api';
import { useI18n } from '../context/I18nContext';
import AppVideo from '../components/AppVideo';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

export default function AdminProductReviewScreen() {
  const { t } = useI18n();
  const { ds } = useTheme();
  const [products, setProducts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      setProducts(await api.getPendingProducts());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function review(id, action) {
    setBusyId(id);
    try {
      if (action === 'approve') await api.approveProduct(id);
      else await api.rejectProduct(id);
      await load();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>
      <DashboardHero
        kicker={t('adminDashboard')}
        title={t('productReview')}
        subtitle={t('productReviewSubtitle')}
      />

      {!products.length && (
        <View style={ds.emptyCard}>
          <Text style={ds.emptyTitle}>{t('noPendingProducts')}</Text>
          <Text style={ds.emptyText}>{t('noPendingProductsSubtitle')}</Text>
        </View>
      )}

      {products.map((product) => (
        <View key={product.id} style={ds.card}>
          <AppVideo
            uri={resolveMediaUrl(product.videoUrl)}
            style={ds.video}
            nativeControls
            shouldPlay={false}
            isLooping={false}
          />
          <Text style={ds.cardTitle}>{product.title}</Text>
          <Text style={ds.muted}>{product.broker?.name || t('broker')}</Text>
          {!!product.description && <Text style={ds.note}>{product.description}</Text>}
          <View style={ds.actionRow}>
            <TouchableOpacity
              style={[ds.rejectBtn, busyId === product.id && ds.btnDisabled]}
              disabled={busyId === product.id}
              onPress={() => review(product.id, 'reject')}
            >
              <Text style={ds.rejectText}>{t('reject')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[ds.approveBtn, busyId === product.id && ds.btnDisabled]}
              disabled={busyId === product.id}
              onPress={() => review(product.id, 'approve')}
            >
              <Text style={ds.btnText}>{t('approve')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScreenScroll>
  );
}
