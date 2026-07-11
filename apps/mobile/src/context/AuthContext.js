import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('auth_token').then(async (token) => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.me();
        setUser(data.user);
      } catch {
        await AsyncStorage.removeItem('auth_token');
      } finally {
        setLoading(false);
      }
    });
  }, []);

  async function login(email, password) {
    const data = await api.login(email, password);
    await AsyncStorage.setItem('auth_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function signup(data) {
    const result = await api.signup(data);
    await AsyncStorage.setItem('auth_token', result.token);
    setUser(result.user);
    return result.user;
  }

  async function logout() {
    await AsyncStorage.removeItem('auth_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
