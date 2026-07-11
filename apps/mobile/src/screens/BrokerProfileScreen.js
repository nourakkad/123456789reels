import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Modal,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppVideo from '../components/AppVideo';
import { api, resolveMediaUrl } from '../lib/api';
import { formatPhoneDisplay } from '@product-reels/shared';
import { useI18n } from '../context/I18nContext';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

function BrokerAvatar({ broker, size = 88 }) {
  const { colors, ds } = useTheme();
  const uri = resolveMediaUrl(broker?.avatarUrl || '');
  const radius = size / 2;
  const imageStyle = {
    width: size,
    height: size,
    borderRadius: radius,
    backgroundColor: colors.avatarImageBg,
    borderWidth: 2,
    borderColor: colors.primary,
  };

  if (uri) {
    return <Image source={{ uri }} style={imageStyle} />;
  }

  return (
    <View style={[ds.avatarFallback, { width: size, height: size, borderRadius: radius }]}>
      <Text style={[ds.avatarInitial, { fontSize: size * 0.34 }]}>
        {(broker?.name || 'B').slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}

function openPhone(phone) {
  if (!phone) {
    Alert.alert('Error', 'No phone number available');
    return;
  }
  Linking.openURL(`tel:${phone}`);
}

function openWhatsApp(number) {
  if (!number) {
    Alert.alert('Error', 'No WhatsApp number available');
    return;
  }
  Linking.openURL(`https://wa.me/${String(number).replace(/\D/g, '')}`);
}

function ProductVideoModal({ product, broker, visible, onClose, t }) {
  const insets = useSafeAreaInsets();
  const { colors, ds } = useTheme();
  const videoUri = resolveMediaUrl(product?.videoUrl);
  const phone = product?.phone || broker?.phone;
  const whatsapp = product?.whatsapp || broker?.whatsapp;

  if (!product) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={ds.modalScreen}>
        <View style={[ds.modalHeader, { paddingTop: Math.max(insets.top, 12) }]}>
          <TouchableOpacity style={ds.modalCloseBtn} onPress={onClose} accessibilityLabel={t('cancel')}>
            <Ionicons name="close" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text numberOfLines={1} style={ds.modalTitle}>{product.title}</Text>
          <View style={ds.modalCloseBtn} />
        </View>

        <View style={ds.modalVideoWrap}>
          {videoUri ? (
            <AppVideo
              uri={videoUri}
              style={ds.modalVideo}
              shouldPlay={visible}
              isLooping
              nativeControls
              contentFit="contain"
            />
          ) : (
            <View style={ds.modalVideoFallback}>
              <Text style={ds.muted}>{t('videoError')}</Text>
            </View>
          )}
        </View>

        <View style={[ds.modalFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          {!!product.description && (
            <Text style={ds.modalDescription} numberOfLines={3}>{product.description}</Text>
          )}
          <View style={ds.contactRowFlat}>
            <TouchableOpacity style={ds.contactBtn} onPress={() => openPhone(phone)}>
              <Ionicons name="call" size={22} color={colors.onPrimary} />
              <Text style={ds.contactBtnText}>{t('call')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[ds.contactBtn, ds.contactBtnWhatsApp]}
              onPress={() => openWhatsApp(whatsapp)}
            >
              <Ionicons name="logo-whatsapp" size={22} color={colors.onPrimary} />
              <Text style={ds.contactBtnText}>{t('whatsapp')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function BrokerProfileScreen() {
  const { brokerId } = useRoute().params || {};
  const navigation = useNavigation();
  const { t } = useI18n();
  const { colors, ds } = useTheme();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!brokerId) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const next = await api.getBrokerProfile(brokerId);
      setData(next);
      if (next?.broker?.name) {
        navigation.setOptions({ title: next.broker.name });
      }
    } catch (error) {
      Alert.alert('Error', error.message);
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [brokerId, navigation]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading && !data) {
    return (
      <View style={ds.screenCenter}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!data?.broker) {
    return (
      <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>
        <View style={ds.emptyCard}>
          <Text style={ds.emptyTitle}>{t('noProducts')}</Text>
        </View>
      </ScreenScroll>
    );
  }

  const broker = data.broker;
  const products = data.products || [];

  return (
    <>
      <ScreenScroll refreshing={refreshing} onRefresh={() => load(true)}>
        <DashboardHero
          centered
          kicker={t('broker')}
          title={broker.name}
          subtitle={broker.bio || undefined}
        >
          <BrokerAvatar broker={broker} />
        </DashboardHero>

        {!!broker.bio && (
          <View style={ds.card}>
            <Text style={ds.description}>{broker.bio}</Text>
          </View>
        )}

        <View style={ds.card}>
          <Text style={ds.sectionTitle}>{t('contact')}</Text>
          <Text style={ds.contactCriticalHint}>{t('contactBrokerHint')}</Text>

          <TouchableOpacity
            style={ds.contactDetailRow}
            onPress={() => openPhone(broker.phone)}
            disabled={!broker.phone}
          >
            <Ionicons name="call" size={22} color={colors.primary} />
            <View style={ds.contactDetailBody}>
              <Text style={ds.contactDetailLabel}>{t('phone')}</Text>
              <Text style={ds.contactDetailValue}>{formatPhoneDisplay(broker.phone) || t('notProvided')}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[ds.contactDetailRow, ds.contactDetailRowLast]}
            onPress={() => openWhatsApp(broker.whatsapp)}
            disabled={!broker.whatsapp}
          >
            <Ionicons name="logo-whatsapp" size={22} color={colors.success} />
            <View style={ds.contactDetailBody}>
              <Text style={ds.contactDetailLabel}>{t('whatsapp')}</Text>
              <Text style={ds.contactDetailValue}>{formatPhoneDisplay(broker.whatsapp) || t('notProvided')}</Text>
            </View>
          </TouchableOpacity>

          <View style={[ds.contactRow, { marginTop: 12, marginBottom: 0 }]}>
            <TouchableOpacity style={ds.contactBtn} onPress={() => openPhone(broker.phone)}>
              <Ionicons name="call" size={20} color={colors.onPrimary} />
              <Text style={ds.contactBtnText}>{t('call')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[ds.contactBtn, ds.contactBtnWhatsApp]}
              onPress={() => openWhatsApp(broker.whatsapp)}
            >
              <Ionicons name="logo-whatsapp" size={20} color={colors.onPrimary} />
              <Text style={ds.contactBtnText}>{t('whatsapp')}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[ds.btn, { marginTop: 12 }]}
            onPress={() => navigation.navigate('RequestProduct', { brokerId })}
          >
            <Text style={ds.btnText}>{t('requestProduct')}</Text>
          </TouchableOpacity>
        </View>

        <Text style={ds.sectionTitle}>{t('myProducts')}</Text>
        {!products.length ? (
          <View style={ds.emptyCard}>
            <Text style={ds.emptyTitle}>{t('noProducts')}</Text>
            <Text style={ds.emptyText}>{t('brokerNoVideos')}</Text>
          </View>
        ) : (
          <View style={ds.productGrid}>
            {products.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={ds.productGridItem}
                activeOpacity={0.85}
                onPress={() => setSelectedProduct(p)}
              >
                {p.thumbnailUrl ? (
                  <Image source={{ uri: resolveMediaUrl(p.thumbnailUrl) }} style={ds.productGridThumb} />
                ) : (
                  <View style={ds.productGridPlaceholder}>
                    <Ionicons name="play-circle" size={36} color={colors.accent} />
                  </View>
                )}
                <View style={ds.productGridPlay}>
                  <Ionicons name="play" size={16} color={colors.onPrimary} />
                </View>
                {p.isSold && <Text style={[ds.soldBadge, ds.productGridSold]}>{t('sold')}</Text>}
                <Text numberOfLines={2} style={ds.productGridTitle}>{p.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScreenScroll>

      <ProductVideoModal
        product={selectedProduct}
        broker={broker}
        visible={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        t={t}
      />
    </>
  );
}
