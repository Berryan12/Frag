import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SavedUserProfile {
  displayName?: string;
  avatarUri?: string | null;
  coverUri?: string | null;
  region?: 'APAC' | 'NA' | 'EU';
}

const getStorageKey = (userId: string) => `@fragteman_profile_${userId}`;

export async function loadUserProfile(userId?: string): Promise<SavedUserProfile | null> {
  if (!userId) return null;
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveUserProfile(
  userId: string,
  updates: SavedUserProfile
): Promise<SavedUserProfile> {
  const existing = (await loadUserProfile(userId)) || {};
  const merged: SavedUserProfile = { ...existing, ...updates };
  await AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(merged));
  return merged;
}