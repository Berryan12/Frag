import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { loadUserProfile, saveUserProfile } from '../services/profileService';

type SettingsMenu =
  | 'Edit Profile'
  | 'Notifications'
  | 'Linked Accounts'
  | 'Geo Settings'
  | 'Change Username'
  | 'Change Email'
  | 'Change Password'
  | 'Delete Account';

const MENU_ITEMS: { key: SettingsMenu; icon: keyof typeof Ionicons.glyphMap; danger?: boolean }[] = [
  { key: 'Edit Profile', icon: 'person-outline' },
  { key: 'Notifications', icon: 'notifications-outline' },
  { key: 'Linked Accounts', icon: 'link-outline' },
  { key: 'Geo Settings', icon: 'location-outline' },
  { key: 'Change Username', icon: 'at-outline' },
  { key: 'Change Email', icon: 'mail-outline' },
  { key: 'Change Password', icon: 'lock-closed-outline' },
  { key: 'Delete Account', icon: 'trash-outline', danger: true },
];

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const [activeMenu, setActiveMenu] = useState<SettingsMenu>('Edit Profile');
  const [username, setUsername] = useState(
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'MuftiKintaro'
  );
  const [email, setEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [region, setRegion] = useState<'APAC' | 'NA' | 'EU'>('APAC');

  // State foto profil & cover banner
  const [profileUri, setProfileUri] = useState<string | null>(null);
  const [coverUri, setCoverUri] = useState<string | null>(null);

  // Muat data profil yang sudah tersimpan di AsyncStorage
  useEffect(() => {
    const loadSaved = async () => {
      if (!user?.id) return;
      const saved = await loadUserProfile(user.id);
      if (saved?.displayName) setUsername(saved.displayName);
      if (saved?.avatarUri) setProfileUri(saved.avatarUri);
      if (saved?.coverUri) setCoverUri(saved.coverUri);
      if (saved?.region) setRegion(saved.region);
    };
    loadSaved();
  }, [user?.id]);

  // 1. Ambil foto langsung dari Kamera (Modul 5: Camera)
  const takePhoto = async (target: 'profile' | 'cover') => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Izin Kamera Ditolak',
        'Aktifkan izin kamera di pengaturan perangkat untuk mengambil foto secara langsung.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: target === 'profile' ? [1, 1] : [16, 6],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      if (target === 'profile') {
        setProfileUri(result.assets[0].uri);
      } else {
        setCoverUri(result.assets[0].uri);
      }
    }
  };

  // 2. Pilih foto dari Galeri
  const pickFromGallery = async (target: 'profile' | 'cover') => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Izin Ditolak', 'Izinkan akses galeri untuk mengganti foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: target === 'profile' ? [1, 1] : [16, 6],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      if (target === 'profile') {
        setProfileUri(result.assets[0].uri);
      } else {
        setCoverUri(result.assets[0].uri);
      }
    }
  };

  // 3. Tampilkan pilihan sumber foto: Kamera atau Galeri
  const handleSelectImageSource = (target: 'profile' | 'cover') => {
    Alert.alert(
      target === 'profile' ? 'Ganti Foto Profil' : 'Ganti Cover Image',
      'Pilih sumber foto:',
      [
        { text: 'Ambil dari Kamera', onPress: () => takePhoto(target) },
        { text: 'Pilih dari Galeri', onPress: () => pickFromGallery(target) },
        { text: 'Batal', style: 'cancel' },
      ]
    );
  };

  const handleMenuPress = (key: SettingsMenu) => {
    if (key === 'Notifications') {
      router.push('/notifications' as never);
      return;
    }
    setActiveMenu(key);
  };

  const handleSave = async () => {
    if (!user?.id) {
      Alert.alert('Gagal', 'User tidak ditemukan.');
      return;
    }

    try {
      await saveUserProfile(user.id, {
        displayName: username.trim() || undefined,
        avatarUri: profileUri,
        coverUri: coverUri,
        region,
      });
      Alert.alert('Tersimpan', `Perubahan pada "${activeMenu}" berhasil disimpan.`);
    } catch {
      Alert.alert('Error', 'Gagal menyimpan perubahan profil.');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Hapus Akun',
      'Yakin ingin keluar dan menghapus sesi akun demo ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          <Text style={styles.backText}>Kembali</Text>
        </Pressable>
        <Text style={styles.headerTitle}>SETTINGS</Text>
        <View style={{ width: 70 }} />
      </View>

      {/* Menu Horizontal (Adaptasi Sidebar Tracker.gg untuk Mobile) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.menuScroll}
        contentContainerStyle={styles.menuContent}
      >
        {MENU_ITEMS.map((item) => {
          const active = activeMenu === item.key;
          return (
            <Pressable
              key={item.key}
              style={[styles.menuChip, active && styles.menuChipActive]}
              onPress={() => handleMenuPress(item.key)}
            >
              <Ionicons
                name={item.icon}
                size={15}
                color={item.danger ? '#F87171' : active ? '#FFFFFF' : '#9CA3AF'}
              />
              <Text
                style={[
                  styles.menuChipText,
                  active && styles.menuChipTextActive,
                  item.danger && { color: '#F87171' },
                ]}
              >
                {item.key}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Content Area */}
      <ScrollView contentContainerStyle={styles.body}>
        {/* 1. EDIT PROFILE */}
        {activeMenu === 'Edit Profile' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>EDIT PROFILE</Text>
            <Text style={styles.subText}>
              Perubahan akan diterapkan ke semua profil yang terhubung secara default.
            </Text>

            {/* Cover Image */}
            <Text style={styles.fieldLabel}>Cover Image</Text>
            <Text style={styles.fieldHint}>jpg atau png, rasio 16:6 disarankan.</Text>
            <Pressable
              style={styles.coverBox}
              onPress={() => handleSelectImageSource('cover')}
            >
              {coverUri ? (
                <Image source={{ uri: coverUri }} style={styles.coverPreview} />
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <Ionicons name="image-outline" size={24} color="#9CA3AF" />
                  <Text style={styles.uploadText}>Upload Cover Image</Text>
                </View>
              )}
            </Pressable>

            {/* Profile Image */}
            <Text style={styles.fieldLabel}>Profile Image</Text>
            <Text style={styles.fieldHint}>jpg atau png, rasio 1:1.</Text>
            <View style={styles.profileRow}>
              <Pressable
                style={styles.avatarCircle}
                onPress={() => handleSelectImageSource('profile')}
              >
                {profileUri ? (
                  <Image source={{ uri: profileUri }} style={styles.avatarImg} />
                ) : (
                  <Ionicons name="person" size={34} color="#9CA3AF" />
                )}
              </Pressable>
              <Pressable
                style={styles.uploadBtn}
                onPress={() => handleSelectImageSource('profile')}
              >
                <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
                <Text style={styles.uploadBtnText}>Ganti Foto Profil</Text>
              </Pressable>
            </View>

            <View style={styles.actionRow}>
              <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* 2. LINKED ACCOUNTS */}
        {activeMenu === 'Linked Accounts' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>LINKED ACCOUNTS</Text>
            <Text style={styles.subText}>Hubungkan akun game kamu ke FragTeman.</Text>
            <View style={styles.infoRow}>
              <Ionicons name="game-controller-outline" size={20} color="#FF4655" />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>Riot Games ID</Text>
                <Text style={styles.fieldHint}>AghXo#eyyen (Mock Demo)</Text>
              </View>
              <Text style={styles.badgeGreen}>Connected</Text>
            </View>
          </View>
        )}

        {/* 3. GEO SETTINGS */}
        {activeMenu === 'Geo Settings' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>GEO SETTINGS</Text>
            <Text style={styles.subText}>Pilih region server utama untuk leaderboard.</Text>
            <View style={styles.regionRow}>
              {(['APAC', 'NA', 'EU'] as const).map((r) => (
                <Pressable
                  key={r}
                  style={[styles.regionBtn, region === r && styles.regionBtnActive]}
                  onPress={() => setRegion(r)}
                >
                  <Text style={styles.regionText}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Save Region</Text>
            </Pressable>
          </View>
        )}

        {/* 4. CHANGE USERNAME */}
        {activeMenu === 'Change Username' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>CHANGE USERNAME</Text>
            <Text style={styles.fieldLabel}>Username Baru</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              style={styles.input}
              placeholder="Masukkan username"
              placeholderTextColor="#6B7280"
            />
            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Save Username</Text>
            </Pressable>
          </View>
        )}

        {/* 5. CHANGE EMAIL */}
        {activeMenu === 'Change Email' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>CHANGE EMAIL</Text>
            <Text style={styles.fieldLabel}>Email Aktif</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="email@contoh.com"
              placeholderTextColor="#6B7280"
            />
            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Update Email</Text>
            </Pressable>
          </View>
        )}

        {/* 6. CHANGE PASSWORD */}
        {activeMenu === 'Change Password' && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>CHANGE PASSWORD</Text>
            <Text style={styles.fieldLabel}>Password Baru</Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              style={styles.input}
              secureTextEntry
              placeholder="Minimal 6 karakter"
              placeholderTextColor="#6B7280"
            />
            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Update Password</Text>
            </Pressable>
          </View>
        )}

        {/* 7. DELETE ACCOUNT */}
        {activeMenu === 'Delete Account' && (
          <View style={styles.card}>
            <Text style={[styles.sectionTitle, { color: '#F87171' }]}>DELETE ACCOUNT</Text>
            <Text style={styles.subText}>
              Tindakan ini akan mengeluarkan akunmu dari aplikasi FragTeman.
            </Text>
            <Pressable style={styles.deleteBtn} onPress={handleDeleteAccount}>
              <Text style={styles.saveText}>Delete Account</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0F1419' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#141A21',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 70 },
  backText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  headerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  menuScroll: {
    maxHeight: 50,
    backgroundColor: '#141A21',
    borderBottomWidth: 1,
    borderBottomColor: '#252E3B',
  },
  menuContent: { paddingHorizontal: 14, alignItems: 'center', gap: 8 },
  menuChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#1B222C',
  },
  menuChipActive: { backgroundColor: '#374151', borderLeftWidth: 3, borderLeftColor: '#FFFFFF' },
  menuChipText: { color: '#9CA3AF', fontSize: 12, fontWeight: '600' },
  menuChipTextActive: { color: '#FFFFFF' },
  body: { padding: 14, paddingBottom: 36 },
  card: { backgroundColor: '#1B222C', borderRadius: 12, padding: 16, gap: 12 },
  sectionTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  subText: { color: '#9CA3AF', fontSize: 12, lineHeight: 18 },
  fieldLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 4 },
  fieldHint: { color: '#9CA3AF', fontSize: 11, marginTop: -8 },
  coverBox: {
    height: 120,
    borderRadius: 10,
    backgroundColor: '#11161D',
    borderWidth: 1,
    borderColor: '#374151',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  uploadPlaceholder: { alignItems: 'center', gap: 6 },
  uploadText: { color: '#9CA3AF', fontSize: 12, fontWeight: '600' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#11161D',
    borderWidth: 2,
    borderColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2A3441',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  uploadBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#2A3441',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelText: { color: '#F87171', fontSize: 13, fontWeight: '700' },
  saveBtn: {
    flex: 1,
    backgroundColor: '#374151',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  deleteBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#11161D',
    padding: 12,
    borderRadius: 8,
  },
  itemTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  badgeGreen: { color: '#34D399', fontSize: 11, fontWeight: '800' },
  regionRow: { flexDirection: 'row', gap: 8 },
  regionBtn: {
    flex: 1,
    backgroundColor: '#11161D',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  regionBtnActive: { backgroundColor: '#FF4655' },
  regionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  input: {
    backgroundColor: '#11161D',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
  },
});