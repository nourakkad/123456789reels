import React, { useState } from 'react';

import {

  View,

  Text,

  TextInput,

  TouchableOpacity,

  Keyboard,

  Image,

  Alert,

  ActivityIndicator,

} from 'react-native';

import { useNavigation } from '@react-navigation/native';

import { Ionicons } from '@expo/vector-icons';

import * as ImagePicker from 'expo-image-picker';

import { useAuth } from '../context/AuthContext';

import { useI18n } from '../context/I18nContext';

import { parseStoredPhone, validatePhone, buildE164 } from '@product-reels/shared';
import { api, formatApiError, resolveMediaUrl } from '../lib/api';
import PhoneNumberField from '../components/PhoneNumberField';
import { phoneErrorMessage, phoneHint } from '../lib/phoneMessages';
import { getLocalFileSize } from '../lib/fileSize';

import ScreenScroll from '../components/ScreenScroll';

import DashboardHero from '../components/DashboardHero';

import { useTheme } from '../context/ThemeContext';
import ThemePicker from '../components/ThemePicker';



const MAX_AVATAR_BYTES = 5 * 1024 * 1024;



function ProfileAvatar({ user, uploading, onPress, t }) {
  const { ds } = useTheme();

  const uri = resolveMediaUrl(user?.avatarUrl || '');

  const initial = (user?.name || user?.email || 'U').slice(0, 1).toUpperCase();



  return (

    <TouchableOpacity style={ds.avatarWrap} onPress={onPress} disabled={uploading} activeOpacity={0.85}>

      <View style={ds.avatarCircle}>

        {uri ? (

          <Image source={{ uri }} style={ds.avatarImage} />

        ) : (

          <View style={ds.avatarFallback}>

            <Text style={ds.avatarInitial}>{initial}</Text>

          </View>

        )}

        <View style={ds.avatarBadge}>

          {uploading ? (

            <ActivityIndicator color="#fff" size="small" />

          ) : (

            <Ionicons name="camera" size={16} color="#fff" />

          )}

        </View>

      </View>

      <Text style={ds.avatarHint}>{t('changePhoto')}</Text>

    </TouchableOpacity>

  );

}



export default function ProfileScreen() {

  const navigation = useNavigation();

  const { user, logout, setUser } = useAuth();

  const { t, locale, setLocale } = useI18n();

  const { colors, ds } = useTheme();

  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.brokerProfile?.bio || '',
  });
  const [phone, setPhone] = useState(() => parseStoredPhone(user?.phone));
  const [whatsapp, setWhatsapp] = useState(() => parseStoredPhone(user?.whatsapp));

  const [password, setPassword] = useState('');

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ phone: false, whatsapp: false });
  const [saveMessage, setSaveMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  const isBroker = user?.role === 'broker';



  if (!user) {

    return (

      <ScreenScroll>

        <Text style={ds.muted}>Login as broker to manage products</Text>

      </ScreenScroll>

    );

  }



  async function pickAvatar() {

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {

      Alert.alert(t('profile'), t('cameraPermissionDenied'));

      return;

    }



    const result = await ImagePicker.launchImageLibraryAsync({

      mediaTypes: ['images'],

      allowsEditing: true,

      aspect: [1, 1],

      quality: 0.85,

    });



    if (result.canceled || !result.assets?.[0]) return;



    const asset = result.assets[0];

    const size = await getLocalFileSize(asset.uri, asset.fileSize ?? asset.size);
    if (size && size > MAX_AVATAR_BYTES) {

      Alert.alert(t('profile'), t('photoTooLarge'));

      return;

    }



    setUploadingAvatar(true);

    try {

      const body = new FormData();

      body.append('avatar', {

        uri: asset.uri,

        name: asset.fileName || 'avatar.jpg',

        type: asset.mimeType || 'image/jpeg',

      });

      const { avatarUrl } = await api.uploadAvatar(body);

      setUser({ ...user, avatarUrl });

      Alert.alert('OK', t('photoUpdated'));

    } catch (error) {
      const code = String(error?.message || '').trim();
      const message = code === 'file_too_large'
        ? t('photoTooLarge')
        : formatApiError(error, t);
      Alert.alert('Error', message);

    } finally {

      setUploadingAvatar(false);

    }

  }



  async function save() {

    Keyboard.dismiss();
    setSaveMessage('');

    let phoneValue = '';
    let whatsappValue = '';

    if (isBroker) {
      const phoneResult = validatePhone(phone.dialCode, phone.local);
      const whatsappResult = validatePhone(whatsapp.dialCode, whatsapp.local);
      const nextErrors = {
        phone: !phoneResult.valid,
        whatsapp: !whatsappResult.valid,
      };
      setFieldErrors(nextErrors);
      if (nextErrors.phone || nextErrors.whatsapp) {
        const message = phoneErrorMessage(
          !phoneResult.valid ? phoneResult : whatsappResult,
          t,
        );
        Alert.alert(t('profile'), message);
        return;
      }
      phoneValue = phoneResult.e164;
      whatsappValue = whatsappResult.e164;
    } else {
      phoneValue = phone.local ? buildE164(phone.dialCode, phone.local) : '';
      whatsappValue = whatsapp.local ? buildE164(whatsapp.dialCode, whatsapp.local) : '';
    }

    const payload = {
      name: form.name,
      phone: phoneValue,
      whatsapp: whatsappValue,
    };

    if (isBroker) {

      payload.brokerProfile = { bio: form.bio };

    }

    try {
      const data = await api.updateMe(payload);
      setUser(data.user);
      setFieldErrors({ phone: false, whatsapp: false });
      setSaveMessage(t('profileSaved'));
    } catch (error) {
      setSaveMessage('');
      Alert.alert('Error', formatApiError(error, t));
    }

  }



  async function savePassword() {

    if (!password) return;

    Keyboard.dismiss();

    try {
      await api.changePassword({ password });
      setPassword('');
      setPasswordMessage(t('passwordUpdated'));
    } catch (error) {
      setPasswordMessage('');
      Alert.alert('Error', formatApiError(error, t));
    }

  }



  return (

    <ScreenScroll>

      <DashboardHero

        centered

        kicker={isBroker ? t('brokerDashboard') : t('profile')}

        title={user.name || t('profile')}

        subtitle={user.email}

      >

        <ProfileAvatar user={user} uploading={uploadingAvatar} onPress={pickAvatar} t={t} />

      </DashboardHero>



      {isBroker && (

        <View style={ds.dashboardCard}>

          <Text style={ds.sectionTitle}>{t('brokerDashboard')}</Text>

          <View style={ds.dashboardGrid}>

            <TouchableOpacity

              style={ds.dashboardBtn}

              onPress={() => navigation.navigate('Main', { screen: 'BrokerAddProduct' })}

            >

              <Ionicons name="add-circle" size={24} color={colors.accent} />

              <Text style={ds.dashboardText}>{t('addProduct')}</Text>

            </TouchableOpacity>

            <TouchableOpacity

              style={ds.dashboardBtn}

              onPress={() => navigation.navigate('Main', { screen: 'BrokerProducts' })}

            >

              <Ionicons name="cube" size={24} color={colors.accent} />

              <Text style={ds.dashboardText}>{t('myProducts')}</Text>

            </TouchableOpacity>

            <TouchableOpacity

              style={ds.dashboardBtn}

              onPress={() => navigation.navigate('Main', { screen: 'BrokerRequests' })}

            >

              <Ionicons name="list" size={24} color={colors.accent} />

              <Text style={ds.dashboardText}>{t('requests')}</Text>

            </TouchableOpacity>

          </View>

        </View>

      )}



      <View style={ds.card}>

        <Text style={ds.sectionTitle}>{t('profile')}</Text>

        <TextInput style={ds.input} placeholder={t('guestName')} placeholderTextColor={colors.placeholder} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />

        {isBroker ? (
          <>
            <PhoneNumberField
              label={t('phone')}
              required
              value={phone}
              onChange={(next) => {
                setPhone(next);
                setFieldErrors((current) => ({ ...current, phone: false }));
              }}
              error={fieldErrors.phone}
              hint={phoneHint(phone.dialCode, t)}
            />
            <PhoneNumberField
              label={t('whatsapp')}
              required
              value={whatsapp}
              onChange={(next) => {
                setWhatsapp(next);
                setFieldErrors((current) => ({ ...current, whatsapp: false }));
              }}
              error={fieldErrors.whatsapp}
              hint={phoneHint(whatsapp.dialCode, t)}
            />
          </>
        ) : (
          <>
            <PhoneNumberField
              label={t('phone')}
              value={phone}
              onChange={setPhone}
              hint={phoneHint(phone.dialCode, t)}
            />
            <PhoneNumberField
              label={t('whatsapp')}
              value={whatsapp}
              onChange={setWhatsapp}
              hint={phoneHint(whatsapp.dialCode, t)}
            />
          </>
        )}
        {isBroker && (fieldErrors.phone || fieldErrors.whatsapp) ? (
          <Text style={ds.errorText}>{t('brokerContactRequired')}</Text>
        ) : null}

        {isBroker && (

          <TextInput

            style={[ds.input, ds.bioInput]}

            placeholder={t('bio')}

            placeholderTextColor={colors.placeholder}

            value={form.bio}

            onChangeText={(v) => setForm({ ...form, bio: v })}

            multiline

            textAlignVertical="top"

          />

        )}

        <TouchableOpacity style={ds.btn} onPress={save}>

          <Text style={ds.btnText}>{t('save')}</Text>

        </TouchableOpacity>
        {saveMessage ? <Text style={ds.successText}>{saveMessage}</Text> : null}

      </View>



      <View style={ds.card}>

        <Text style={ds.sectionTitle}>{t('changePassword')}</Text>

        <TextInput style={ds.input} placeholder={t('password')} placeholderTextColor={colors.placeholder} secureTextEntry returnKeyType="done" onSubmitEditing={savePassword} value={password} onChangeText={setPassword} />

        <TouchableOpacity style={ds.btnSecondary} onPress={savePassword}>

          <Text style={ds.btnTextSecondary}>{t('save')}</Text>

        </TouchableOpacity>
        {passwordMessage ? <Text style={ds.successText}>{passwordMessage}</Text> : null}

      </View>



      <View style={ds.card}>

        <Text style={ds.sectionTitle}>{t('theme')}</Text>

        <ThemePicker />

      </View>



      <View style={ds.card}>

        <Text style={ds.sectionTitle}>{t('language')}</Text>

        <View style={ds.row}>

          <TouchableOpacity style={[ds.chip, locale === 'ar' && ds.chipActive]} onPress={() => setLocale('ar')}><Text style={locale === 'ar' ? ds.chipTextActive : ds.chipText}>عربي</Text></TouchableOpacity>

          <TouchableOpacity style={[ds.chip, locale === 'en' && ds.chipActive]} onPress={() => setLocale('en')}><Text style={locale === 'en' ? ds.chipTextActive : ds.chipText}>EN</Text></TouchableOpacity>

        </View>

      </View>



      <TouchableOpacity style={ds.logout} onPress={logout}>

        <Text style={ds.logoutText}>{t('logout')}</Text>

      </TouchableOpacity>

    </ScreenScroll>

  );

}

