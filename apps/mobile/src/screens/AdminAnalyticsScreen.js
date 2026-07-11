import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { api } from '../lib/api';
import { useI18n } from '../context/I18nContext';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

function countBy(items, predicate) {
  return items.filter(predicate).length;
}

export default function AdminAnalyticsScreen() {
  const { t } = useI18n();
  const { ds } = useTheme();
  const navigation = useNavigation();
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [regions, setRegions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [nextProducts, nextUsers, nextRegions] = await Promise.all([
        api.getAllProducts(),
        api.getUsers(),
        api.getAllRegions(),
      ]);
      setProducts(nextProducts);
      setUsers(nextUsers);
      setRegions(nextRegions);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const stats = useMemo(() => {
    const brokers = users.filter((user) => user.role === 'broker');
    const brokerRows = brokers.map((broker) => {
      const brokerProducts = products.filter((product) => String(product.brokerId) === String(broker.id));
      return {
        id: broker.id,
        name: broker.name || broker.email,
        active: broker.brokerProfile?.isActive !== false,
        total: brokerProducts.length,
        approved: countBy(brokerProducts, (product) => product.status === 'approved'),
        sold: countBy(brokerProducts, (product) => product.isSold),
      };
    }).sort((a, b) => b.total - a.total);

    return {
      totalProducts: products.length,
      pendingProducts: countBy(products, (product) => product.status === 'pending'),
      approvedProducts: countBy(products, (product) => product.status === 'approved'),
      rejectedProducts: countBy(products, (product) => product.status === 'rejected'),
      soldProducts: countBy(products, (product) => product.isSold),
      users: users.length,
      brokers: brokers.length,
      activeRegions: countBy(regions, (region) => region.isActive),
      brokerRows,
    };
  }, [products, regions, users]);

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>
      <DashboardHero
        kicker={t('adminDashboard')}
        title={t('analytics')}
        subtitle={t('analyticsSubtitle')}
      />

      <View style={ds.statGrid}>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.totalProducts}</Text><Text style={ds.statLabel}>{t('products')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.pendingProducts}</Text><Text style={ds.statLabel}>{t('pending')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.approvedProducts}</Text><Text style={ds.statLabel}>{t('approved')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.soldProducts}</Text><Text style={ds.statLabel}>{t('sold')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.brokers}</Text><Text style={ds.statLabel}>{t('brokers')}</Text></View>
        <View style={ds.statCardSolid}><Text style={ds.statValue}>{stats.activeRegions}</Text><Text style={ds.statLabel}>{t('activeRegions')}</Text></View>
      </View>

      <Text style={ds.sectionTitleSpaced}>{t('brokerAnalytics')}</Text>
      {stats.brokerRows.map((broker) => (
        <View key={broker.id} style={ds.brokerCard}>
          <View style={ds.brokerHeader}>
            <View>
              <TouchableOpacity
                onPress={() => navigation.navigate('AdminBrokerProducts', { brokerId: broker.id, brokerName: broker.name })}
              >
                <Text style={ds.brokerName}>{broker.name}</Text>
              </TouchableOpacity>
              <Text style={ds.muted}>{broker.active ? t('active') : t('inactive')}</Text>
            </View>
            <Text style={ds.totalBadge}>{broker.total}</Text>
          </View>
          <View style={ds.brokerStats}>
            <Text style={ds.miniStat}>{t('approved')}: {broker.approved}</Text>
            <Text style={ds.miniStat}>{t('sold')}: {broker.sold}</Text>
          </View>
        </View>
      ))}
    </ScreenScroll>
  );
}
