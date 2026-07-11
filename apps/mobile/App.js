import React, { useEffect } from 'react';

import { View, TouchableOpacity, StyleSheet } from 'react-native';

import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { createStackNavigator } from '@react-navigation/stack';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Ionicons } from '@expo/vector-icons';

import Constants from 'expo-constants';

import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from './src/context/AuthContext';

import { I18nProvider, useI18n } from './src/context/I18nContext';

import { RegionProvider } from './src/context/RegionContext';

import { ThemeProvider, useTheme } from './src/context/ThemeContext';

import ReelsScreen from './src/screens/ReelsScreen';

import RegionScreen from './src/screens/RegionScreen';

import RequestProductScreen from './src/screens/RequestProductScreen';

import BrokerProfileScreen from './src/screens/BrokerProfileScreen';

import LoginScreen from './src/screens/LoginScreen';

import BrokerAddProductScreen from './src/screens/BrokerAddProductScreen';

import BrokerProductsScreen from './src/screens/BrokerProductsScreen';

import BrokerRequestsScreen from './src/screens/BrokerRequestsScreen';

import AdminAnalyticsScreen from './src/screens/AdminAnalyticsScreen';

import AdminProductReviewScreen from './src/screens/AdminProductReviewScreen';

import AdminSettingsScreen from './src/screens/AdminSettingsScreen';

import AdminBrokerProductsScreen from './src/screens/AdminBrokerProductsScreen';

import ProfileScreen from './src/screens/ProfileScreen';

import { api } from './src/lib/api';



const Tab = createBottomTabNavigator();

const Stack = createStackNavigator();

let notificationsModule;

let notificationHandlerSet = false;



function getExpoProjectId() {

  return Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId || '';

}



function canRegisterPushToken() {

  const projectId = getExpoProjectId();

  const hasValidProjectId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId);

  return Constants.appOwnership !== 'expo' && hasValidProjectId;

}



function getNotifications() {

  if (!notificationsModule) {

    notificationsModule = require('expo-notifications');

  }

  if (!notificationHandlerSet) {

    notificationsModule.setNotificationHandler({

      handleNotification: async () => ({

        shouldShowAlert: true,

        shouldPlaySound: true,

        shouldSetBadge: false,

      }),

    });

    notificationHandlerSet = true;

  }

  return notificationsModule;

}



function AccountScreen() {

  const { user } = useAuth();

  return user ? <ProfileScreen /> : <LoginScreen />;

}



function AdminTabShell({ children }) {

  const { colors } = useTheme();

  return (

    <View style={[styles.adminShell, { backgroundColor: colors.bg }]}>

      {children}

    </View>

  );

}



function AdminAnalyticsTab() {

  return (

    <AdminTabShell>

      <AdminAnalyticsScreen />

    </AdminTabShell>

  );

}



function AdminReviewTab() {

  return (

    <AdminTabShell>

      <AdminProductReviewScreen />

    </AdminTabShell>

  );

}



function AdminSettingsTab() {

  return (

    <AdminTabShell>

      <AdminSettingsScreen />

    </AdminTabShell>

  );

}



function AdminReelsShortcutTab() {

  return (

    <AdminTabShell>

      <AdminAnalyticsScreen />

    </AdminTabShell>

  );

}



function MainTabs() {

  const { t } = useI18n();

  const { user } = useAuth();

  const { colors } = useTheme();

  const isAdmin = user?.role === 'admin';

  const isBroker = user?.role === 'broker';

  const tabBarStyle = {

    height: 76,

    paddingTop: 10,

    paddingBottom: 12,

    paddingHorizontal: 10,

    backgroundColor: colors.tabBar,

    borderTopColor: colors.tabBarBorder,

    borderTopWidth: 1,

    elevation: 16,

    shadowColor: '#000',

    shadowOpacity: 0.25,

    shadowRadius: 16,

  };



  return (

    <Tab.Navigator

      key={isAdmin ? 'admin-tabs' : isBroker ? 'broker-tabs' : 'customer-tabs'}

      initialRouteName={isAdmin ? 'AdminAnalytics' : isBroker ? 'BrokerProducts' : 'Reels'}

      screenOptions={{

        headerStyle: {

          backgroundColor: colors.tabBar,

          borderBottomColor: colors.headerBorder,

          borderBottomWidth: 1,

          shadowOpacity: 0,

        },

        headerTitleStyle: { fontWeight: '800', fontSize: 18, color: colors.text },

        headerTintColor: colors.text,

        tabBarStyle,

        tabBarItemStyle: { borderRadius: 18, marginHorizontal: 3 },

        tabBarLabelStyle: { fontSize: 11, fontWeight: '800', marginTop: 2 },

        tabBarActiveBackgroundColor: colors.tabBarActiveBg,

        tabBarActiveTintColor: colors.accent,

        tabBarInactiveTintColor: colors.tabInactive,

      }}

    >

      {isAdmin && (

        <Tab.Screen

          name="AdminReelsShortcut"

          component={AdminReelsShortcutTab}

          options={({ navigation }) => ({

            title: t('reels'),

            tabBarIcon: ({ color, size }) => <Ionicons name="play-circle" color={color} size={size} />,

            tabBarButton: (props) => (

              <TouchableOpacity

                {...props}

                onPress={() => {

                  const parent = navigation.getParent();

                  if (parent) parent.navigate('ReelsFull');

                }}

              />

            ),

          })}

        />

      )}

      {isAdmin && (

        <Tab.Screen

          name="AdminAnalytics"

          component={AdminAnalyticsTab}

          options={{

            title: t('analytics'),

            tabBarIcon: ({ color, size }) => <Ionicons name="analytics" color={color} size={size} />,

          }}

        />

      )}

      {isAdmin && (

        <Tab.Screen

          name="AdminReview"

          component={AdminReviewTab}

          options={{

            title: t('productReview'),

            tabBarIcon: ({ color, size }) => <Ionicons name="checkmark-done-circle" color={color} size={size} />,

          }}

        />

      )}

      {isAdmin && (

        <Tab.Screen

          name="AdminSettings"

          component={AdminSettingsTab}

          options={{

            title: t('appSettings'),

            tabBarIcon: ({ color, size }) => <Ionicons name="settings" color={color} size={size} />,

          }}

        />

      )}

      {!isAdmin && (

        <Tab.Screen

          name="Reels"

          component={ReelsScreen}

          options={{

            title: t('reels'),

            tabBarIcon: ({ color, size }) => <Ionicons name="play-circle" color={color} size={size} />,

            headerShown: false,

            tabBarStyle: { display: 'none' },

          }}

        />

      )}

      {!isAdmin && !isBroker && (

        <Tab.Screen

          name="Regions"

          component={RegionScreen}

          options={{

            title: t('regions'),

            tabBarIcon: ({ color, size }) => <Ionicons name="location" color={color} size={size} />,

          }}

        />

      )}

      {!isAdmin && !isBroker && (

        <Tab.Screen

          name="Request"

          component={RequestProductScreen}

          options={{

            title: t('requestProduct'),

            tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses" color={color} size={size} />,

          }}

        />

      )}

      {!isAdmin && isBroker && (

        <Tab.Screen

          name="BrokerAddProduct"

          component={BrokerAddProductScreen}

          options={{

            title: t('addProduct'),

            tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" color={color} size={size} />,

          }}

        />

      )}

      {!isAdmin && isBroker && (

        <Tab.Screen

          name="BrokerProducts"

          component={BrokerProductsScreen}

          options={{

            title: t('myProducts'),

            tabBarIcon: ({ color, size }) => <Ionicons name="cube" color={color} size={size} />,

          }}

        />

      )}

      {!isAdmin && isBroker && (

        <Tab.Screen

          name="BrokerRequests"

          component={BrokerRequestsScreen}

          options={{

            title: t('requests'),

            tabBarIcon: ({ color, size }) => <Ionicons name="list" color={color} size={size} />,

          }}

        />

      )}

      {!isAdmin && (

        <Tab.Screen

          name="Profile"

          component={user ? ProfileScreen : LoginScreen}

          options={{

            title: user ? t('profile') : t('login'),

            tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color} size={size} />,

            headerShown: Boolean(user),

            tabBarStyle: user ? tabBarStyle : { display: 'none' },

          }}

        />

      )}

    </Tab.Navigator>

  );

}



function PushTokenRegistrar() {

  const { user } = useAuth();



  useEffect(() => {

    if (!user) return;

    if (!canRegisterPushToken()) return;

    (async () => {

      try {

        const Notifications = getNotifications();

        const { status } = await Notifications.requestPermissionsAsync();

        if (status !== 'granted') return;

        const token = (await Notifications.getExpoPushTokenAsync({ projectId: getExpoProjectId() })).data;

        await api.setPushToken(token);

      } catch (e) {

        console.warn('Push token registration failed', e);

      }

    })();

  }, [user]);



  return null;

}



function RootNavigator() {

  const { colors } = useTheme();



  return (

    <>

      <PushTokenRegistrar />

      <Stack.Navigator

        screenOptions={{

          headerStyle: { backgroundColor: colors.bg },

          headerTintColor: colors.text,

          headerBackTitleVisible: false,

        }}

      >

        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />

        <Stack.Screen name="ReelsFull" component={ReelsScreen} options={{ headerShown: false }} />

        <Stack.Screen name="AdminBrokerProducts" component={AdminBrokerProductsScreen} options={{ title: 'Broker videos' }} />

        <Stack.Screen name="Account" component={AccountScreen} options={{ headerShown: false }} />

        <Stack.Screen

          name="BrokerProfile"

          component={BrokerProfileScreen}

          options={({ route }) => ({ title: route.params?.brokerName || 'Broker' })}

        />

        <Stack.Screen name="RequestProduct" component={RequestProductScreen} options={{ title: 'Request product' }} />

      </Stack.Navigator>

    </>

  );

}



function ThemedAppShell() {

  const { colors, isDark } = useTheme();

  const navTheme = isDark

    ? {

        ...DarkTheme,

        colors: {

          ...DarkTheme.colors,

          primary: colors.primary,

          background: colors.bg,

          card: colors.tabBar,

          text: colors.text,

          border: colors.border,

        },

      }

    : {

        ...DefaultTheme,

        colors: {

          ...DefaultTheme.colors,

          primary: colors.primary,

          background: colors.bg,

          card: colors.tabBar,

          text: colors.text,

          border: colors.border,

        },

      };



  return (

    <NavigationContainer theme={navTheme}>

      <StatusBar style={isDark ? 'light' : 'dark'} />

      <RootNavigator />

    </NavigationContainer>

  );

}



const styles = StyleSheet.create({

  adminShell: { flex: 1 },

});



export default function App() {

  return (

    <SafeAreaProvider>

      <ThemeProvider>

        <I18nProvider>

          <AuthProvider>

            <RegionProvider>

              <ThemedAppShell />

            </RegionProvider>

          </AuthProvider>

        </I18nProvider>

      </ThemeProvider>

    </SafeAreaProvider>

  );

}

