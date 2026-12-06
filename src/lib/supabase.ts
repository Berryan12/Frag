import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const JWT_TOKEN_KEY = 'frag_jwt_access_token';

export async function saveAccessToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(JWT_TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(JWT_TOKEN_KEY, token);
}

export async function getAccessToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(JWT_TOKEN_KEY);
  }
  return await SecureStore.getItemAsync(JWT_TOKEN_KEY);
}

export async function deleteAccessToken(): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(JWT_TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(JWT_TOKEN_KEY);
}

// Adapter penyimpanan token terenkripsi (iOS Keychain / Android Keystore)
const ExpoSecureStoreAdapter = {
  getItem: (key: string) => {
    if (Platform.OS === 'web') {
      return Promise.resolve(localStorage.getItem(key));
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: (key: string, value: string) => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return Promise.resolve();
    }
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string) => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return Promise.resolve();
    }
    return SecureStore.deleteItemAsync(key);
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});