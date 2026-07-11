import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { api, resolveMediaUrl } from '../lib/api';
import { useI18n } from '../context/I18nContext';
import AppVideo from '../components/AppVideo';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

export default function AdminBrokerProductsScreen() {
  const { brokerId, brokerName } = useRoute().params || {};
  const { t } = useI18n();
  const { ds } = useTheme();
  const [products, setProducts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!brokerId) return;
    if (isRefresh) setRefreshing(true);
    try {
      const allProducts = await api.getAllProducts();
      setProducts(allProducts.filter((product) => String(product.brokerId) === String(brokerId)));
    } finally {
      setRefreshing(false);
    }
  }, [brokerId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const stats = useMemo(() => ({
    total: products.length,
    pending: products.filter((product) => product.status === 'pending').length,
    approved: products.filter((product) => product.status === 'approved').length,
    rejected: products.filter((product) => product.status === 'rejected').length,
    sold: products.filter((product) => product.isSold).length,
  }), [products]);

  async function runAction(product, action) {
    setBusyId(product.id);
    try {
      if (action === 'approve') await api.approveProduct(product.id);
      if (action === 'reject') await api.rejectProduct(product.id, 'Rejected by admin re-review');
      if (action === 'delete') await api.deleteProduct(product.id);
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
        title={brokerName || t('brokerVideos')}
        subtitle={t('brokerVideosSubtitle')}
      />

      <View style={ds.statGrid}>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.total}</Text><Text style={ds.statLabel}>{t('products')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.pending}</Text><Text style={ds.statLabel}>{t('pending')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.approved}</Text><Text style={ds.statLabel}>{t('approved')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.sold}</Text><Text style={ds.statLabel}>{t('sold')}</Text></View>
      </View>

      {!products.length && (
        <View style={ds.emptyCard}>
          <Text style={ds.emptyTitle}>{t('noProducts')}</Text>
          <Text style={ds.emptyText}>{t('brokerNoVideos')}</Text>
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
          <View style={ds.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={ds.cardTitle}>{product.title}</Text>
              {!!product.description && <Text numberOfLines={2} style={ds.description}>{product.description}</Text>}
            </View>
            <Text style={[ds.statusBadge, product.status === 'approved' && ds.statusApproved]}>
              {t(product.status) || product.status}
            </Text>
          </View>
          {product.isSold && <Text style={[ds.soldBadge, ds.soldBadgeInline]}>{t('sold')}</Text>}
          {!!product.rejectionReason && <Text style={ds.reasonText}>{product.rejectionReason}</Text>}
          <View style={ds.actionRow}>
            <TouchableOpacity
              style={[ds.approveBtn, busyId === product.id && ds.btnDisabled]}
              disabled={busyId === product.id}
              onPress={() => runAction(product, 'approve')}
            >
              <Text style={ds.btnText}>{t('approve')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[ds.rejectBtn, busyId === product.id && ds.btnDisabled]}
              disabled={busyId === product.id}
              onPress={() => runAction(product, 'reject')}
            >
              <Text style={ds.rejectText}>{t('reject')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[ds.deleteBtnSolid, busyId === product.id && ds.btnDisabled]}
              disabled={busyId === product.id}
              onPress={() => runAction(product, 'delete')}
            >
              <Text style={ds.deleteBtnSolidText}>{t('delete')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScreenScroll>
  );
}
