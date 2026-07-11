import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Alert, Image,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { api, formatApiError } from '../lib/api';
import { getLocalFileSize } from '../lib/fileSize';
import { validateStoredPhone } from '@product-reels/shared';
import { useAuth } from '../context/AuthContext';
import { useRegion } from '../context/RegionContext';
import { useI18n } from '../context/I18nContext';
import ScreenScroll from '../components/ScreenScroll';
import DashboardHero from '../components/DashboardHero';
import { useTheme } from '../context/ThemeContext';

const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_THUMB_BYTES = 5 * 1024 * 1024;

function guessVideoMime(name = '') {
  const lower = name.toLowerCase();
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.3gp')) return 'video/3gpp';
  return 'video/mp4';
}

function normalizeVideoAsset(asset, fallbackName = 'video.mp4') {
  const name = asset.fileName || asset.name || fallbackName;
  return {
    uri: asset.uri,
    name,
    size: asset.fileSize ?? asset.size ?? null,
    mimeType: asset.mimeType || guessVideoMime(name),
  };
}

function normalizeImageAsset(asset) {
  const name = asset.fileName || asset.name || 'thumbnail.jpg';
  return {
    uri: asset.uri,
    name,
    size: asset.fileSize ?? asset.size ?? null,
    mimeType: asset.mimeType || 'image/jpeg',
  };
}

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export default function BrokerAddProductScreen() {
  const { user } = useAuth();
  const { regions } = useRegion();
  const { t } = useI18n();
  const { colors, ds } = useTheme();
  const [form, setForm] = useState({
    title: '', description: '', keywords: '', regionId: '',
  });
  const [video, setVideo] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [videoError, setVideoError] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (regions[0]) setForm((f) => ({ ...f, regionId: f.regionId || regions[0]._id }));
  }, [regions]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: false }));
  }

  function rejectOversizeVideo(size) {
    if (!size || size <= MAX_VIDEO_BYTES) return false;
    setVideo(null);
    setVideoError(t('videoTooLarge'));
    setErrors((current) => ({ ...current, video: true }));
    Alert.alert(t('video'), t('videoTooLarge'));
    return true;
  }

  async function acceptVideo(asset, fallbackName) {
    const normalized = normalizeVideoAsset(asset, fallbackName);
    const size = await getLocalFileSize(normalized.uri, normalized.size);
    normalized.size = size;
    if (rejectOversizeVideo(size)) return;
    setVideo(normalized);
    setVideoError('');
    setErrors((current) => ({ ...current, video: false }));
  }

  function showChooseVideoOptions() {
    Alert.alert(t('chooseVideo'), t('uploadVideoHint'), [
      { text: t('chooseFromGallery'), onPress: () => { pickVideoFromGallery(); } },
      { text: t('chooseFromFiles'), onPress: () => { pickVideoFromFiles(); } },
      { text: t('cancel'), style: 'cancel' },
    ]);
  }

  async function recordVideo() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('video'), t('cameraPermissionDenied'));
      return;
    }

    const mic = await ImagePicker.requestMicrophonePermissionsAsync();
    if (!mic.granted) {
      Alert.alert(t('video'), t('cameraPermissionDenied'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
      videoMaxDuration: 120,
    });

    if (!result.canceled && result.assets?.[0]) {
      await acceptVideo(result.assets[0], `recording-${Date.now()}.mp4`);
    }
  }

  async function pickVideoFromGallery() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('video'), t('cameraPermissionDenied'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
    });

    if (!result.canceled && result.assets?.[0]) {
      await acceptVideo(result.assets[0], 'video.mp4');
    }
  }

  async function pickVideoFromFiles() {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'video/*',
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      await acceptVideo(result.assets[0], 'video.mp4');
    }
  }

  async function pickThumbnail() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('thumbnail'), t('cameraPermissionDenied'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = normalizeImageAsset(result.assets[0]);
      const size = await getLocalFileSize(asset.uri, asset.size);
      if (size && size > MAX_THUMB_BYTES) {
        Alert.alert(t('thumbnail'), t('thumbTooLarge'));
        return;
      }
      setThumbnail({ ...asset, size });
    }
  }

  async function create() {
    if (saving) return;

    const nextErrors = {
      title: !form.title.trim(),
      regionId: !form.regionId,
      video: !video,
    };
    setErrors(nextErrors);
    if (!video) setVideoError(t('videoRequired'));
    if (Object.values(nextErrors).some(Boolean)) return;

    if (!validateStoredPhone(user?.phone).valid || !validateStoredPhone(user?.whatsapp).valid) {
      Alert.alert(t('profile'), t('brokerContactRequired'));
      return;
    }

    setSaving(true);
    try {
      if (video) {
        const size = await getLocalFileSize(video.uri, video.size);
        if (size && size > MAX_VIDEO_BYTES) {
          rejectOversizeVideo(size);
          setSaving(false);
          return;
        }
      }

      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => body.append(k, v));
      body.append('video', {
        uri: video.uri,
        name: video.name || 'video.mp4',
        type: video.mimeType || 'video/mp4',
      });
      if (thumbnail) {
        body.append('thumbnail', {
          uri: thumbnail.uri,
          name: thumbnail.name || 'thumbnail.jpg',
          type: thumbnail.mimeType || 'image/jpeg',
        });
      }
      await api.createProduct(body);
      setForm({ title: '', description: '', keywords: '', regionId: form.regionId });
      setVideo(null);
      setThumbnail(null);
      setVideoError('');
      setErrors({});
      Alert.alert('OK', t('productSubmitted'));
    } catch (error) {
      Alert.alert('Error', formatApiError(error, t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenScroll>
      <DashboardHero
        kicker={t('brokerDashboard')}
        title={t('addProduct')}
        subtitle={t('addProductSubtitle')}
      />

      <Text style={[ds.phoneHint, { marginBottom: 12 }]}>{t('contactFromProfile')}</Text>

      <View style={ds.card}>
        <Text style={ds.sectionTitle}>{t('newProduct')}</Text>
        <TextInput
          style={[ds.input, errors.title && ds.inputError]}
          placeholder={t('title')}
          placeholderTextColor={colors.placeholder}
          value={form.title}
          onChangeText={(v) => setField('title', v)}
        />
        <TextInput
          style={ds.input}
          placeholder={t('description')}
          placeholderTextColor={colors.placeholder}
          value={form.description}
          onChangeText={(v) => setField('description', v)}
        />
        <TextInput
          style={ds.input}
          placeholder={t('keywords')}
          placeholderTextColor={colors.placeholder}
          value={form.keywords}
          onChangeText={(v) => setField('keywords', v)}
        />
      </View>

      <View style={ds.card}>
        <Text style={ds.sectionTitle}>{t('orderArea')}</Text>
        <View style={ds.regionRow}>
          {regions.map((region) => (
            <TouchableOpacity
              key={region._id}
              style={[
                ds.chip,
                form.regionId === region._id && ds.chipActive,
                errors.regionId && ds.regionChipError,
              ]}
              onPress={() => setField('regionId', region._id)}
            >
              <Text style={form.regionId === region._id ? ds.chipTextActive : ds.chipText}>{region.nameAr || region.nameEn}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={ds.label}>{t('video')}</Text>
        <View style={ds.videoActions}>
          <TouchableOpacity style={ds.videoActionBtn} onPress={recordVideo}>
            <Text style={ds.videoActionText}>{t('recordVideo')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={ds.videoActionBtn} onPress={showChooseVideoOptions}>
            <Text style={ds.videoActionText}>{t('chooseVideo')}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[ds.uploadBox, (errors.video || videoError) && ds.inputError]}
          onPress={showChooseVideoOptions}
        >
          <Text style={ds.uploadIcon}>{video ? '✓' : '+'}</Text>
          <Text style={ds.uploadTitle}>
            {video ? video.name : t('addVideo')}
          </Text>
          {video?.size ? (
            <Text style={ds.uploadMeta}>{formatFileSize(video.size)}</Text>
          ) : null}
          <Text style={ds.uploadHint}>{t('uploadVideoHint')}</Text>
        </TouchableOpacity>
        {videoError ? <Text style={ds.errorText}>{videoError}</Text> : null}

        <Text style={[ds.label, { marginTop: 14 }]}>{t('thumbnail')}</Text>
        <Text style={ds.thumbnailHint}>{t('thumbnailHint')}</Text>
        {thumbnail ? (
          <View style={ds.thumbnailPreviewWrap}>
            <Image source={{ uri: thumbnail.uri }} style={ds.thumbnailPreview} />
            <TouchableOpacity onPress={() => setThumbnail(null)}>
              <Text style={ds.removeThumbText}>{t('removeThumbnail')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={ds.thumbnailBtn} onPress={pickThumbnail}>
            <Text style={ds.thumbnailBtnText}>{t('addThumbnail')}</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={[ds.btn, saving && ds.btnDisabled]} onPress={create} disabled={saving}>
        <Text style={ds.btnText}>{saving ? '...' : t('add')}</Text>
      </TouchableOpacity>
    </ScreenScroll>
  );
}
