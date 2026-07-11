import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REQUEST_TIMEOUT_MS = 20000;
const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

function getHostFromExpo() {
  const debuggerHost = Constants.expoGoConfig?.debuggerHost
    || Constants.manifest2?.extra?.expoGo?.debuggerHost
    || Constants.manifest?.debuggerHost;

  if (debuggerHost) {
    return String(debuggerHost).split(':')[0];
  }

  const hostUri = Constants.expoConfig?.hostUri
    || Constants.linkingUrl
    || Constants.linkedUrl;

  if (hostUri) {
    const hostPart = String(hostUri)
      .replace(/^.*:\/\//, '')
      .split('/')[0]
      .split(':')[0];
    if (hostPart && hostPart !== 'localhost') return hostPart;
  }
  return null;
}

export function getApiBaseUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  const envHost = process.env.EXPO_PUBLIC_API_HOST;
  const envPort = process.env.EXPO_PUBLIC_API_PORT || '4000';
  const envProtocol = process.env.EXPO_PUBLIC_API_PROTOCOL || 'http';

  if (envUrl) return envUrl.replace(/\/$/, '');

  const isLocalHost = !envHost || envHost === 'localhost' || envHost === '127.0.0.1';

  if (!isLocalHost) {
    const needsPort = envPort && !(
      (envProtocol === 'https' && envPort === '443')
      || (envProtocol === 'http' && envPort === '80')
    );
    return `${envProtocol}://${envHost}${needsPort ? `:${envPort}` : ''}`;
  }

  if (Platform.OS === 'web') {
    const host = window?.location?.hostname || 'localhost';
    return `http://${host}:${envPort}`;
  }

  const host = getHostFromExpo() || 'localhost';
  return `http://${host}:${envPort}`;
}

export function resolveMediaUrl(url) {
  if (!url) return url;
  const base = getApiBaseUrl().replace(/\/$/, '');

  if (url.startsWith('/')) return `${base}${url}`;

  const isDevHost = (hostname) => (
    hostname === 'localhost'
    || hostname === '127.0.0.1'
    || hostname.startsWith('192.168.')
    || hostname.startsWith('10.')
    || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );

  try {
    const parsed = new URL(url);
    if (isDevHost(parsed.hostname)) {
      return `${base}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    return url;
  }

  return url;
}

const API_ERROR_KEYS = {
  file_too_large: 'videoTooLarge',
  invalid_file_type: 'uploadInvalidType',
  video_required: 'uploadInvalidType',
  file_required: 'uploadInvalidType',
  upload_timeout: 'uploadTimeout',
  request_timeout: 'requestTimeout',
  broker_contact_required: 'brokerContactRequired',
  invalid_phone: 'phoneInvalid',
  invalid_whatsapp: 'phoneInvalid',
  invalid_phone_length: 'phoneLengthInvalid',
  invalid_phone_format: 'phoneFormatInvalid',
  invalid_whatsapp_length: 'phoneLengthInvalid',
  invalid_whatsapp_format: 'phoneFormatInvalid',
};

export function formatApiError(error, t) {
  const code = String(error?.message || '').trim();
  const key = API_ERROR_KEYS[code];
  if (key && t) {
    const params = error?.params || {};
    let message = t(key);
    Object.entries(params).forEach(([name, value]) => {
      message = message.replace(`{${name}}`, String(value));
    });
    return message;
  }
  if (code === 'request_timeout') {
    return t ? t('requestTimeout') : 'Request timed out. Check your connection and API server.';
  }

  return code || 'Error';
}

async function request(path, options = {}) {
  const base = getApiBaseUrl();
  const token = await AsyncStorage.getItem('auth_token').catch(() => null);
  const { timeoutMs: timeoutOverride, ...fetchOptions } = options;
  const isForm = fetchOptions.body instanceof FormData;
  const timeoutMs = timeoutOverride ?? (isForm ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers || {}),
  };

  try {
    const res = await fetch(`${base}${path}`, { ...fetchOptions, headers, signal: controller.signal });
    if (!res.ok) {
      if (res.status === 401) await AsyncStorage.removeItem('auth_token').catch(() => {});
      const text = await res.text().catch(() => '');
      let message = text || `HTTP ${res.status}`;
      let params;
      try {
        const data = JSON.parse(text);
        message = data.message || data.error || message;
        params = data.params;
      } catch {
        // Non-JSON error bodies are common during local dev.
      }
      const err = new Error(message);
      if (params) err.params = params;
      throw err;
    }
    if (res.status === 204) return null;
    return res.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        isForm
          ? 'upload_timeout'
          : 'request_timeout',
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (data) => request('/auth/signup', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request('/auth/me'),
  updateMe: (data) => request('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (data) => request('/auth/me/password', { method: 'PUT', body: JSON.stringify(data) }),
  setPushToken: (pushToken) => request('/auth/me/push-token', { method: 'PUT', body: JSON.stringify({ pushToken }) }),

  getRegions: () => request('/regions'),
  getAllRegions: () => request('/regions/all'),
  createRegion: (data) => request('/regions', { method: 'POST', body: JSON.stringify(data) }),
  updateRegion: (id, data) => request(`/regions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  getReels: (regionId) => request(`/products/reels${regionId ? `?regionId=${regionId}` : ''}`),
  getBrokerProfile: (id) => request(`/products/broker/${id}`),
  getBrokers: () => request('/auth/brokers'),
  getUsers: () => request('/auth/users'),
  updateUser: (id, data) => request(`/auth/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  getPendingProducts: () => request('/products/pending'),
  getAllProducts: () => request('/products/all'),
  approveProduct: (id) => request(`/products/${id}/approve`, { method: 'POST' }),
  rejectProduct: (id, reason = 'Rejected by admin') => request(`/products/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  getMyProducts: () => request('/products/mine'),
  createProduct: (formData) => request('/products', { method: 'POST', body: formData }),
  markProductSold: (id) => request(`/products/${id}/sold`, { method: 'POST' }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  createBrokerRequest: (data) => request('/broker-requests', { method: 'POST', body: JSON.stringify(data) }),
  getOpenRequests: () => request('/broker-requests/open'),
  getMyRequests: () => request('/broker-requests/mine'),
  assignRequest: (id) => request(`/broker-requests/${id}/assign`, { method: 'POST' }),
  closeRequest: (id) => request(`/broker-requests/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'closed' }) }),

  getNotifications: () => request('/notifications'),
  uploadAvatar: (formData) => request('/auth/me/avatar', { method: 'POST', body: formData }),
};
