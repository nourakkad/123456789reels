const apiUrl = process.env.EXPO_PUBLIC_API_URL || '';
const usesHttpsApi = apiUrl.startsWith('https://');

/** @type {import('expo/config').ExpoConfig} */
export default {
  name: 'Product Reels',
  slug: 'product-reels',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0f0f12',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.elyptek.productreels',
    buildNumber: '1',
    infoPlist: {
      UIBackgroundModes: ['remote-notification'],
      NSAppTransportSecurity: usesHttpsApi
        ? { NSAllowsLocalNetworking: true }
        : {
            NSAllowsArbitraryLoads: true,
            NSAllowsLocalNetworking: true,
          },
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0f0f12',
    },
    package: 'com.elyptek.productreels',
    versionCode: 1,
    permissions: [
      'INTERNET',
      'CAMERA',
      'RECORD_AUDIO',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
      'READ_MEDIA_VIDEO',
      'READ_MEDIA_IMAGES',
    ],
    usesCleartextTraffic: !usesHttpsApi,
  },
  plugins: [
    'expo-notifications',
    'expo-video',
    [
      'expo-image-picker',
      {
        cameraPermission: 'Allow Product Reels to record product videos.',
        microphonePermission: 'Allow Product Reels to record audio with product videos.',
        photosPermission: 'Allow Product Reels to access photos for product uploads.',
      },
    ],
  ],
  extra: {
    apiUrl: apiUrl || null,
  },
};
