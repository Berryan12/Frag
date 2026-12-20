import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';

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

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  // 1. Cek perangkat fisik (Emulator tidak bisa dapat push token)
  if (!Device.isDevice) {
    Alert.alert(
      'Perangkat Fisik Diperlukan',
      'Remote Push Notification harus dijalankan di HP asli (bukan emulator).'
    );
    return null;
  }

  // 2. Konfigurasi Notification Channel (Wajib untuk Android 8.0+)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'General Tactical Notifications',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#E53935',
      sound: 'default',
    });
  }

  // 3. Cek & minta izin notifikasi ke pengguna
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
    },
  });
}

// Membatalkan 1 notifikasi spesifik berdasarkan ID (Codelab 2)
export async function cancelSpecificReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// Membatalkan semua notifikasi terjadwal & membersihkan tray
export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}