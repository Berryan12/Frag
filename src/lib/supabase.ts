import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

const isWeb = Platform.OS === 'web';

// Modul 4 - Soal 2: Custom ExpoSecureStoreAdapter untuk Supabase
const ExpoSecureStoreAdapter = {
  getItem: async (key: string) =>
    isWeb ? (typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null) : SecureStore.getItemAsync(key),
  setItem: async (key: string, value: string) => {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string) => {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      storage: ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

// Modul 4 - Soal 1: Persistent Token Manager (Save, Retrieve, Delete JWT)
export const tokenManager = {
  saveToken: async (token: string) => {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.setItem('jwt_token', token);
      return;
    }
    await SecureStore.setItemAsync('jwt_token', token);
  },
  getToken: async () =>
    isWeb ? (typeof localStorage !== 'undefined' ? localStorage.getItem('jwt_token') : null) : SecureStore.getItemAsync('jwt_token'),
  deleteToken: async () => {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.removeItem('jwt_token');
      return;
    }
    await SecureStore.deleteItemAsync('jwt_token');
  },
};
