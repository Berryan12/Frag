import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  MOCK_TOURNAMENTS,
  getRandomMapBanner,
  validateTeamRegistration,
} from '../services/tournamentService';
import {
  TournamentCategory,
  TournamentFormat,
  TournamentItem,
  TournamentStatus,
} from '../types/tournament';

const STORAGE_TOURNAMENTS_KEY = '@fragteman_tournaments_v1';
const STORAGE_JOINED_KEY = '@fragteman_joined_tournaments_v1';

// Agar notifikasi lokal tetap tampil sebagai banner saat aplikasi sedang terbuka (foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const CATEGORY_FILTERS = ['Semua', '5v5 Competitive', 'Premier', 'Skirmish', 'Gratis'] as const;
type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

const STATUS_FILTERS: { key: 'All' | TournamentStatus; label: string }[] = [
  { key: 'All', label: 'Semua Status' },
  { key: 'Open', label: 'Buka Pendaftaran' },
  { key: 'Ongoing', label: 'Sedang Berlangsung' },
  { key: 'Full', label: 'Slot Penuh' },
  { key: 'Finished', label: 'Selesai' },
];

const FORMAT_OPTIONS: TournamentFormat[] = [
  '5v5 Single Elim',
  '5v5 Double Elim',
  '5v5 Swiss',
  '2v2 Skirmish',
];

const CATEGORY_OPTIONS: TournamentCategory[] = [
  '5v5 Competitive',
  'Premier',
  'Skirmish',
];

export default function TournamentsScreen() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<TournamentItem[]>(MOCK_TOURNAMENTS);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<'All' | TournamentStatus>('All');

  // Modal Daftar Tim
  const [registerTarget, setRegisterTarget] = useState<TournamentItem | null>(null);
  const [teamName, setTeamName] = useState('');
  const [captainId, setCaptainId] = useState('');

  // Modal Buat / Edit Turnamen
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newPrize, setNewPrize] = useState('');
  const [newFee, setNewFee] = useState('0');
  const [newMaxTeams, setNewMaxTeams] = useState('16');
  const [newCategory, setNewCategory] = useState<TournamentCategory>('5v5 Competitive');
  const [newFormat, setNewFormat] = useState<TournamentFormat>('5v5 Single Elim');

  // Helper Notifikasi Lokal (Modul 6) - Aman untuk Expo Go & APK
  const triggerLocalNotification = async (title: string, body: string) => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') return;

      // Pisahkan try/catch khusus Android channel agar jika Expo Go menolak,
      // notifikasi lokal tetap terkirim!
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync('fragteman-default', {
            name: 'FragTeman Turnamen',
            importance: Notifications.AndroidImportance.MAX,
          });
        } catch (channelErr) {
          console.log('Lewati channel setup di Expo Go:', channelErr);
        }
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: { screen: '/tournaments' },
        },
        trigger: null, // langsung tampil seketika
      });
    } catch (err) {
      console.warn('Gagal mengirim notifikasi lokal:', err);
    }
  };

  // Load data tersimpan saat halaman dibuka (Modul 4)
  useEffect(() => {
    const loadSaved = async () => {
      try {
        const [savedTournaments, savedJoined] = await Promise.all([
          AsyncStorage.getItem(STORAGE_TOURNAMENTS_KEY),
          AsyncStorage.getItem(STORAGE_JOINED_KEY),
        ]);
        if (savedTournaments) {
          setTournaments(JSON.parse(savedTournaments));
        }
        if (savedJoined) {
          setJoinedIds(JSON.parse(savedJoined));
        }
      } catch (e) {
        console.warn('Gagal memuat data turnamen:', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadSaved();
  }, []);

  // Simpan otomatis ke AsyncStorage
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_TOURNAMENTS_KEY, JSON.stringify(tournaments)).catch(() => {});
  }, [tournaments, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_JOINED_KEY, JSON.stringify(joinedIds)).catch(() => {});
  }, [joinedIds, isLoaded]);

  const filteredList = useMemo(() => {
    return tournaments.filter((t) => {
      const matchCat =
        selectedCategory === 'Semua'
          ? true
          : selectedCategory === 'Gratis'
          ? t.entryFee === 0
          : t.category === selectedCategory;

      const matchStatus = selectedStatus === 'All' || t.status === selectedStatus;
      return matchCat && matchStatus;
    });
  }, [tournaments, selectedCategory, selectedStatus]);

  const formatRupiah = (amount: number) =>
    amount === 0 ? 'GRATIS' : `Rp${amount.toLocaleString('id-ID')}`;

  const getStatusMeta = (status: TournamentStatus) => {
    if (status === 'Open') {
      return {
        label: 'BUKA PENDAFTARAN',
        dotColor: '#10B981',
        textColor: '#34D399',
        bg: 'rgba(16,185,129,0.14)',
      };
    }
    if (status === 'Ongoing') {
      return {
        label: 'SEDANG BERLANGSUNG',
        dotColor: '#F59E0B',
        textColor: '#FBBF24',
        bg: 'rgba(245,158,11,0.14)',
      };
    }
    if (status === 'Full') {
      return {
        label: 'SLOT PENUH',
        dotColor: '#9CA3AF',
        textColor: '#D1D5DB',
        bg: 'rgba(156,163,175,0.16)',
      };
    }
    return {
      label: 'SELESAI',
      dotColor: '#6B7280',
      textColor: '#9CA3AF',
      bg: 'rgba(107,114,128,0.14)',
    };
  };

  const openDetail = (item: TournamentItem) => {
    router.push({
      pathname: '/tournament-detail',
      params: {
        id: item.id,
        title: item.title,
        organizer: item.organizer,
        category: item.category,
        dateLabel: item.dateLabel,
        countdownLabel: item.countdownLabel,
        format: item.format,
        prizePool: item.prizePool,
        entryFee: String(item.entryFee),
        maxTeams: String(item.maxTeams),
        registeredTeams: String(item.registeredTeams),
        status: item.status,
        bannerUrl: item.bannerUrl,
      },
    } as never);
  };

  // Helper Reset Form Modal Buat / Edit
  const resetFormModal = () => {
    setCreateOpen(false);
    setEditingId(null);
    setNewTitle('');
    setNewDate('');
    setNewPrize('');
    setNewFee('0');
    setNewMaxTeams('16');
    setNewCategory('5v5 Competitive');
    setNewFormat('5v5 Single Elim');
  };

  // Buka Modal dalam Mode Buat Baru
  const openCreateTournament = () => {
    setEditingId(null);
    setNewTitle('');
    setNewDate('');
    setNewPrize('');
    setNewFee('0');
    setNewMaxTeams('16');
    setNewCategory('5v5 Competitive');
    setNewFormat('5v5 Single Elim');
    setCreateOpen(true);
  };

  // Buka Modal dalam Mode Edit
  const openEditTournament = (item: TournamentItem) => {
    setEditingId(item.id);
    setNewTitle(item.title);
    setNewDate(item.dateLabel);
    setNewPrize(item.prizePool);
    setNewFee(String(item.entryFee));
    setNewMaxTeams(String(item.maxTeams));
    setNewCategory(item.category);
    setNewFormat(item.format);
    setCreateOpen(true);
  };

  // Hapus Turnamen
  const handleDeleteTournament = (item: TournamentItem) => {
    Alert.alert(
      'Hapus Turnamen?',
      `Yakin ingin menghapus turnamen "${item.title}" secara permanen?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            setTournaments((prev) => prev.filter((t) => t.id !== item.id));
            setJoinedIds((prev) => prev.filter((id) => id !== item.id));
            Alert.alert('Terhapus', `Turnamen "${item.title}" berhasil dihapus.`);
          },
        },
      ]
    );
  };

  // Modul 3: Menggunakan Promise (.then, resolve, reject) saat konfirmasi daftar
  const handleConfirmRegister = () => {
    if (!registerTarget) return;
    const target = registerTarget;

    validateTeamRegistration(teamName, captainId)
      .then((validData) => {
        setTournaments((prev) =>
          prev.map((item) => {
            if (item.id !== target.id) return item;
            const nextCount = Math.min(item.registeredTeams + 1, item.maxTeams);
            return {
              ...item,
              registeredTeams: nextCount,
              status: nextCount >= item.maxTeams ? 'Full' : item.status,
            };
          })
        );
        setJoinedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));

        // Trigger Notifikasi Lokal (Modul 6)
        triggerLocalNotification(
          'Pendaftaran Berhasil!',
          `Tim "${validData.teamName}" (${validData.captainId}) resmi terdaftar di ${target.title}.`
        );

        Alert.alert(
          'Pendaftaran Berhasil',
          `Tim "${validData.teamName}" berhasil terdaftar di ${target.title}.`
        );
        setTeamName('');
        setCaptainId('');
        setRegisterTarget(null);
      })
      .catch((err: Error) => {
        Alert.alert('Validasi Gagal', err.message);
      });
  };

  const handleCancelRegister = (item: TournamentItem) => {
    Alert.alert(
      'Batal Daftar?',
      `Yakin ingin membatalkan pendaftaran tim kamu dari "${item.title}"?`,
      [
        { text: 'Tidak', style: 'cancel' },
        {
          text: 'Ya, Batalkan',
          style: 'destructive',
          onPress: () => {
            setTournaments((prev) =>
              prev.map((t) => {
                if (t.id !== item.id) return t;
                const nextCount = Math.max(t.registeredTeams - 1, 0);
                return {
                  ...t,
                  registeredTeams: nextCount,
                  status: t.status === 'Full' && nextCount < t.maxTeams ? 'Open' : t.status,
                };
              })
            );
            setJoinedIds((prev) => prev.filter((id) => id !== item.id));

            triggerLocalNotification(
              'Pendaftaran Dibatalkan',
              `Tim kamu telah keluar dari turnamen "${item.title}".`
            );
          },
        },
      ]
    );
  };

  // Simpan Turnamen (Mode Buat Baru atau Mode Edit)
  const handleSaveTournament = async () => {
    if (!newTitle.trim() || !newDate.trim()) {
      Alert.alert('Data belum lengkap', 'Nama turnamen dan tanggal wajib diisi.');
      return;
    }

    if (editingId) {
      setTournaments((prev) =>
        prev.map((item) => {
          if (item.id !== editingId) return item;
          const updatedMax = Number(newMaxTeams) || item.maxTeams;
          return {
            ...item,
            title: newTitle.trim(),
            dateLabel: newDate.trim(),
            prizePool: newPrize.trim() || item.prizePool,
            entryFee: Number(newFee) || 0,
            maxTeams: updatedMax,
            category: newCategory,
            format: newFormat,
            status:
              item.registeredTeams >= updatedMax
                ? 'Full'
                : item.status === 'Full'
                ? 'Open'
                : item.status,
          };
        })
      );
      Alert.alert('Perubahan Disimpan', `Turnamen "${newTitle.trim()}" berhasil diperbarui.`);
      resetFormModal();
      return;
    }

    let bannerUrl =
      'https://media.valorant-api.com/maps/92584fbe-486a-b1b2-9faa-39b0f486b498/splash.png';
    try {
      bannerUrl = await getRandomMapBanner();
    } catch {
      // Gunakan fallback banner jika offline
    }

    const created: TournamentItem = {
      id: `t-${Date.now()}`,
      title: newTitle.trim(),
      organizer: 'Komunitas FragTeman',
      category: newCategory,
      dateLabel: newDate.trim(),
      countdownLabel: 'Segera dimulai',
      format: newFormat,
      prizePool: newPrize.trim() || 'Rp250.000',
      entryFee: Number(newFee) || 0,
      maxTeams: Number(newMaxTeams) || 16,
      registeredTeams: 1,
      status: 'Open',
      bannerUrl,
    };

    setTournaments((prev) => [created, ...prev]);
    resetFormModal();
    setSelectedCategory('Semua');
    setSelectedStatus('All');

    triggerLocalNotification(
      'Turnamen Baru Dipublikasikan',
      `"${created.title}" sekarang terbuka untuk pendaftaran!`
    );
    Alert.alert('Turnamen Dibuat', `"${created.title}" sekarang terbuka untuk pendaftaran.`);
  };

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
          <Text style={styles.backText}>Hub</Text>
        </Pressable>
        <Text style={styles.brandTitle}>FRAGTEMAN</Text>
        <Pressable style={styles.createBtn} onPress={openCreateTournament}>
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>Buat</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Turnamen Aktif */}
        <View style={styles.heroHeader}>
          <Text style={styles.heroTitle}>Turnamen Aktif</Text>
          <Text style={styles.heroSub}>
            Temukan dan ikuti turnamen Valorant komunitas yang sedang berjalan.
          </Text>
        </View>

        {/* Filter Kategori Mode */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {CATEGORY_FILTERS.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                style={[styles.catPill, active && styles.catPillActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Filter Status */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {STATUS_FILTERS.map((st) => {
            const active = selectedStatus === st.key;
            return (
              <Pressable
                key={st.key}
                style={[styles.statusPill, active && styles.statusPillActive]}
                onPress={() => setSelectedStatus(st.key)}
              >
                <Text style={[styles.statusPillText, active && styles.statusPillTextActive]}>
                  {st.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* List Kartu Turnamen */}
        {filteredList.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.mutedText}>
              Belum ada turnamen Valorant yang cocok dengan filter ini.
            </Text>
          </View>
        ) : (
          filteredList.map((item) => {
            const isJoined = joinedIds.includes(item.id);
            const isFull = item.status === 'Full' || item.registeredTeams >= item.maxTeams;
            const canRegister = item.status === 'Open' && !isFull && !isJoined;
            const canCancel = isJoined && item.status !== 'Ongoing' && item.status !== 'Finished';
            const meta = getStatusMeta(item.status);

            return (
              <View key={item.id} style={styles.card}>
                {/* Area Klik ke Detail Turnamen */}
                <Pressable onPress={() => openDetail(item)}>
                  <Image source={{ uri: item.bannerUrl }} style={styles.bannerImg} />

                  <View style={styles.cardBodyTop}>
                    <View style={styles.badgeRow}>
                      <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                        <View style={[styles.statusDot, { backgroundColor: meta.dotColor }]} />
                        <Text style={[styles.statusBadgeText, { color: meta.textColor }]}>
                          {meta.label}
                        </Text>
                      </View>

                      <View style={styles.actionIconsRow}>
                        <View style={styles.modeTag}>
                          <Text style={styles.modeTagText}>{item.category.toUpperCase()}</Text>
                        </View>
                        <Pressable
                          style={styles.iconBtn}
                          onPress={() => openEditTournament(item)}
                        >
                          <Ionicons name="pencil" size={13} color="#FFFFFF" />
                        </Pressable>
                        <Pressable
                          style={[styles.iconBtn, styles.deleteIconBtn]}
                          onPress={() => handleDeleteTournament(item)}
                        >
                          <Ionicons name="trash-outline" size={13} color="#F87171" />
                        </Pressable>
                      </View>
                    </View>

                    <Text style={styles.cardTitle}>{item.title}</Text>

                    <View style={styles.infoList}>
                      <View style={styles.infoRow}>
                        <Ionicons name="time-outline" size={14} color="#9CA3AF" />
                        <Text style={styles.infoText}>{item.dateLabel}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Ionicons name="people-outline" size={14} color="#60A5FA" />
                        <Text style={styles.infoText}>
                          {item.registeredTeams}/{item.maxTeams} tim terdaftar
                        </Text>
                      </View>
                      <Text style={styles.countdownText}>{item.countdownLabel}</Text>
                    </View>
                  </View>
                </Pressable>

                <View style={styles.cardBodyBottom}>
                  <View style={styles.divider} />

                  <View style={styles.prizeRow}>
                    <View>
                      <Text style={styles.metaLabel}>PRIZE POOL</Text>
                      <Text style={styles.prizeValue}>{item.prizePool}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.metaLabel}>BIAYA DAFTAR</Text>
                      {item.entryFee === 0 ? (
                        <View style={styles.freeBadge}>
                          <Text style={styles.freeBadgeText}>GRATIS</Text>
                        </View>
                      ) : (
                        <Text style={styles.feeValue}>{formatRupiah(item.entryFee)}</Text>
                      )}
                    </View>
                  </View>

                  {/* Tombol Aksi: Daftar / Batal Daftar */}
                  {isJoined ? (
                    <View style={styles.joinedActionRow}>
                      <View style={[styles.ctaBtn, styles.ctaJoined, { flex: 1 }]}>
                        <Text style={styles.ctaText}>SUDAH TERDAFTAR</Text>
                      </View>
                      {canCancel && (
                        <Pressable
                          style={[styles.ctaBtn, styles.ctaCancel]}
                          onPress={() => handleCancelRegister(item)}
                        >
                          <Text style={styles.ctaCancelText}>BATAL</Text>
                        </Pressable>
                      )}
                    </View>
                  ) : (
                    <Pressable
                      style={[
                        styles.ctaBtn,
                        !canRegister && styles.ctaDisabled,
                      ]}
                      disabled={!canRegister}
                      onPress={() => setRegisterTarget(item)}
                    >
                      <Text style={styles.ctaText}>
                        {item.status === 'Finished'
                          ? 'TURNAMEN SELESAI'
                          : item.status === 'Ongoing'
                          ? 'SEDANG BERLANGSUNG'
                          : isFull
                          ? 'SLOT PENUH'
                          : 'DAFTAR SEKARANG'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Modal Daftar Tim */}
      <Modal
        visible={!!registerTarget}
        transparent
        animationType="slide"
        onRequestClose={() => setRegisterTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Daftar Tim</Text>
            <Text style={styles.mutedText}>{registerTarget?.title}</Text>

            <Text style={styles.inputLabel}>Nama Tim</Text>
            <TextInput
              value={teamName}
              onChangeText={setTeamName}
              placeholder="Contoh: SSV TEAM"
              placeholderTextColor="#6B7280"
              style={styles.input}
            />

            <Text style={styles.inputLabel}>Riot ID Kapten</Text>
            <TextInput
              value={captainId}
              onChangeText={setCaptainId}
              placeholder="Contoh: AghXo#eyyen"
              placeholderTextColor="#6B7280"
              style={styles.input}
            />

            <View style={styles.modalBtnRow}>
              <Pressable style={styles.cancelBtn} onPress={() => setRegisterTarget(null)}>
                <Text style={styles.cancelBtnText}>Batal</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={handleConfirmRegister}>
                <Text style={styles.saveBtnText}>Konfirmasi</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Buat / Edit Turnamen */}
      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={resetFormModal}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollWrap}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Turnamen' : 'Buat Turnamen Valorant'}
              </Text>

              <Text style={styles.inputLabel}>Nama Turnamen</Text>
              <TextInput
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="Contoh: Weekend Clash #1"
                placeholderTextColor="#6B7280"
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Tanggal & Waktu</Text>
              <TextInput
                value={newDate}
                onChangeText={setNewDate}
                placeholder="Contoh: Rab, 30 Des 2026 • 19:00 WIB"
                placeholderTextColor="#6B7280"
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Prize Pool</Text>
              <TextInput
                value={newPrize}
                onChangeText={setNewPrize}
                placeholder="Contoh: Rp 500.000"
                placeholderTextColor="#6B7280"
                style={styles.input}
              />

              <View style={styles.rowTwo}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Biaya Daftar (0 = Gratis)</Text>
                  <TextInput
                    value={newFee}
                    onChangeText={setNewFee}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Maksimal Tim</Text>
                  <TextInput
                    value={newMaxTeams}
                    onChangeText={setNewMaxTeams}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Kategori Mode</Text>
              <View style={styles.chipRow}>
                {CATEGORY_OPTIONS.map((cat) => (
                  <Pressable
                    key={cat}
                    style={[styles.selectChip, newCategory === cat && styles.selectChipActive]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text style={styles.selectChipText}>{cat}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.inputLabel}>Format Bracket</Text>
              <View style={styles.chipRow}>
                {FORMAT_OPTIONS.map((fmt) => (
                  <Pressable
                    key={fmt}
                    style={[styles.selectChip, newFormat === fmt && styles.selectChipActive]}
                    onPress={() => setNewFormat(fmt)}
                  >
                    <Text style={styles.selectChipText}>{fmt}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.modalBtnRow}>
                <Pressable style={styles.cancelBtn} onPress={resetFormModal}>
                  <Text style={styles.cancelBtnText}>Batal</Text>
                </Pressable>
                <Pressable style={styles.saveBtn} onPress={handleSaveTournament}>
                  <Text style={styles.saveBtnText}>
                    {editingId ? 'Simpan Perubahan' : 'Publikasikan'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0C' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#111216',
    borderBottomWidth: 1,
    borderBottomColor: '#1F2026',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, width: 70 },
  backText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  brandTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900', letterSpacing: 1.5 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF4F38',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  scrollContent: { padding: 14, paddingBottom: 38, gap: 14 },
  heroHeader: { gap: 4, marginTop: 2 },
  heroTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '900' },
  heroSub: { color: '#9CA3AF', fontSize: 13, lineHeight: 19 },
  pillRow: { gap: 8, paddingRight: 10 },
  catPill: {
    backgroundColor: '#1C1D22',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2A2C35',
  },
  catPillActive: { backgroundColor: '#FF4F38', borderColor: '#FF4F38' },
  catPillText: { color: '#D1D5DB', fontSize: 12, fontWeight: '700' },
  catPillTextActive: { color: '#FFFFFF' },
  statusPill: {
    backgroundColor: '#14151A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2A2C35',
  },
  statusPillActive: { backgroundColor: '#2A2C35', borderColor: '#E5E7EB' },
  statusPillText: { color: '#9CA3AF', fontSize: 11, fontWeight: '600' },
  statusPillTextActive: { color: '#FFFFFF' },
  emptyCard: {
    backgroundColor: '#15161B',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#15161B',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#262730',
  },
  bannerImg: { width: '100%', height: 140, resizeMode: 'cover' },
  cardBodyTop: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 10, gap: 10 },
  cardBodyBottom: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  modeTag: {
    backgroundColor: '#23242C',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modeTagText: { color: '#D1D5DB', fontSize: 10, fontWeight: '800' },
  iconBtn: {
    backgroundColor: '#2A2C35',
    padding: 5,
    borderRadius: 6,
  },
  deleteIconBtn: {
    backgroundColor: 'rgba(239,68,68,0.14)',
  },
  cardTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  infoList: { gap: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { color: '#D1D5DB', fontSize: 12 },
  countdownText: { color: '#34D399', fontSize: 12, fontWeight: '700', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#262730', marginVertical: 2 },
  prizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  metaLabel: { color: '#6B7280', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  prizeValue: { color: '#F59E0B', fontSize: 19, fontWeight: '900', marginTop: 2 },
  freeBadge: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  freeBadgeText: { color: '#34D399', fontSize: 11, fontWeight: '900' },
  feeValue: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 3 },
  joinedActionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  ctaBtn: {
    backgroundColor: '#FF4F38',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaJoined: { backgroundColor: '#10B981', marginTop: 0 },
  ctaCancel: {
    backgroundColor: '#272832',
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingHorizontal: 18,
    marginTop: 0,
  },
  ctaDisabled: { backgroundColor: '#272832' },
  ctaText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.6 },
  ctaCancelText: { color: '#F87171', fontSize: 12, fontWeight: '900', letterSpacing: 0.6 },
  mutedText: { color: '#9CA3AF', fontSize: 12 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  modalScrollWrap: { flexGrow: 1, justifyContent: 'center' },
  modalCard: { backgroundColor: '#15161B', borderRadius: 14, padding: 18, gap: 8 },
  modalTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  inputLabel: { color: '#D1D5DB', fontSize: 12, fontWeight: '700', marginTop: 4 },
  input: {
    backgroundColor: '#0E0F13',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#262730',
  },
  rowTwo: { flexDirection: 'row', gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  selectChip: {
    backgroundColor: '#0E0F13',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#262730',
  },
  selectChipActive: { backgroundColor: '#FF4F38', borderColor: '#FF4F38' },
  selectChipText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  modalBtnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#262730',
  },
  cancelBtnText: { color: '#E5E7EB', fontWeight: '700', fontSize: 12 },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FF4F38',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
});