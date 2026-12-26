import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { COLORS } from '../constants/styles';
import {
  cancelSpecificReminder,
  clearAllReminders,
  getDailyReminderStatus,
  registerForPushNotificationsAsync,
  scheduleFiveSecondNotification,
  sendInstantLocalNotification,
  setDailyReminderEnabled,
} from '../lib/notificationService';

export default function NotificationsScreen() {
  const router = useRouter();
  const [pushToken, setPushToken] = useState<string>('');
  const [loadingToken, setLoadingToken] = useState<boolean>(false);
  const [lastScheduledId, setLastScheduledId] = useState<string | null>(null);
  const [dailyEnabled, setDailyEnabled] = useState<boolean>(false);

  // Muat status Pengingat Harian yang tersimpan saat halaman dibuka
  useEffect(() => {
    void getDailyReminderStatus().then(setDailyEnabled);
  }, []);

  const handleToggleDailyReminder = async (value: boolean) => {
    const result = await setDailyReminderEnabled(value, 9, 25);
    setDailyEnabled(result);
    Alert.alert(
      result ? 'Pengingat Harian Aktif' : 'Pengingat Harian Nonaktif',
      result
        ? 'Notifikasi pengingat akan muncul setiap hari pukul 08:00.'
        : 'Pengingat harian berhasil dimatikan.'
    );
  };

  const handleGetToken = async () => {
    setLoadingToken(true);
    const token = await registerForPushNotificationsAsync();
    if (token) {
      setPushToken(token);
    }
    setLoadingToken(false);
  };

  const handleCopyToken = async () => {
    if (!pushToken) return;
    await Clipboard.setStringAsync(pushToken);
    Alert.alert('Tersalin', 'ExponentPushToken berhasil disalin ke clipboard!');
  };

  const handleSchedule5s = async () => {
    const id = await scheduleFiveSecondNotification();
    setLastScheduledId(id);
    Alert.alert(
      'Dijadwalkan',
      `Notifikasi akan muncul dalam 5 detik.\nID: ${id}`
    );
  };

  const handleCancelLast = async () => {
    if (!lastScheduledId) {
      Alert.alert('Info', 'Belum ada notifikasi terjadwal untuk dibatalkan.');
      return;
    }
    await cancelSpecificReminder(lastScheduledId);
    setLastScheduledId(null);
    Alert.alert('Mission Aborted', 'Notifikasi terjadwal berhasil dibatalkan!');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View>
            <Text style={styles.title}>PUSAT PESAN</Text>
            <Text style={styles.subtitle}>Local & Remote Push Notification</Text>
          </View>
        </View>

        {/* SECTION 1: DAILY REMINDER (PERSISTED) */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>DAILY REMINDER</Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchTitle}>Pengingat Harian (09:25)</Text>
              <Text style={styles.desc}>
                {dailyEnabled
                  ? 'Aktif — status tersimpan di perangkat'
                  : 'Nonaktif — geser untuk mengaktifkan'}
              </Text>
            </View>
            <Switch
              value={dailyEnabled}
              onValueChange={(value) => void handleToggleDailyReminder(value)}
              trackColor={{ false: '#3F3F46', true: COLORS.red }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* SECTION 2: LOCAL & SCHEDULED */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>LOCAL & SCHEDULED</Text>

          <Pressable
            style={styles.primaryBtn}
            onPress={() => void sendInstantLocalNotification()}
          >
            <Ionicons name="flash-outline" size={18} color="#FFFFFF" />
            <Text style={styles.btnText}>Kirim Notifikasi Instan</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryBtn}
            onPress={() => void handleSchedule5s()}
          >
            <Ionicons name="time-outline" size={18} color={COLORS.text} />
            <Text style={styles.btnText}>Jadwalkan Notifikasi (5 Detik)</Text>
          </Pressable>

          <Pressable
            style={styles.outlineBtn}
            onPress={() => void handleCancelLast()}
          >
            <Ionicons name="close-circle-outline" size={18} color={COLORS.red} />
            <Text style={[styles.btnText, { color: COLORS.red }]}>
              Batalkan Notifikasi Terakhir
            </Text>
          </Pressable>

          <Pressable
            style={styles.outlineBtn}
            onPress={() => {
              void clearAllReminders();
              setLastScheduledId(null);
              Alert.alert('Tray Cleared', 'Semua pengingat berhasil dibersihkan.');
            }}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.muted} />
            <Text style={[styles.btnText, { color: COLORS.muted }]}>
              Hapus Semua Pengingat
            </Text>
          </Pressable>
        </View>

        {/* SECTION 3: REMOTE PUSH TOKEN */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>REMOTE PUSH TOKEN</Text>
          <Text style={styles.desc}>
            Ambil ExponentPushToken perangkatmu untuk diuji di expo.dev/notifications.
          </Text>

          <Pressable
            style={styles.primaryBtn}
            onPress={() => void handleGetToken()}
            disabled={loadingToken}
          >
            {loadingToken ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="key-outline" size={18} color="#FFFFFF" />
                <Text style={styles.btnText}>Dapatkan Push Token</Text>
              </>
            )}
          </Pressable>

          {pushToken !== '' && (
            <View style={styles.tokenBox}>
              <Text style={styles.tokenText} selectable>
                {pushToken}
              </Text>
              <Pressable style={styles.copyBtn} onPress={() => void handleCopyToken()}>
                <Ionicons name="copy-outline" size={16} color="#FFFFFF" />
                <Text style={styles.copyText}>Copy Token</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '900' },
  subtitle: { color: COLORS.muted, fontSize: 12 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { color: COLORS.text, fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  desc: { color: COLORS.muted, fontSize: 13, lineHeight: 18 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.red,
    paddingVertical: 12,
    borderRadius: 10,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#27272A',
    paddingVertical: 12,
    borderRadius: 10,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  tokenBox: {
    backgroundColor: '#09090B',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  tokenText: { color: '#4ADE80', fontSize: 12 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.red,
    paddingVertical: 8,
    borderRadius: 8,
  },
  copyText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});