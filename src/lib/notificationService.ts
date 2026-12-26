import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Alert, Platform } from 'react-native';

const CHANNEL_ID = 'frag_default';
const DAILY_REMINDER_ID = 'frag-daily-reminder';
const DAILY_REMINDER_KEY = 'frag_daily_reminder_enabled';

// Konfigurasi agar notifikasi tetap muncul banner & suara saat aplikasi terbuka (Foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Helper: Pastikan Android notification channel dibuat dengan aman
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'FRAG Default',
        importance: Notifications.AndroidImportance.MAX,
      });
    } catch (channelError) {
      console.warn('Channel setup warning (diabaikan):', channelError);
    }
  }
}

// Ambil status tersimpan (enabled / disabled) dari SecureStore
export async function getDailyReminderStatus(): Promise<boolean> {
  try {
    const saved = await SecureStore.getItemAsync(DAILY_REMINDER_KEY);
    return saved === 'true';
  } catch {
    return false;
  }
}

export async function setDailyReminderEnabled(
  enabled: boolean,
  hour = 9,
  minute = 35
): Promise<boolean> {
  await ensureAndroidChannel();

  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
  } catch {

  }

  if (enabled) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      Alert.alert(
        'Izin Ditolak',
        'Aktifkan izin notifikasi di pengaturan HP agar pengingat harian bisa berjalan.'
      );
      await SecureStore.setItemAsync(DAILY_REMINDER_KEY, 'false');
      return false;
    }

    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_REMINDER_ID,
      content: {
        title: 'Daily Check-In',
        body: 'Waktunya cek misi aktif dan rekomendasi agent hari ini!',
        sound: true,
        data: { screen: '/explore' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: CHANNEL_ID,
      },
    });
  }

  await SecureStore.setItemAsync(DAILY_REMINDER_KEY, enabled ? 'true' : 'false');
  return enabled;
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  // 1. Cek perangkat fisik (Emulator tidak bisa dapat push token)
  if (!Device.isDevice) {
    Alert.alert(
      'Perangkat Fisik Diperlukan',
      'Remote Push Notification harus dijalankan di HP asli (bukan emulator).'
    );
    return null;
  }

  // 2. Cek & minta izin notifikasi ke pengguna TERLEBIH DAHULU
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    Alert.alert(
      'Izin Ditolak',
      'Aktifkan izin notifikasi di pengaturan HP agar bisa menerima pesan dari HQ.'
    );
    return null;
  }

  // 3. Konfigurasi Notification Channel (Wajib untuk Android 8.0+)
  await ensureAndroidChannel();

  // 4. Ambil ExponentPushToken
  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    console.log('Your Device Push Token:', pushTokenData.data);
    return pushTokenData.data;
  } catch (error) {
    console.error('Failed to obtain push token:', error);
    return null;
  }
}

// Notifikasi Lokal Instan (langsung muncul)
export async function sendInstantLocalNotification() {
  await ensureAndroidChannel();
  return await Notifications.scheduleNotificationAsync({
    content: {
      title: 'FRAG Tactical Alert!',
      body: 'Duelist recommendation updated. Cek agent terbaikmu sekarang!',
      sound: true,
      data: { screen: '/notifications' },
    },
    trigger: null,
  });
}

// Notifikasi Lokal Terjadwal (5 detik) + mengembalikan ID untuk dibatalkan
export async function scheduleFiveSecondNotification(): Promise<string> {
  await ensureAndroidChannel();
  return await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Match Reminder (5 Detik)',
      body: 'Waktunya push rank bersama squad! Buka FRAG untuk cek statistik.',
      sound: true,
      data: { screen: '/explore' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL_ID,
    },
  });
}

export async function cancelSpecificReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}