import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

type DetailTab = 'Detail' | 'Bracket' | 'Teams';

interface BracketMatch {
  id: string;
  teamA: string;
  scoreA: string;
  teamB: string;
  scoreB: string;
  winner?: 'A' | 'B';
}

interface BracketRound {
  title: string;
  matches: BracketMatch[];
}

interface TeamRow {
  seed: string;
  name: string;
  tag: string;
  captain: string;
  players: string;
  eliminated?: boolean;
}

export default function TournamentDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    title?: string;
    organizer?: string;
    category?: string;
    dateLabel?: string;
    countdownLabel?: string;
    format?: string;
    prizePool?: string;
    entryFee?: string;
    maxTeams?: string;
    registeredTeams?: string;
    status?: string;
    bannerUrl?: string;
  }>();

  const [activeTab, setActiveTab] = useState<DetailTab>('Detail');
  const [teamSearch, setTeamSearch] = useState('');
  const [following, setFollowing] = useState(false);

  const status = params.status || 'Open';
  const isBracketPublished = status === 'Ongoing' || status === 'Finished';

  const entryFeeNum = Number(params.entryFee || 0);
  const feeLabel =
    entryFeeNum === 0 ? 'Gratis' : `Rp${entryFeeNum.toLocaleString('id-ID')}`;

  const registeredNum = Number(params.registeredTeams || 0);
  const maxTeamsNum = Math.max(Number(params.maxTeams || 16), 1);
  const fillPct = Math.min(100, Math.round((registeredNum / maxTeamsNum) * 100));

  const statusMeta = useMemo(() => {
    if (status === 'Ongoing') {
      return { label: 'SEDANG BERLANGSUNG', dot: '#FBBF24', text: '#FBBF24' };
    }
    if (status === 'Finished') {
      return { label: 'SELESAI', dot: '#9CA3AF', text: '#D1D5DB' };
    }
    if (status === 'Full') {
      return { label: 'SLOT PENUH', dot: '#F87171', text: '#F87171' };
    }
    return { label: 'BUKA PENDAFTARAN', dot: '#34D399', text: '#34D399' };
  }, [status]);

  const bracketRounds: BracketRound[] = useMemo(
    () => [
      {
        title: 'BABAK 1',
        matches: [
          { id: 'r1m1', teamA: 'OMPRENG', scoreA: '0', teamB: 'Hah? Hihuuu', scoreB: '1', winner: 'B' },
          { id: 'r1m2', teamA: 'PMO', scoreA: '0', teamB: 'Huhe', scoreB: '1', winner: 'B' },
        ],
      },
      {
        title: 'BABAK 2',
        matches: [
          { id: 'r2m1', teamA: 'ManukJawa', scoreA: '6', teamB: 'Hah? Hihuuu', scoreB: '13', winner: 'B' },
          { id: 'r2m2', teamA: 'Huhe', scoreA: '13', teamB: 'SSV TEAM', scoreB: '11', winner: 'A' },
        ],
      },
      {
        title: 'BABAK 3 (FINAL)',
        matches: [
          { id: 'r3m1', teamA: 'Hah? Hihuuu', scoreA: '1', teamB: 'Huhe', scoreB: '13', winner: 'B' },
        ],
      },
    ],
    []
  );

  const bracketLogs = useMemo(
    () => [
      { title: 'Bracket diumumkan', time: '24 Des, 18.40 WIB', desc: `${registeredNum} peserta diberi tahu`, active: false },
      { title: 'Bracket diacak ulang', time: '24 Des, 18.40 WIB', desc: '', active: true },
      { title: 'Bracket dibuat', time: '24 Des, 18.27 WIB', desc: `Undian acak • ${registeredNum} peserta`, active: false },
    ],
    [registeredNum]
  );

  const allTeams: TeamRow[] = useMemo(
    () => [
      { seed: '#01', name: 'Keep Enjoys', tag: 'SCAM', captain: 'Coco', players: '5/5', eliminated: isBracketPublished },
      { seed: '#02', name: 'GAS Esports', tag: 'GAS', captain: 'movi', players: '5/5', eliminated: false },
      { seed: '#03', name: 'JOSJIS BOLO', tag: 'MIOW', captain: 'tell aviv agent', players: '5/5', eliminated: isBracketPublished },
      { seed: '#04', name: 'PABUDU', tag: '#PBD', captain: 'miyu shirayuki', players: '5/5', eliminated: isBracketPublished },
      { seed: '#05', name: 'Mandu', tag: 'Mandu', captain: 'Myuu', players: '5/5', eliminated: isBracketPublished },
      { seed: '#06', name: 'SSV TEAM', tag: 'SSV', captain: 'AghXo#eyyen', players: '5/5', eliminated: false },
    ],
    [isBracketPublished]
  );

  const filteredTeams = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return allTeams;
    return allTeams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.captain.toLowerCase().includes(q) ||
        t.tag.toLowerCase().includes(q)
    );
  }, [allTeams, teamSearch]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Yuk ikut turnamen ${params.title || 'FragTeman Cup'}! Prize Pool ${params.prizePool || 'Rp1.000.000'}.`,
      });
    } catch {
      Alert.alert('Gagal membagikan', 'Tidak dapat membuka menu bagikan.');
    }
  };

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
          <Text style={styles.backText}>Turnamen</Text>
        </Pressable>
        <Text style={styles.topTitle}>DETAIL TURNAMEN</Text>
        <Pressable style={styles.shareIconBtn} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Hero Card (Banner + Info Utama + Timeline) */}
        <View style={styles.heroCard}>
          <Image
            source={{
              uri:
                params.bannerUrl ||
                'https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/splash.png',
            }}
            style={styles.bannerImg}
          />
          <View style={styles.heroBody}>
            <View style={styles.badgeRow}>
              <View style={styles.statusPill}>
                <View style={[styles.statusDot, { backgroundColor: statusMeta.dot }]} />
                <Text style={[styles.statusPillText, { color: statusMeta.text }]}>
                  {statusMeta.label}
                </Text>
              </View>
              <View style={styles.gamePill}>
                <Text style={styles.gamePillText}>VALO</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>{params.title || 'BREAKOUT VALORANT #10'}</Text>
            <Text style={styles.heroSub}>
              {params.category || '5v5'} • {params.format || 'Single Elimination'} • Online
            </Text>

            <View style={styles.divider} />

            {/* Baris Hadiah / Slot / Biaya */}
            <View style={styles.statsStrip}>
              <View style={styles.statCol}>
                <Text style={styles.metaLabel}>HADIAH</Text>
                <Text style={styles.prizeVal}>{params.prizePool || 'Rp1.000.000'}</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.metaLabel}>SLOT</Text>
                <Text style={styles.slotVal}>
                  {registeredNum}
                  <Text style={styles.slotMax}>/{maxTeamsNum}</Text>
                </Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${fillPct}%` }]} />
                </View>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.metaLabel}>BIAYA</Text>
                <Text style={styles.feeVal}>{feeLabel}</Text>
              </View>
            </View>

            {/* Timeline Horizontal */}
            <View style={styles.timelineRow}>
              {[
                { label: 'DAFTAR', val: isBracketPublished ? 'Ditutup' : 'Dibuka' },
                { label: 'CHECK-IN', val: '23 Des 19.00' },
                { label: 'TUTUP', val: '24 Des 18.30' },
                { label: 'MULAI', val: params.dateLabel || '24 Des 19.00', active: true },
              ].map((step) => (
                <View key={step.label} style={styles.timelineItem}>
                  <View
                    style={[
                      styles.timelineDot,
                      step.active && { backgroundColor: '#FF4F38' },
                    ]}
                  />
                  <Text style={styles.timelineLabel}>{step.label}</Text>
                  <Text style={[styles.timelineVal, step.active && { color: '#FFFFFF' }]}>
                    {step.val}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Tab Switcher (Gaya Fastur.gg) */}
        <View style={styles.tabRow}>
          <Pressable
            style={[styles.tabBtn, activeTab === 'Detail' && styles.tabBtnActive]}
            onPress={() => setActiveTab('Detail')}
          >
            <Text style={[styles.tabText, activeTab === 'Detail' && styles.tabTextActive]}>
              Detail & Aturan
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, activeTab === 'Bracket' && styles.tabBtnActive]}
            onPress={() => setActiveTab('Bracket')}
          >
            <Text style={[styles.tabText, activeTab === 'Bracket' && styles.tabTextActive]}>
              Bracket
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, activeTab === 'Teams' && styles.tabBtnActive]}
            onPress={() => setActiveTab('Teams')}
          >
            <Text style={[styles.tabText, activeTab === 'Teams' && styles.tabTextActive]}>
              Tim ({registeredNum})
            </Text>
          </Pressable>
        </View>

        {/* TAB 1: DETAIL & ATURAN */}
        {activeTab === 'Detail' && (
          <View style={styles.sectionGap}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Penyelesaian Sengketa</Text>
              <Text style={styles.bodyText}>
                Setiap keberatan atau klaim pelanggaran harus disertai dengan bukti
                screenshot atau rekaman video yang valid. Laporan dapat dikirimkan
                maksimal 10 menit setelah pertandingan usai. Segala bentuk sengketa
                tanpa bukti kuat akan langsung ditolak.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Aturan Utama</Text>
              {[
                'Wajib menggunakan Riot ID yang terdaftar.',
                'Check-in dibuka 30 menit sebelum pertandingan dimulai.',
                'Server pertandingan: Singapore (SG) / APAC.',
                'Dilarang menggunakan cheat, bug abuse, atau toxic berlebihan.',
              ].map((rule, idx) => (
                <View key={idx} style={styles.ruleRow}>
                  <Text style={styles.ruleNum}>{idx + 1}.</Text>
                  <Text style={styles.bodyText}>{rule}</Text>
                </View>
              ))}
            </View>

            {/* Kartu Panitia */}
            <View style={styles.card}>
              <Text style={styles.metaLabel}>PANITIA</Text>
              <View style={styles.organizerRow}>
                <View style={styles.orgLogo}>
                  <Text style={styles.orgLogoText}>FT</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orgName}>
                    {params.organizer || 'FragTeman Official Organizer'}
                  </Text>
                  <View style={styles.verifiedRow}>
                    <Ionicons name="checkmark-circle" size={12} color="#34D399" />
                    <Text style={styles.verifiedText}>Terverifikasi</Text>
                  </View>
                </View>
                <Pressable
                  style={[styles.followBtn, following && styles.followingBtn]}
                  onPress={() => setFollowing((v) => !v)}
                >
                  <Text style={styles.followBtnText}>
                    {following ? 'Followed' : '+ Follow'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* TAB 2: BRACKET */}
        {activeTab === 'Bracket' && (
          <View style={styles.sectionGap}>
            {!isBracketPublished ? (
              <View style={styles.emptyBracketCard}>
                <Ionicons name="git-network-outline" size={38} color="#6B7280" />
                <Text style={styles.emptyBracketTitle}>
                  Bracket belum muncul hingga panitia menyusunnya
                </Text>
                <Text style={styles.emptyBracketSub}>
                  Susunan bagan pertandingan akan diumumkan setelah pendaftaran dan
                  proses check-in ditutup oleh panitia.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.noticeCard}>
                  <Ionicons name="information-circle" size={16} color="#D1D5DB" />
                  <Text style={styles.noticeText}>
                    Bracket ini disusun dari semua peserta terdaftar. {registeredNum}{' '}
                    peserta masuk ke bracket.
                  </Text>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Road to final</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.bracketScroll}
                  >
                    {bracketRounds.map((round) => (
                      <View key={round.title} style={styles.roundCol}>
                        <Text style={styles.roundTitle}>{round.title}</Text>
                        {round.matches.map((m) => (
                          <View key={m.id} style={styles.bMatchCard}>
                            <View style={styles.bTeamRow}>
                              <Text
                                style={[
                                  styles.bTeamName,
                                  m.winner === 'A' && { color: '#FFFFFF', fontWeight: '800' },
                                ]}
                              >
                                {m.teamA}
                              </Text>
                              <Text
                                style={[
                                  styles.bScore,
                                  m.winner === 'A' && { color: '#34D399' },
                                ]}
                              >
                                {m.scoreA}
                              </Text>
                            </View>
                            <View style={styles.dividerThin} />
                            <View style={styles.bTeamRow}>
                              <Text
                                style={[
                                  styles.bTeamName,
                                  m.winner === 'B' && { color: '#FFFFFF', fontWeight: '800' },
                                ]}
                              >
                                {m.teamB}
                              </Text>
                              <Text
                                style={[
                                  styles.bScore,
                                  m.winner === 'B' && { color: '#34D399' },
                                ]}
                              >
                                {m.scoreB}
                              </Text>
                            </View>
                          </View>
                        ))}
                      </View>
                    ))}
                  </ScrollView>
                </View>

                {/* Riwayat Bracket */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Riwayat bracket</Text>
                  <Text style={styles.mutedText}>
                    Setiap perubahan pada susunan undian tercatat di sini.
                  </Text>
                  <View style={styles.logList}>
                    {bracketLogs.map((log, i) => (
                      <View key={i} style={styles.logRow}>
                        <View
                          style={[
                            styles.logDot,
                            log.active && { backgroundColor: '#F59E0B' },
                          ]}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.logTitle}>{log.title}</Text>
                          <Text style={styles.mutedText}>{log.time}</Text>
                          {log.desc ? <Text style={styles.mutedText}>{log.desc}</Text> : null}
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              </>
            )}
          </View>
        )}

        {/* TAB 3: TIM TERDAFTAR */}
        {activeTab === 'Teams' && (
          <View style={styles.sectionGap}>
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={16} color="#9CA3AF" />
              <TextInput
                value={teamSearch}
                onChangeText={setTeamSearch}
                placeholder="Cari nama tim atau kapten..."
                placeholderTextColor="#6B7280"
                style={styles.searchInput}
              />
              <Text style={styles.totalText}>Total: {registeredNum}</Text>
            </View>

            {filteredTeams.map((t) => (
              <View key={t.seed} style={styles.teamCard}>
                <Text style={styles.seedText}>{t.seed}</Text>
                <View style={styles.teamAvatar}>
                  <Text style={styles.teamAvatarText}>{t.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.teamCardName}>
                    {t.name} <Text style={styles.teamTag}>[{t.tag}]</Text>
                  </Text>
                  <Text style={styles.mutedText}>Kapten: {t.captain}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={styles.playersText}>{t.players}</Text>
                  {t.eliminated ? (
                    <Text style={styles.elimBadge}>Tersingkir</Text>
                  ) : null}
                </View>
              </View>
            ))}

            {/* Waiting list */}
            <View style={styles.card}>
              <View style={styles.waitHeader}>
                <Text style={styles.cardTitle}>Waiting list</Text>
                <Text style={styles.mutedText}>0/5</Text>
              </View>
              <Text style={styles.mutedText}>
                Tim di bawah ini menggantikan tim yang batal atau tidak check-in.
              </Text>
              <View style={styles.waitEmpty}>
                <Text style={styles.mutedText}>Belum ada tim di waiting list.</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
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
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  backText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  topTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  shareIconBtn: {
    backgroundColor: '#1C1D22',
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A2C35',
  },
  content: { padding: 14, paddingBottom: 40, gap: 14 },
  heroCard: {
    backgroundColor: '#15161B',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#262730',
  },
  bannerImg: { width: '100%', height: 155, resizeMode: 'cover' },
  heroBody: { padding: 14, gap: 8 },
  badgeRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1F2026',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  gamePill: {
    backgroundColor: '#2A2C35',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gamePillText: { color: '#E5E7EB', fontSize: 10, fontWeight: '800' },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  heroSub: { color: '#9CA3AF', fontSize: 12 },
  divider: { height: 1, backgroundColor: '#262730', marginVertical: 4 },
  statsStrip: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  statCol: { flex: 1, gap: 3 },
  metaLabel: { color: '#6B7280', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  prizeVal: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  slotVal: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  slotMax: { color: '#6B7280', fontSize: 12, fontWeight: '600' },
  progressTrack: {
    height: 4,
    backgroundColor: '#2A2C35',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: { height: '100%', backgroundColor: '#FF4F38' },
  feeVal: { color: '#34D399', fontSize: 15, fontWeight: '900' },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#262730',
  },
  timelineItem: { alignItems: 'center', flex: 1, gap: 3 },
  timelineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4B5563' },
  timelineLabel: { color: '#6B7280', fontSize: 9, fontWeight: '800' },
  timelineVal: { color: '#9CA3AF', fontSize: 10, fontWeight: '600', textAlign: 'center' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    backgroundColor: '#1C1D22',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A2C35',
  },
  tabBtnActive: { backgroundColor: '#E11D48', borderColor: '#E11D48' },
  tabText: { color: '#D1D5DB', fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: '#FFFFFF' },
  sectionGap: { gap: 12 },
  card: {
    backgroundColor: '#15161B',
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#262730',
  },
  cardTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  bodyText: { color: '#D1D5DB', fontSize: 12, lineHeight: 19, flex: 1 },
  mutedText: { color: '#9CA3AF', fontSize: 11 },
  ruleRow: { flexDirection: 'row', gap: 6 },
  ruleNum: { color: '#FF4F38', fontWeight: '800', fontSize: 12 },
  organizerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  orgLogo: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#1F2026',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgLogoText: { color: '#FF4F38', fontSize: 16, fontWeight: '900' },
  orgName: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  verifiedText: { color: '#34D399', fontSize: 11, fontWeight: '600' },
  followBtn: {
    backgroundColor: '#E11D48',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  followingBtn: { backgroundColor: '#2A2C35' },
  followBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  emptyBracketCard: {
    backgroundColor: '#15161B',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#262730',
  },
  emptyBracketTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyBracketSub: {
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  noticeCard: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#1B1C22',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A2C35',
    alignItems: 'center',
  },
  noticeText: { color: '#D1D5DB', fontSize: 11, flex: 1, lineHeight: 16 },
  bracketScroll: { gap: 16, paddingTop: 6, paddingBottom: 4 },
  roundCol: { width: 190, gap: 10 },
  roundTitle: { color: '#9CA3AF', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  bMatchCard: {
    backgroundColor: '#1C1D24',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2E303A',
    overflow: 'hidden',
  },
  bTeamRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  bTeamName: { color: '#9CA3AF', fontSize: 12, fontWeight: '600' },
  bScore: { color: '#9CA3AF', fontSize: 12, fontWeight: '800' },
  dividerThin: { height: 1, backgroundColor: '#2E303A' },
  logList: { gap: 10, marginTop: 6 },
  logRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  logDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#6B7280', marginTop: 4 },
  logTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15161B',
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#262730',
  },
  searchInput: { flex: 1, color: '#FFFFFF', height: 42, fontSize: 13 },
  totalText: { color: '#F87171', fontSize: 11, fontWeight: '700' },
  teamCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15161B',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#262730',
  },
  seedText: { color: '#9CA3AF', fontSize: 12, fontWeight: '800', width: 28 },
  teamAvatar: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#272832',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamAvatarText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  teamCardName: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  teamTag: { color: '#F87171', fontSize: 11, fontWeight: '600' },
  playersText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  elimBadge: {
    backgroundColor: 'rgba(239,68,68,0.16)',
    color: '#F87171',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  waitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  waitEmpty: {
    backgroundColor: '#0E0F13',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#262730',
    marginTop: 4,
  },
});