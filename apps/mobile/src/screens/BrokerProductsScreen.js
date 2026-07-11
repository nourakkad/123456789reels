import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api, resolveMediaUrl } from '../lib/api';
import { useI18n } from '../context/I18nContext';
import AppVideo from '../components/AppVideo';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

export default function BrokerProductsScreen() {
  const { t } = useI18n();
  const { ds } = useTheme();
  const [products, setProducts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const activeCount = products.filter((product) => product.status === 'approved' && !product.isSold).length;
  const soldCount = products.filter((product) => product.isSold).length;

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      setProducts(await api.getMyProducts());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function remove(id) {
    try {
      await api.deleteProduct(id);
      await load();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  }

  async function markSold(id) {
    try {
      await api.markProductSold(id);
      await load();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  }

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>
      <DashboardHero
        kicker={t('brokerDashboard')}
        title={t('myProducts')}
        subtitle={t('manageProductsSubtitle')}
      >
        <View style={ds.statsRow}>
          <View style={ds.statCard}>
            <Text style={ds.statValue}>{activeCount}</Text>
            <Text style={ds.statLabel}>{t('approved')}</Text>
          </View>
          <View style={ds.statCard}>
            <Text style={ds.statValue}>{soldCount}</Text>
            <Text style={ds.statLabel}>{t('sold')}</Text>
          </View>
          <View style={ds.statCard}>
            <Text style={ds.statValue}>{products.length}</Text>
            <Text style={ds.statLabel}>{t('myProducts')}</Text>
          </View>
        </View>
      </DashboardHero>

      {!products.length && (
        <View style={ds.emptyCard}>
          <Text style={ds.emptyTitle}>{t('noProducts')}</Text>
          <Text style={ds.emptyText}>{t('emptyProductsSubtitle')}</Text>
        </View>
      )}

      {products.map((p) => (
        <View key={p.id} style={ds.card}>
          <AppVideo
            uri={resolveMediaUrl(p.videoUrl)}
            style={ds.video}
            nativeControls
            shouldPlay={false}
            isLooping={false}
          />
          <View style={ds.cardBody}>
            <Text style={ds.cardTitle}>{p.title}</Text>
            {!!p.description && <Text numberOfLines={2} style={ds.description}>{p.description}</Text>}
          </View>
          <View style={ds.metaRow}>
            <Text style={[ds.statusBadge, p.status === 'approved' && ds.statusApproved]}>
              {t(p.status) || p.status}
            </Text>
            {p.isSold && <Text style={ds.soldBadge}>{t('sold')}</Text>}
          </View>
          <View style={ds.actionRow}>
            <TouchableOpacity
              style={[ds.soldBtn, p.isSold && ds.soldBtnDisabled]}
              onPress={() => markSold(p.id)}
              disabled={p.isSold}
            >
              <Text style={ds.btnText}>{t('markSold')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={ds.deleteBtn} onPress={() => remove(p.id)}>
              <Text style={ds.deleteText}>{t('delete')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScreenScroll>
  );
}
