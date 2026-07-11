import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  RefreshControl,
  Image,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppVideo from '../components/AppVideo';
import { useI18n } from '../context/I18nContext';
import { useRegion } from '../context/RegionContext';
import { useAuth } from '../context/AuthContext';
import { api, resolveMediaUrl } from '../lib/api';
import { useTheme } from '../context/ThemeContext';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'B';
}

function Avatar({ broker, size = 54 }) {
  const uri = resolveMediaUrl(broker?.avatarUrl || '');
  if (uri) {
    return <Image source={{ uri }} style={[styles.avatarImage, { width: size, height: size, borderRadius: size / 2 }]} />;
  }

  return (
    <View style={[styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={styles.avatarText}>{getInitials(broker?.name)}</Text>
    </View>
  );
}

function ReelItem({
  item,
  isActive,
  screenFocused,
  itemHeight,
  bottomInset,
  t,
  onProfile,
}) {
  const [videoError, setVideoError] = useState(false);
  const [paused, setPaused] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const videoUri = resolveMediaUrl(item.videoUrl);

  const handleDurationChange = useCallback((nextDurationMs) => {
    setDurationMs(nextDurationMs);
  }, []);

  useEffect(() => {
    setShowSwipeHint(false);
    if (!isActive || !durationMs) return undefined;

    const timeout = setTimeout(() => setShowSwipeHint(true), durationMs + 10000);
    return () => clearTimeout(timeout);
  }, [durationMs, isActive, item.id]);

  const broker = item.broker || {};

  return (
    <View style={[styles.reelContainer, { height: itemHeight }]}>
      {videoError ? (
        <View style={styles.videoFallback}>
          <Text style={styles.videoErrorText}>{t('videoError')}</Text>
        </View>
      ) : (
        <AppVideo
          uri={videoUri}
          style={styles.video}
          shouldPlay={screenFocused && isActive && !paused}
          isLooping
          onDurationChange={handleDurationChange}
          onError={() => setVideoError(true)}
        />
      )}

      <View style={styles.scrim} />

      <Pressable style={styles.playArea} onPress={() => setPaused((value) => !value)}>
        {paused && (
          <View style={styles.playButton}>
            <Ionicons name="play" size={58} color="#fff" />
          </View>
        )}
      </Pressable>

      {showSwipeHint && (
        <View style={styles.swipeHint}>
          <Text style={styles.swipeHintText}>{t('swipeDown')}</Text>
          <Ionicons name="chevron-down" size={34} color="#fff" />
        </View>
      )}

      <View style={[styles.brokerBlock, { bottom: Math.max(bottomInset + 116, 124) }]}>
        <TouchableOpacity onPress={() => broker.id && onProfile(broker.id, broker.name)} accessibilityLabel={t('brokerAccount')}>
          <Avatar broker={broker} />
        </TouchableOpacity>
        <View style={styles.brokerTextBlock}>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={styles.title}>{item.title}</Text>
          </View>
          <Text
            numberOfLines={bioExpanded ? 5 : 1}
            style={[styles.description, bioExpanded && styles.descriptionExpanded]}
            onPress={() => setBioExpanded((value) => !value)}
          >
            {broker.bio || item.description || broker.name || t('brokerAccount')}
          </Text>
        </View>
      </View>
    </View>
  );
}

function LocationModal({
  visible,
  regions,
  regionId,
  locale,
  t,
  onSelect,
  onClose,
}) {
  const { colors } = useTheme();
  const ui = useMemo(() => createUiStyles(colors), [colors]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={ui.sheet}>
          <Text style={ui.sheetTitle}>{t('selectRegion')}</Text>
          {regions.map((region) => {
            const selected = region._id === regionId;
            return (
              <TouchableOpacity
                key={region._id}
                style={[ui.sheetItem, selected && ui.sheetItemActive]}
                onPress={() => onSelect(region._id)}
              >
                <Text style={[ui.sheetItemText, selected && { color: colors.onPrimary }]}>{locale === 'ar' ? region.nameAr : region.nameEn}</Text>
                {selected && <Ionicons name="checkmark" size={20} color={colors.onPrimary} />}
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function OrderModal({
  visible,
  regions,
  regionId,
  locale,
  t,
  phone,
  setPhone,
  details,
  setDetails,
  selectedRegionId,
  setSelectedRegionId,
  loading,
  onSubmit,
  onClose,
}) {
  const { colors } = useTheme();
  const ui = useMemo(() => createUiStyles(colors), [colors]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.modalBackdropPressable} onPress={onClose}>
          <Pressable style={ui.sheet}>
            <Text style={ui.sheetTitle}>{t('orderTitle')}</Text>
            <Text style={ui.inputLabel}>{t('orderArea')}</Text>
            <View style={ui.regionWrap}>
              {regions.map((region) => {
                const active = region._id === selectedRegionId;
                return (
                  <TouchableOpacity
                    key={region._id}
                    style={[ui.orderRegionChip, active && ui.orderRegionChipActive]}
                    onPress={() => setSelectedRegionId(region._id)}
                  >
                    <Text style={[ui.orderRegionText, active && { color: colors.onPrimary }]}>{locale === 'ar' ? region.nameAr : region.nameEn}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={ui.inputLabel}>{t('orderPhone')}</Text>
            <TextInput
              style={ui.orderInput}
              value={phone}
              onChangeText={setPhone}
              placeholder={t('phonePlaceholder')}
              placeholderTextColor={colors.placeholder}
              keyboardType="phone-pad"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />
            <Text style={ui.inputLabel}>{t('orderDetails')}</Text>
            <TextInput
              style={[ui.orderInput, ui.orderDetailsInput]}
              value={details}
              onChangeText={setDetails}
              placeholder={t('orderDetailsPlaceholder')}
              placeholderTextColor={colors.placeholder}
              multiline
              textAlignVertical="top"
              returnKeyType="done"
            />
            <TouchableOpacity style={[ui.submitOrder, loading && ui.submitOrderDisabled]} onPress={onSubmit} disabled={loading}>
              <Text style={ui.submitOrderText}>{loading ? '...' : t('sendOrder')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function ReelsScreen() {
  const { t, locale, setLocale } = useI18n();
  const { regions, regionId, setRegionId, selectedRegion } = useRegion();
  const { user } = useAuth();
  const navigation = useNavigation();
  const isScreenFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const windowHeight = Dimensions.get('window').height;
  const itemHeight = windowHeight;
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [locationVisible, setLocationVisible] = useState(false);
  const [orderVisible, setOrderVisible] = useState(false);
  const [orderPhone, setOrderPhone] = useState('');
  const [orderDetails, setOrderDetails] = useState('');
  const [orderRegionId, setOrderRegionId] = useState(regionId);
  const [orderLoading, setOrderLoading] = useState(false);
  const { colors } = useTheme();
  const ui = useMemo(() => createUiStyles(colors), [colors]);

  const activeProduct = products[activeIndex];
  const isAdmin = user?.role === 'admin';
  const isBroker = user?.role === 'broker';
  const locationLabel = useMemo(() => {
    if (!selectedRegion) return 'Location';
    return locale === 'ar' ? selectedRegion.nameAr : selectedRegion.nameEn;
  }, [locale, selectedRegion]);

  useEffect(() => {
    setOrderRegionId(regionId);
  }, [regionId]);

  const load = useCallback(async (isRefresh = false) => {
    if (!regionId) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await api.getReels(regionId);
      setProducts(data);
      setActiveIndex(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [regionId]);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        setLocationVisible(false);
        setOrderVisible(false);
      };
    }, [load]),
  );

  const onRefresh = useCallback(() => load(true), [load]);

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems?.[0]?.index != null) setActiveIndex(viewableItems[0].index);
  }).current;

  const openPhone = useCallback(() => {
    const phone = activeProduct?.phone || activeProduct?.broker?.phone;
    if (!phone) {
      Alert.alert('Error', 'No phone number available');
      return;
    }
    Linking.openURL(`tel:${phone}`);
  }, [activeProduct]);

  const openWhatsApp = useCallback(() => {
    const whatsapp = activeProduct?.whatsapp || activeProduct?.broker?.whatsapp;
    if (!whatsapp) {
      Alert.alert('Error', 'No WhatsApp number available');
      return;
    }
    Linking.openURL(`https://wa.me/${String(whatsapp).replace(/\D/g, '')}`);
  }, [activeProduct]);

  const submitOrder = useCallback(async () => {
    if (!orderRegionId || !orderPhone.trim() || !orderDetails.trim()) {
      Alert.alert('Error', 'Please choose area, add contact number, and write order details');
      return;
    }

    setOrderLoading(true);
    try {
      await api.createBrokerRequest({
        productHint: activeProduct?.title || orderDetails.trim().slice(0, 120),
        note: orderDetails.trim(),
        regionId: orderRegionId,
        brokerId: activeProduct?.broker?.id,
        guestPhone: orderPhone.trim(),
      });
      setOrderVisible(false);
      setOrderPhone('');
      setOrderDetails('');
      Alert.alert('OK', t('requestSent'));
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setOrderLoading(false);
    }
  }, [activeProduct, orderDetails, orderPhone, orderRegionId, t]);

  const openAccount = useCallback(() => {
    if (isAdmin) {
      navigation.navigate('Main', { screen: 'AdminAnalytics' });
      return;
    }

    if (isBroker) {
      navigation.navigate('Main', { screen: 'BrokerProducts' });
      return;
    }

    if (user) {
      navigation.navigate('Main', { screen: 'Profile' });
      return;
    }

    navigation.navigate('Account');
  }, [isAdmin, isBroker, navigation, user]);

  const noProductActions = useCallback(() => {
    Alert.alert(t('noProducts'), t('emptyReelsHint'));
  }, [t]);

  const handleContact = useCallback(() => {
    if (!activeProduct) {
      noProductActions();
      return;
    }
    openPhone();
  }, [activeProduct, noProductActions, openPhone]);

  const handleWhatsApp = useCallback(() => {
    if (!activeProduct) {
      noProductActions();
      return;
    }
    openWhatsApp();
  }, [activeProduct, noProductActions, openWhatsApp]);

  const chrome = (
    <>
      <View style={[styles.topBar, { top: Math.max(insets.top + 10, 18) }]}>
        <TouchableOpacity style={styles.roundIcon} onPress={openAccount} accessibilityLabel={t('becomeBroker')}>
          <Ionicons name="person" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.locationButton} onPress={() => setLocationVisible(true)}>
          <Text numberOfLines={1} style={styles.locationText}>{locationLabel}</Text>
          <Ionicons name="chevron-down" size={18} color="#d4d4d8" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.globeButton} onPress={() => setLocale(locale === 'ar' ? 'en' : 'ar')} accessibilityLabel={t('language')}>
          <Ionicons name="globe-outline" size={30} color="#fff" />
        </TouchableOpacity>
      </View>
      <View style={[styles.bottomActions, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <TouchableOpacity style={styles.bottomAction} onPress={handleContact}>
          <Ionicons name="call" size={34} color="#5b5cf6" />
          <Text style={[styles.bottomActionText, ui.contactText]}>{t('contact')}</Text>
        </TouchableOpacity>
        <View style={styles.bottomDivider} />
        <TouchableOpacity style={styles.bottomAction} onPress={() => setOrderVisible(true)}>
          <Ionicons name="bag-handle-outline" size={34} color="#fff" />
          <Text style={styles.bottomActionText}>{t('order')}</Text>
        </TouchableOpacity>
        <View style={styles.bottomDivider} />
        <TouchableOpacity style={styles.bottomAction} onPress={handleWhatsApp}>
          <Ionicons name="logo-whatsapp" size={34} color="#fff" />
          <Text style={styles.bottomActionText}>{t('whatsapp')}</Text>
        </TouchableOpacity>
      </View>
      <LocationModal
        visible={locationVisible}
        regions={regions}
        regionId={regionId}
        locale={locale}
        t={t}
        onClose={() => setLocationVisible(false)}
        onSelect={async (id) => {
          await setRegionId(id);
          setLocationVisible(false);
        }}
      />
      <OrderModal
        visible={orderVisible}
        regions={regions}
        regionId={regionId}
        locale={locale}
        t={t}
        phone={orderPhone}
        setPhone={setOrderPhone}
        details={orderDetails}
        setDetails={setOrderDetails}
        selectedRegionId={orderRegionId}
        setSelectedRegionId={setOrderRegionId}
        loading={orderLoading}
        onSubmit={submitOrder}
        onClose={() => setOrderVisible(false)}
      />
    </>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.screen}>
        <View style={styles.emptyState}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
        {chrome}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {products.length > 0 ? (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={itemHeight}
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 80 }}
          getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7c3aed" colors={['#7c3aed']} />
          }
          renderItem={({ item, index }) => (
            <ReelItem
              item={item}
              isActive={index === activeIndex}
              screenFocused={isScreenFocused}
              itemHeight={itemHeight}
              bottomInset={insets.bottom}
              t={t}
              onProfile={(id, name) => navigation.navigate('BrokerProfile', { brokerId: id, brokerName: name })}
            />
          )}
          contentContainerStyle={{ paddingBottom: insets.bottom }}
        />
      ) : (
        <View style={[styles.emptyState, { minHeight: itemHeight }]}>
          <Ionicons name="film-outline" size={56} color="#71717a" />
          <Text style={styles.emptyStateTitle}>{t('noProducts')}</Text>
          <Text style={styles.emptyStateSubtitle}>{t('emptyReelsHint')}</Text>
          <TouchableOpacity style={ui.refreshBtn} onPress={onRefresh} disabled={refreshing}>
            <Text style={ui.refreshBtnText}>{refreshing ? '...' : t('refresh')}</Text>
          </TouchableOpacity>
        </View>
      )}
      {chrome}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  reelContainer: { backgroundColor: '#000' },
  video: { ...StyleSheet.absoluteFillObject },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.20)' },
  videoFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
  },
  videoErrorText: { color: '#a1a1aa', fontSize: 14 },
  topBar: {
    position: 'absolute',
    left: 22,
    right: 22,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  roundIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(8, 12, 24, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  globeButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 190,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(8, 12, 24, 0.44)',
  },
  locationText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  playArea: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.74)',
  },
  swipeHint: {
    position: 'absolute',
    bottom: 238,
    alignSelf: 'center',
    alignItems: 'center',
  },
  swipeHintText: { color: '#fff', textTransform: 'uppercase', fontSize: 12, fontWeight: '700', opacity: 0.86 },
  brokerBlock: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 124,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarImage: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.88)',
    backgroundColor: '#111',
  },
  avatarFallback: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.88)',
    backgroundColor: '#1d1d32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '800' },
  brokerTextBlock: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  title: { color: '#fff', fontSize: 21, fontWeight: '800', maxWidth: '88%' },
  description: { color: '#e4e4e7', fontSize: 15, marginTop: 4 },
  descriptionExpanded: {
    backgroundColor: 'rgba(0,0,0,0.38)',
    borderRadius: 10,
    lineHeight: 21,
    marginTop: 6,
    padding: 8,
  },
  bottomActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 8, 18, 0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.09)',
    paddingTop: 10,
  },
  bottomAction: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  bottomActionText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  bottomDivider: { width: 1, height: 52, backgroundColor: 'rgba(255,255,255,0.10)' },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  modalBackdropPressable: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  emptyState: {
    flex: 1,
    backgroundColor: '#0f0f12',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 120,
  },
  emptyStateTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    color: '#a1a1aa',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 20,
    textAlign: 'center',
  },
});

function createUiStyles(colors) {
  return StyleSheet.create({
  contactText: { color: colors.accent },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '900', marginBottom: 14 },
  sheetItem: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.input,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetItemActive: { backgroundColor: colors.primary, borderColor: colors.accent },
  sheetItemText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  inputLabel: { color: colors.muted, marginTop: 8, marginBottom: 8, fontWeight: '700' },
  regionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  orderRegionChip: {
    backgroundColor: colors.input,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  orderRegionChipActive: { backgroundColor: colors.primary, borderColor: colors.accent },
  orderRegionText: { color: colors.text, fontWeight: '800' },
  orderInput: {
    backgroundColor: colors.input,
    borderRadius: 14,
    color: colors.text,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  orderDetailsInput: { minHeight: 92 },
  submitOrder: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  submitOrderDisabled: { opacity: 0.6 },
  submitOrderText: { color: colors.onPrimary, fontWeight: '900' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  empty: { color: colors.muted, fontSize: 16, marginBottom: 12 },
  refreshBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  refreshBtnText: { color: colors.onPrimary, fontWeight: '800' },
  });
}
