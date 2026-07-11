import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, Keyboard } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useRegion } from '../context/RegionContext';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';
import ThemePicker from '../components/ThemePicker';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function AdminSettingsScreen() {
  const { user, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { colors, ds } = useTheme();
  const { reloadRegions } = useRegion();
  const [regions, setRegions] = useState([]);
  const [users, setUsers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [regionForm, setRegionForm] = useState({ nameEn: '', nameAr: '', slug: '' });

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [nextRegions, nextUsers] = await Promise.all([api.getAllRegions(), api.getUsers()]);
      setRegions(nextRegions);
      setUsers(nextUsers);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function addRegion() {
    const nameEn = regionForm.nameEn.trim();
    const nameAr = regionForm.nameAr.trim();
    const slug = slugify(regionForm.slug || nameEn);
    if (!nameEn || !nameAr || !slug) return;

    try {
      await api.createRegion({ nameEn, nameAr, slug });
      setRegionForm({ nameEn: '', nameAr: '', slug: '' });
      await load();
      await reloadRegions();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  }

  async function toggleRegion(region) {
    setBusyId(region._id);
    try {
      await api.updateRegion(region._id, { isActive: !region.isActive });
      await load();
      await reloadRegions();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleBroker(broker) {
    setBusyId(broker.id);
    try {
      const active = broker.brokerProfile?.isActive !== false;
      await api.updateUser(broker.id, { brokerProfile: { isActive: !active } });
      await load();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setBusyId(null);
    }
  }

  const brokers = users.filter((nextUser) => nextUser.role === 'broker');

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>
      <DashboardHero
        kicker={t('adminDashboard')}
        title={t('appSettings')}
        subtitle={user?.email}
      />

      <View style={ds.card}>
        <Text style={ds.sectionTitle}>{t('language')}</Text>
        <View style={ds.row}>
          <TouchableOpacity style={[ds.chip, locale === 'ar' && ds.chipActive]} onPress={() => setLocale('ar')}>
            <Text style={locale === 'ar' ? ds.chipTextActive : ds.chipText}>عربي</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[ds.chip, locale === 'en' && ds.chipActive]} onPress={() => setLocale('en')}>
            <Text style={locale === 'en' ? ds.chipTextActive : ds.chipText}>EN</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={ds.card}>
        <Text style={ds.sectionTitle}>{t('theme')}</Text>
        <ThemePicker />
      </View>

      <View style={ds.card}>
        <Text style={ds.sectionTitle}>{t('regions')}</Text>
        <TextInput
          style={ds.input}
          placeholder={t('regionNameEn')}
          placeholderTextColor={colors.placeholder}
          value={regionForm.nameEn}
          onChangeText={(nameEn) => setRegionForm((current) => ({ ...current, nameEn }))}
        />
        <TextInput
          style={ds.input}
          placeholder={t('regionNameAr')}
          placeholderTextColor={colors.placeholder}
          value={regionForm.nameAr}
          onChangeText={(nameAr) => setRegionForm((current) => ({ ...current, nameAr }))}
        />
        <TextInput
          style={ds.input}
          placeholder={t('slug')}
          placeholderTextColor={colors.placeholder}
          value={regionForm.slug}
          onChangeText={(slug) => setRegionForm((current) => ({ ...current, slug }))}
          autoCapitalize="none"
        />
        <TouchableOpacity style={ds.btn} onPress={addRegion}>
          <Text style={ds.btnText}>{t('addRegion')}</Text>
        </TouchableOpacity>

        {regions.map((region) => (
          <View key={region._id} style={ds.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={ds.settingTitle}>{region.nameEn}</Text>
              <Text style={ds.muted}>{region.nameAr} - {region.slug}</Text>
            </View>
            <TouchableOpacity
              style={[ds.toggleBtn, region.isActive ? ds.toggleActive : ds.toggleInactive]}
              disabled={busyId === region._id}
              onPress={() => toggleRegion(region)}
            >
              <Text style={ds.toggleText}>{region.isActive ? t('active') : t('inactive')}</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={ds.card}>
        <Text style={ds.sectionTitle}>{t('brokers')}</Text>
        {brokers.map((broker) => {
          const active = broker.brokerProfile?.isActive !== false;
          return (
            <View key={broker.id} style={ds.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={ds.settingTitle}>{broker.name || broker.email}</Text>
                <Text style={ds.muted}>{broker.phone || broker.email}</Text>
              </View>
              <TouchableOpacity
                style={[ds.toggleBtn, active ? ds.toggleActive : ds.toggleInactive]}
                disabled={busyId === broker.id}
                onPress={() => toggleBroker(broker)}
              >
                <Text style={ds.toggleText}>{active ? t('active') : t('inactive')}</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      <TouchableOpacity style={ds.logout} onPress={logout}>
        <Text style={ds.logoutText}>{t('logout')}</Text>
      </TouchableOpacity>
    </ScreenScroll>
  );
}
