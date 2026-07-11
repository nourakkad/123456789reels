import React, { useState } from 'react';
import {
  Alert,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900&h=1600&fit=crop';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { login, signup } = useAuth();
  const { t } = useI18n();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const isSignup = mode === 'signup';

  async function submit() {
    if (!email.trim() || !password) {
      Alert.alert('Error', 'Email and password are required');
      return;
    }
    if (isSignup && password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    try {
      let nextUser;
      if (isSignup) {
        nextUser = await signup({ email: email.trim(), password, name: name.trim(), phone: phone.trim() });
      } else {
        nextUser = await login(email.trim(), password);
      }

      if (nextUser?.role === 'admin') {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main', state: { routes: [{ name: 'AdminAnalytics' }] } }],
        });
      } else if (nextUser?.role === 'broker') {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main', state: { routes: [{ name: 'BrokerProducts' }] } }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main', state: { routes: [{ name: 'Reels' }] } }],
        });
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ImageBackground source={{ uri: HERO_IMAGE }} style={styles.bg}>
      <View style={styles.scrim} />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.tapArea} onPress={Keyboard.dismiss}>
          <View style={styles.top}>
            <View style={styles.logo}>
              <Ionicons name="person" size={28} color="#fff" />
            </View>
            <Text style={styles.heroTitle}>{t('becomeBroker')}</Text>
            <Text style={styles.heroSubtitle}>{t('authSubtitle')}</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.switcher}>
              <TouchableOpacity
                style={[styles.switchBtn, mode === 'login' && styles.switchBtnActive]}
                onPress={() => setMode('login')}
              >
                <Text style={[styles.switchText, mode === 'login' && styles.switchTextActive]}>{t('login')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.switchBtn, mode === 'signup' && styles.switchBtnActive]}
                onPress={() => setMode('signup')}
              >
                <Text style={[styles.switchText, mode === 'signup' && styles.switchTextActive]}>{t('signup')}</Text>
              </TouchableOpacity>
            </View>

            {isSignup && (
              <TextInput
                style={styles.input}
                placeholder={t('guestName')}
                placeholderTextColor="#a1a1aa"
                returnKeyType="next"
                value={name}
                onChangeText={setName}
              />
            )}
            <TextInput
              style={styles.input}
              placeholder={t('email')}
              placeholderTextColor="#a1a1aa"
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="next"
              value={email}
              onChangeText={setEmail}
            />
            {isSignup && (
              <TextInput
                style={styles.input}
                placeholder={t('phone')}
                placeholderTextColor="#a1a1aa"
                keyboardType="phone-pad"
                returnKeyType="next"
                value={phone}
                onChangeText={setPhone}
              />
            )}
            <TextInput
              style={styles.input}
              placeholder={t('password')}
              placeholderTextColor="#a1a1aa"
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={submit}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={submit} disabled={loading}>
              <Text style={styles.btnText}>{loading ? '...' : (isSignup ? t('signup') : t('login'))}</Text>
            </TouchableOpacity>
            <Text style={styles.note}>{isSignup ? t('signupNote') : t('loginNote')}</Text>
          </View>
        </Pressable>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.58)' },
  keyboard: { flex: 1 },
  tapArea: { flex: 1, justifyContent: 'space-between', padding: 22, paddingTop: 70, paddingBottom: 34 },
  top: { alignItems: 'center' },
  logo: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(91,92,246,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    marginBottom: 16,
  },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '900', textAlign: 'center' },
  heroSubtitle: { color: '#d4d4d8', fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  card: {
    backgroundColor: 'rgba(8, 12, 24, 0.82)',
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
  },
  switcher: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18, padding: 4, marginBottom: 14 },
  switchBtn: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 15 },
  switchBtnActive: { backgroundColor: '#7c3aed' },
  switchText: { color: '#a1a1aa', fontWeight: '800' },
  switchTextActive: { color: '#fff' },
  input: {
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderRadius: 16,
    padding: 14,
    color: '#fff',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  btn: { backgroundColor: '#7c3aed', padding: 15, borderRadius: 16, alignItems: 'center', marginTop: 4 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  note: { color: '#a1a1aa', fontSize: 12, textAlign: 'center', marginTop: 12, lineHeight: 18 },
});
