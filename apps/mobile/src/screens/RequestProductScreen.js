import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, Keyboard } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { api } from '../lib/api';
import { useRegion } from '../context/RegionContext';
import { useI18n } from '../context/I18nContext';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

export default function RequestProductScreen() {
  const { brokerId } = useRoute().params || {};
  const { regionId } = useRegion();
  const { t } = useI18n();
  const { colors, ds } = useTheme();
  const [form, setForm] = useState({ productHint: '', note: '', guestName: '', guestPhone: '' });
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!form.productHint.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    try {
      await api.createBrokerRequest({
        ...form,
        regionId,
        brokerId: brokerId || undefined,
      });
      Alert.alert('OK', t('requestSent'));
      setForm({ productHint: '', note: '', guestName: '', guestPhone: '' });
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenScroll>
      <DashboardHero
        kicker={t('requestProduct')}
        title={t('requestProduct')}
        subtitle={t('productHint')}
      />

      <View style={ds.card}>
        <TextInput
          style={ds.input}
          placeholder={t('productHint')}
          placeholderTextColor={colors.placeholder}
          returnKeyType="next"
          value={form.productHint}
          onChangeText={(v) => setForm({ ...form, productHint: v })}
        />
        <TextInput
          style={ds.input}
          placeholder={t('note')}
          placeholderTextColor={colors.placeholder}
          returnKeyType="next"
          value={form.note}
          onChangeText={(v) => setForm({ ...form, note: v })}
        />
        <TextInput
          style={ds.input}
          placeholder={t('guestName')}
          placeholderTextColor={colors.placeholder}
          returnKeyType="next"
          value={form.guestName}
          onChangeText={(v) => setForm({ ...form, guestName: v })}
        />
        <TextInput
          style={ds.input}
          placeholder={t('phonePlaceholder')}
          placeholderTextColor={colors.placeholder}
          returnKeyType="done"
          onSubmitEditing={submit}
          value={form.guestPhone}
          onChangeText={(v) => setForm({ ...form, guestPhone: v })}
          keyboardType="phone-pad"
        />
        <TouchableOpacity style={[ds.btn, loading && ds.btnDisabled]} onPress={submit} disabled={loading}>
          <Text style={ds.btnText}>{loading ? '...' : t('save')}</Text>
        </TouchableOpacity>
      </View>
    </ScreenScroll>
  );
}
