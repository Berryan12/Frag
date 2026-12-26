import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { loadUserProfile } from '../../services/profileService';

const CARD_IMAGES = {
  valorant:
    'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/fullportrait.png',
  tournament:
    'https://media.valorant-api.com/agents/22697a3d-45bf-8dd7-4fec-84a9e28c69d7/fullportrait.png',
};

export default function HomeHubScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // State profil lokal yang tersimpan di AsyncStorage
  const [savedAvatar, setSavedAvatar] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const fetchProfile = async () => {
        if (!user?.id) return;
        const data = await loadUserProfile(user.id);
        setSavedAvatar(data?.avatarUri || null);
        setSavedName(data?.displayName || null);
      };
      fetchProfile();
    }, [user?.id])
  );

  const displayName =
    savedName ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'MuftiKintaro';

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    try {
      await signOut();
    } catch {
      Alert.alert('Gagal Logout', 'Terjadi kesalahan saat keluar dari akun.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Account Bar */}
      <View style={styles.topBar}>
        <Text style={styles.brandTitle}>FRAGTEMAN HUB</Text>
        <Pressable
          style={styles.accountBtn}
          onPress={() => setAccountMenuOpen(true)}
        >
          {savedAvatar ? (
            <Image source={{ uri: savedAvatar }} style={styles.accountAvatar} />
          ) : (
            <Ionicons name="person-circle-outline" size={20} color="#FFFFFF" />
          )}
          <Text style={styles.accountBtnText} numberOfLines={1}>
            {displayName}
          </Text>
          <Ionicons name="chevron-down" size={14} color="#9CA3AF" />
        </Pressable>
      </View>

      {/* Hero Section (Adaptasi Tracker Network) */}
      <View style={styles.heroSection}>
        <Text style={styles.heroBadge}>FRAGTEMAN NETWORK</Text>
        <Text style={styles.heroTitle}>
          INSIGHT TO <Text style={{ color: '#FF4655' }}>EVOLVE YOUR GAME</Text> AND
          COMPETE.
        </Text>
        <Text style={styles.heroSubtitle}>
          Pilih mode di bawah ini untuk memantau statistik Valorant atau bergabung
          dan membuat turnamen esports.
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>300M+</Text>
            <Text style={styles.statLabel}>PLAYERS TRACKED</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>25+</Text>
            <Text style={styles.statLabel}>ACTIVE TOURNAMENTS</Text>
          </View>
        </View>
      </View>

      {/* Section Heading */}
      <Text style={styles.sectionHeader}>PILIH FITUR UTAMA</Text>

      {/* 2 Pilihan Kartu Besar */}
      <View style={styles.cardList}>
        {/* Pilihan 1: Valorant Tracker */}
        <Pressable
          style={styles.featureCard}
          onPress={() => router.push('/tracker' as never)}
        >
          <Image
            source={{ uri: CARD_IMAGES.valorant }}
            style={styles.cardBgImage}
          />
          <View style={styles.cardOverlayValo} />
          <View style={styles.cardBadge}>
            <Text style={styles.cardBadgeText}>LIVE STATS</Text>
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>VALORANT TRACKER</Text>
            <Text style={styles.cardDesc}>
              Cek rank, K/D ratio, match history, top agents, maps & leaderboard.
            </Text>
            <View style={styles.cardAction}>
              <Text style={styles.cardActionText}>Buka Tracker</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </View>
          </View>
        </Pressable>

        {/* Pilihan 2: Turnamen */}
        <Pressable
          style={styles.featureCard}
          onPress={() => router.push('/tournaments' as never)}
        >
          <Image
            source={{ uri: CARD_IMAGES.tournament }}
            style={styles.cardBgImage}
          />
          <View style={styles.cardOverlayTourney} />
          <View style={[styles.cardBadge, { backgroundColor: '#F59E0B' }]}>
            <Text style={[styles.cardBadgeText, { color: '#111827' }]}>NEW</Text>
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>TURNAMEN</Text>
            <Text style={styles.cardDesc}>
              Cari jadwal turnamen terbuka, daftarkan timmu, atau buat turnamen sendiri.
            </Text>
            <View style={styles.cardAction}>
              <Text style={styles.cardActionText}>Jelajahi Turnamen</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </View>
          </View>
        </Pressable>
      </View>

      {/* Account Dropdown Modal */}
      <Modal
        visible={accountMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAccountMenuOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setAccountMenuOpen(false)}
        >
          <View style={styles.accountDropdown}>
            <View style={styles.dropdownHeader}>
              {savedAvatar ? (
                <Image source={{ uri: savedAvatar }} style={styles.dropdownAvatar} />
              ) : (
                <Ionicons name="person-circle" size={32} color="#D1D5DB" />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.dropdownName}>{displayName}</Text>
                <Text style={styles.dropdownEmail} numberOfLines={1}>
                  {user?.email || 'Tidak ada email'}
                </Text>
              </View>
            </View>

            <View style={styles.dropdownDivider} />

            <Pressable
              style={styles.dropdownItem}
              onPress={() => {
                setAccountMenuOpen(false);
                router.push('/edit-profile' as never);
              }}
            >
              <Ionicons name="create-outline" size={18} color="#E5E7EB" />
              <Text style={styles.dropdownItemText}>Edit Profile</Text>
            </Pressable>

            <View style={styles.dropdownDivider} />

            <Pressable style={styles.dropdownItem} onPress={handleSignOut}>
              <Ionicons name="power-outline" size={18} color="#F87171" />
              <Text style={[styles.dropdownItemText, { color: '#F87171' }]}>
                Sign Out
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F1419' },
  content: { padding: 16, paddingBottom: 36, gap: 18 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandTitle: { color: '#FF4655', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  accountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B222C',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
    maxWidth: 180,
  },
  accountAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  accountBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  heroSection: { gap: 10, marginTop: 4 },
  heroBadge: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
  },
  heroSubtitle: { color: '#9CA3AF', fontSize: 13, lineHeight: 19 },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B222C',
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
    gap: 16,
  },
  statItem: { flex: 1 },
  statDivider: { width: 1, height: 32, backgroundColor: '#2A3441' },
  statValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  statLabel: { color: '#9CA3AF', fontSize: 10, fontWeight: '700', marginTop: 2 },
  sectionHeader: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 4,
  },
  cardList: { gap: 14 },
  featureCard: {
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1B222C',
    justifyContent: 'flex-end',
    borderWidth: 1,
    borderColor: '#2A3441',
  },
  cardBgImage: {
    position: 'absolute',
    top: 0,
    right: -20,
    width: '75%',
    height: '115%',
    resizeMode: 'cover',
    opacity: 0.7,
  },
  cardOverlayValo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 70, 85, 0.22)',
  },
  cardOverlayTourney: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
  },
  cardBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: '#FF4655',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  cardBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  cardContent: {
    padding: 16,
    backgroundColor: 'rgba(15, 20, 25, 0.72)',
    gap: 4,
  },
  cardTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: 0.5 },
  cardDesc: { color: '#D1D5DB', fontSize: 12, lineHeight: 17 },
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  cardActionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 58,
    paddingRight: 16,
  },
  accountDropdown: {
    width: 240,
    backgroundColor: '#1F242D',
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#374151',
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
  },
  dropdownAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  dropdownName: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  dropdownEmail: { color: '#9CA3AF', fontSize: 11 },
  dropdownDivider: { height: 1, backgroundColor: '#374151', marginVertical: 4 },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 12,
  },
  dropdownItemText: { color: '#F3F4F6', fontSize: 13, fontWeight: '600' },
});