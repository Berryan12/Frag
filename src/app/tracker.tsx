import React, { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { loadUserProfile } from '../services/profileService';
import {
  MOCK_PLAYERS,
  TOP_LEADERBOARDS,
  filterMatches,
  findPlayerByRiotId,
  groupMatchesByDate,
  suggestPlayers,
} from '../services/trackerService';
import { GameMode, PlayerProfile } from '../types/tracker';

const MODES: GameMode[] = ['Competitive', 'Premier', 'Unrated', 'Deathmatch'];
const TABS = ['Overview', 'Matches', 'Agents & Maps'] as const;
type ActiveTab = (typeof TABS)[number];

export default function TrackerScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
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

  const [searchText, setSearchText] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [player, setPlayer] = useState<PlayerProfile>(MOCK_PLAYERS[0]);
  const [selectedMode, setSelectedMode] = useState<GameMode>('Competitive');
  const [activeTab, setActiveTab] = useState<ActiveTab>('Overview');

  // Filter khusus tab Matches
  const [selectedAgent, setSelectedAgent] = useState('All Agents');
  const [selectedMap, setSelectedMap] = useState('All Maps');
  const [searchError, setSearchError] = useState('');

  const modeStats = player.statsByMode[selectedMode];

  const suggestions = useMemo(
    () => suggestPlayers(searchText, 6),
    [searchText]
  );

  const agentOptions = useMemo(
    () => ['All Agents', ...Array.from(new Set(player.matches.map((m) => m.agent)))],
    [player]
  );

  const mapOptions = useMemo(
    () => ['All Maps', ...Array.from(new Set(player.matches.map((m) => m.map)))],
    [player]
  );

  const filteredMatches = useMemo(
    () =>
      filterMatches(player.matches, {
        mode: selectedMode,
        agent: selectedAgent,
        map: selectedMap,
      }),
    [player, selectedMode, selectedAgent, selectedMap]
  );

  const groupedMatches = useMemo(
    () => groupMatchesByDate(filteredMatches),
    [filteredMatches]
  );

  const handleSearch = () => {
    const found = findPlayerByRiotId(searchText);
    if (found) {
      setPlayer(found);
      setShowSuggestions(false);
      setSelectedAgent('All Agents');
      setSelectedMap('All Maps');
      setSearchError('');
    } else {
      setSearchError('Riot ID tidak ditemukan. Coba ketik: f0rsakeN, TenZ, atau AghXo');
    }
  };

  const handleSelectSuggestion = (chosen: PlayerProfile) => {
    setPlayer(chosen);
    setSearchText(`${chosen.riotId}#${chosen.tag}`);
    setShowSuggestions(false);
    setSelectedAgent('All Agents');
    setSelectedMap('All Maps');
    setSearchError('');
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    try {
      await signOut();
      // _layout.tsx otomatis mengarahkan ke /(auth)/login saat user menjadi null
    } catch {
      Alert.alert('Gagal Logout', 'Terjadi kesalahan saat keluar dari akun.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Account Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.brandTitle}>FRAG TRACKER</Text>
        </View>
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

      {/* Modal Account Menu */}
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
                Alert.alert(
                  'Link Game Accounts',
                  'Fitur hubungkan Riot ID (segera hadir untuk integrasi API).'
                );
              }}
            >
              <Ionicons name="link-outline" size={18} color="#E5E7EB" />
              <Text style={styles.dropdownItemText}>Link Game Accounts</Text>
            </Pressable>

            <Pressable
              style={styles.dropdownItem}
              onPress={() => {
                setAccountMenuOpen(false);
                Alert.alert(
                  'Manage Geo Settings',
                  'Region saat ini: Asia-Pacific (APAC).'
                );
              }}
            >
              <Ionicons name="location-outline" size={18} color="#E5E7EB" />
              <Text style={styles.dropdownItemText}>Manage Geo Settings</Text>
            </Pressable>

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

      {/* Search Bar + Auto-Suggest */}
      <View style={styles.searchCard}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            value={searchText}
            onChangeText={(text) => {
              setSearchText(text);
              setShowSuggestions(text.trim().length > 0);
              if (searchError) setSearchError('');
            }}
            onFocus={() => {
              if (searchText.trim().length > 0) setShowSuggestions(true);
            }}
            placeholder="Cari Riot ID (contoh: f0rsakeN, TenZ, AghXo)"
            placeholderTextColor="#6B7280"
            style={styles.searchInput}
            onSubmitEditing={handleSearch}
            autoCapitalize="none"
          />
          {searchText.length > 0 && (
            <Pressable
              onPress={() => {
                setSearchText('');
                setShowSuggestions(false);
                setSearchError('');
              }}
            >
              <Ionicons name="close-circle" size={18} color="#6B7280" />
            </Pressable>
          )}
          <Pressable style={styles.searchBtn} onPress={handleSearch}>
            <Text style={styles.searchBtnText}>Cari</Text>
          </Pressable>
        </View>

        {/* Dropdown Suggestion */}
        {showSuggestions && suggestions.length > 0 && (
          <View style={styles.suggestionBox}>
            {suggestions.map((item) => (
              <Pressable
                key={`${item.riotId}#${item.tag}`}
                style={styles.suggestionItem}
                onPress={() => handleSelectSuggestion(item)}
              >
                <Image
                  source={{ uri: item.avatarUrl }}
                  style={styles.suggestionAvatar}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.suggestionName}>
                    {item.riotId}
                    <Text style={styles.suggestionTag}> #{item.tag}</Text>
                  </Text>
                  <Text style={styles.suggestionSub}>
                    {item.currentRank}
                    {item.teamName ? ` • ${item.teamName}` : ''}
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={14} color="#6B7280" />
              </Pressable>
            ))}
          </View>
        )}

        {searchError ? <Text style={styles.errorText}>{searchError}</Text> : null}
      </View>

      {/* Mini Leaderboard #1 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.leaderboardRow}>
        {TOP_LEADERBOARDS.map((entry) => (
          <View key={entry.region} style={styles.leaderCard}>
            <View style={styles.leaderTop}>
              <Image source={{ uri: entry.avatarUrl }} style={styles.leaderAvatar} />
              <Text style={styles.leaderRank}>#1 {entry.region}</Text>
            </View>
            <Text style={styles.leaderName} numberOfLines={1}>
              {entry.riotId} <Text style={styles.leaderTag}>#{entry.tag}</Text>
            </Text>
            <Text style={styles.leaderRating}>{entry.rating.toLocaleString()} RR</Text>
          </View>
        ))}
      </ScrollView>

      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <Image source={{ uri: player.bannerUrl }} style={styles.bannerImg} />
        <View style={styles.bannerOverlay} />
        <View style={styles.profileInfoRow}>
          <Image source={{ uri: player.avatarUrl }} style={styles.profileAvatar} />
          <View style={styles.profileMeta}>
            <Text style={styles.viewsText}>{player.views} Views • Level {player.level}</Text>
            <Text style={styles.riotIdText}>
              {player.riotId}
              <Text style={styles.tagText}> #{player.tag}</Text>
            </Text>
            {player.teamName ? (
              <Text style={styles.teamBadge}>
                {player.teamName} #{player.teamTag}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* Mode Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
        {MODES.map((mode) => {
          const active = selectedMode === mode;
          return (
            <Pressable
              key={mode}
              style={[styles.modePill, active && styles.modePillActive]}
              onPress={() => setSelectedMode(mode)}
            >
              <Text style={[styles.modePillText, active && styles.modePillTextActive]}>
                {mode}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Tab Selector */}
      <View style={styles.tabRow}>
        {TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <Pressable
              key={tab}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* TAB: OVERVIEW */}
      {activeTab === 'Overview' && (
        <View style={styles.sectionWrap}>
          {/* Rank & Tracker Score */}
          <View style={styles.rankCard}>
            <View style={styles.rankLeft}>
              <Image source={{ uri: player.currentRankIcon }} style={styles.rankIcon} />
              <View>
                <Text style={styles.labelMuted}>Current Rating</Text>
                <Text style={styles.rankTitle}>{player.currentRank}</Text>
                <Text style={styles.subMuted}>
                  Peak: {player.peakRank} {player.peakRR} RR
                </Text>
              </View>
            </View>
            <View style={styles.scoreBox}>
              <Text style={styles.labelMuted}>Tracker Score</Text>
              <Text style={styles.scoreValue}>{modeStats.trackerScore}</Text>
              <Text style={styles.subMuted}>/ 1000</Text>
            </View>
          </View>

          {/* 4 Main Stats */}
          <View style={styles.statsGrid}>
            <StatCard label="Damage/Round" value={modeStats.damagePerRound.toFixed(1)} />
            <StatCard label="K/D Ratio" value={modeStats.kdRatio.toFixed(2)} />
            <StatCard label="Headshot %" value={`${modeStats.headshotPct}%`} />
            <StatCard label="Win %" value={`${modeStats.winPct}%`} />
          </View>

          {/* Secondary Stats */}
          <View style={styles.secondaryCard}>
            <Text style={styles.cardTitle}>
              {modeStats.actLabel} {selectedMode} ({modeStats.wins}W - {modeStats.losses}L)
            </Text>
            <View style={styles.miniGrid}>
              <MiniStat label="KAST" value={`${modeStats.kastPct}%`} />
              <MiniStat label="ACS" value={modeStats.acs.toFixed(1)} />
              <MiniStat label="KAD Ratio" value={modeStats.kadRatio.toFixed(2)} />
              <MiniStat label="Kills" value={modeStats.kills.toLocaleString()} />
              <MiniStat label="First Bloods" value={`${modeStats.firstBloods}`} />
              <MiniStat label="Aces" value={`${modeStats.aces}`} />
            </View>
          </View>

          {/* Top Agents */}
          <View style={styles.secondaryCard}>
            <Text style={styles.cardTitle}>Top Agents</Text>
            {player.topAgents.map((agent) => (
              <View key={agent.name} style={styles.agentRow}>
                <Image source={{ uri: agent.avatarUrl }} style={styles.agentAvatar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.agentName}>{agent.name}</Text>
                  <Text style={styles.subMuted}>
                    {agent.matches} Match • {agent.hours}j • Best: {agent.bestMap} ({agent.bestMapWinRate}%)
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.agentStatValue}>{agent.winRate}% WR</Text>
                  <Text style={styles.subMuted}>K/D {agent.kd} • ACS {agent.acs}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* TAB: MATCHES */}
      {activeTab === 'Matches' && (
        <View style={styles.sectionWrap}>
          {/* Filter Agent */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
            {agentOptions.map((ag) => (
              <Pressable
                key={ag}
                style={[styles.filterChip, selectedAgent === ag && styles.filterChipActive]}
                onPress={() => setSelectedAgent(ag)}
              >
                <Text style={styles.filterChipText}>{ag}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Filter Map */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
            {mapOptions.map((mp) => (
              <Pressable
                key={mp}
                style={[styles.filterChip, selectedMap === mp && styles.filterChipActive]}
                onPress={() => setSelectedMap(mp)}
              >
                <Text style={styles.filterChipText}>{mp}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Grouped Match List */}
          {Object.keys(groupedMatches).length === 0 ? (
            <View style={styles.secondaryCard}>
              <Text style={styles.subMuted}>Tidak ada pertandingan yang cocok dengan filter.</Text>
            </View>
          ) : (
            Object.entries(groupedMatches).map(([dateGroup, list]) => (
              <View key={dateGroup} style={styles.dateSection}>
                <Text style={styles.dateHeader}>{dateGroup}</Text>
                {list.map((m) => {
                  const isWin = m.result === 'WIN';
                  return (
                    <Pressable
                      key={m.id}
                      style={[
                        styles.matchCard,
                        { borderLeftColor: isWin ? '#10B981' : '#EF4444' },
                      ]}
                      onPress={() =>
                        router.push({
                          pathname: '/match-detail',
                          params: {
                            map: m.map,
                            mode: m.mode,
                            score: m.score,
                            result: m.result,
                            timeAgo: m.timeAgo,
                            agent: m.agent,
                            kills: String(m.kills),
                            deaths: String(m.deaths),
                            assists: String(m.assists),
                            hsPct: String(m.hsPct),
                            trs: String(m.trs),
                            placement: m.placement,
                          },
                        } as never)
                      }
                    >
                      <Image source={{ uri: m.agentAvatarUrl }} style={styles.matchAvatar} />
                      <View style={{ flex: 1 }}>
                        <View style={styles.matchTopLine}>
                          <Text style={styles.matchMap}>{m.map}</Text>
                          <Text style={styles.placementBadge}>{m.placement}</Text>
                        </View>
                        <Text style={styles.subMuted}>
                          {m.timeAgo} • {m.mode} • TRS {m.trs}
                        </Text>
                        <View style={styles.badgeWrap}>
                          {m.badges.map((b) => (
                            <Text key={b} style={styles.miniBadge}>
                              {b}
                            </Text>
                          ))}
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text
                          style={[
                            styles.matchScore,
                            { color: isWin ? '#34D399' : '#F87171' },
                          ]}
                        >
                          {m.score}
                        </Text>
                        <Text style={styles.matchKda}>
                          {m.kills}/{m.deaths}/{m.assists}
                        </Text>
                        <Text style={styles.subMuted}>
                          K/D {m.kd} • HS {m.hsPct}%
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))
          )}
        </View>
      )}

      {/* TAB: AGENTS, ROLES, WEAPONS, MAPS */}
      {activeTab === 'Agents & Maps' && (
        <View style={styles.sectionWrap}>
          {/* Accuracy Breakdown */}
          <View style={styles.secondaryCard}>
            <Text style={styles.cardTitle}>Accuracy (Last 20 Matches)</Text>
            <View style={styles.accuracyRow}>
              <MiniStat label="Head" value={`${player.accuracy.headPct}%`} />
              <MiniStat label="Body" value={`${player.accuracy.bodyPct}%`} />
              <MiniStat label="Legs" value={`${player.accuracy.legsPct}%`} />
            </View>
          </View>

          {/* Roles */}
          <View style={styles.secondaryCard}>
            <Text style={styles.cardTitle}>Roles Performance</Text>
            {player.roles.map((r) => (
              <View key={r.role} style={styles.listRow}>
                <View>
                  <Text style={styles.agentName}>{r.role}</Text>
                  <Text style={styles.subMuted}>
                    {r.wins}W - {r.losses}L • KDA {r.kda}
                  </Text>
                </View>
                <Text style={styles.agentStatValue}>{r.winRate}% WR</Text>
              </View>
            ))}
          </View>

          {/* Top Weapons */}
          <View style={styles.secondaryCard}>
            <Text style={styles.cardTitle}>Top Weapons</Text>
            {player.topWeapons.map((w) => (
              <View key={w.name} style={styles.listRow}>
                <View>
                  <Text style={styles.agentName}>{w.name}</Text>
                  <Text style={styles.subMuted}>
                    {w.category} • HS {w.headshotPct}% / Body {w.bodyPct}%
                  </Text>
                </View>
                <Text style={styles.agentStatValue}>{w.kills.toLocaleString()} Kills</Text>
              </View>
            ))}
          </View>

          {/* Top Maps */}
          <View style={styles.secondaryCard}>
            <Text style={styles.cardTitle}>Top Maps</Text>
            {player.topMaps.map((map) => (
              <View key={map.name} style={styles.listRow}>
                <View>
                  <Text style={styles.agentName}>{map.name}</Text>
                  <Text style={styles.subMuted}>
                    {map.wins}W - {map.losses}L
                  </Text>
                </View>
                <Text
                  style={[
                    styles.agentStatValue,
                    { color: map.winRate >= 50 ? '#34D399' : '#F87171' },
                  ]}
                >
                  {map.winRate}%
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.labelMuted}>{label}</Text>
      <Text style={styles.statBigValue}>{value}</Text>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.miniBox}>
      <Text style={styles.labelMuted}>{label}</Text>
      <Text style={styles.miniValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F1419' },
  content: { padding: 14, paddingBottom: 36, gap: 12 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    backgroundColor: '#1B222C',
    padding: 6,
    borderRadius: 8,
  },
  brandTitle: { color: '#FF4655', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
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
  accountBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 58,
    paddingRight: 14,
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
  dropdownName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  dropdownEmail: {
    color: '#9CA3AF',
    fontSize: 11,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: '#374151',
    marginVertical: 4,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 12,
  },
  dropdownItemText: {
    color: '#F3F4F6',
    fontSize: 13,
    fontWeight: '600',
  },
  searchCard: { backgroundColor: '#1B222C', borderRadius: 12, padding: 12, gap: 8 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#11161D',
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: { flex: 1, color: '#FFFFFF', height: 42, fontSize: 13 },
  searchBtn: {
    backgroundColor: '#FF4655',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  searchBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  suggestionBox: {
    backgroundColor: '#11161D',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A3441',
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#1F2937',
  },
  suggestionAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  suggestionName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  suggestionTag: {
    color: '#9CA3AF',
    fontWeight: '500',
  },
  suggestionSub: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '600',
  },
  errorText: { color: '#F87171', fontSize: 12 },
  leaderboardRow: { flexDirection: 'row' },
  leaderCard: {
    backgroundColor: '#1B222C',
    borderRadius: 10,
    padding: 10,
    marginRight: 10,
    width: 150,
    gap: 4,
  },
  leaderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  leaderAvatar: { width: 28, height: 28, borderRadius: 14 },
  leaderRank: { color: '#FBBF24', fontWeight: '700', fontSize: 11 },
  leaderName: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  leaderTag: { color: '#9CA3AF', fontWeight: '400' },
  leaderRating: { color: '#34D399', fontWeight: '800', fontSize: 14 },
  profileHeader: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1B222C',
    height: 120,
    justifyContent: 'flex-end',
  },
  bannerImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    opacity: 0.45,
  },
  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,20,25,0.55)',
  },
  profileInfoRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  profileAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: '#FF4655',
  },
  profileMeta: { flex: 1 },
  viewsText: { color: '#D1D5DB', fontSize: 11 },
  riotIdText: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  tagText: { color: '#9CA3AF', fontWeight: '500', fontSize: 15 },
  teamBadge: { color: '#60A5FA', fontSize: 11, fontWeight: '700', marginTop: 2 },
  pillRow: { flexDirection: 'row' },
  modePill: {
    backgroundColor: '#1B222C',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  modePillActive: { backgroundColor: '#FF4655' },
  modePillText: { color: '#9CA3AF', fontSize: 12, fontWeight: '700' },
  modePillTextActive: { color: '#FFFFFF' },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#1B222C',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabBtnActive: { backgroundColor: '#2A3441' },
  tabText: { color: '#9CA3AF', fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: '#FFFFFF' },
  sectionWrap: { gap: 10 },
  rankCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1B222C',
    borderRadius: 12,
    padding: 14,
  },
  rankLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rankIcon: { width: 46, height: 46 },
  rankTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  scoreBox: { alignItems: 'flex-end' },
  scoreValue: { color: '#34D399', fontSize: 22, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statBox: {
    width: '48.5%',
    backgroundColor: '#1B222C',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FF4655',
  },
  statBigValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 4 },
  secondaryCard: { backgroundColor: '#1B222C', borderRadius: 12, padding: 12, gap: 10 },
  cardTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  miniGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniBox: {
    width: '31%',
    backgroundColor: '#11161D',
    borderRadius: 8,
    padding: 8,
  },
  miniValue: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 2 },
  accuracyRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  labelMuted: { color: '#9CA3AF', fontSize: 11 },
  subMuted: { color: '#9CA3AF', fontSize: 11, marginTop: 2 },
  agentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#252E3B',
  },
  agentAvatar: { width: 38, height: 38, borderRadius: 8 },
  agentName: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  agentStatValue: { color: '#34D399', fontSize: 13, fontWeight: '800' },
  filterChip: {
    backgroundColor: '#1B222C',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: '#2563EB' },
  filterChipText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  dateSection: { gap: 6 },
  dateHeader: { color: '#D1D5DB', fontSize: 12, fontWeight: '700', marginTop: 4 },
  matchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B222C',
    borderRadius: 10,
    padding: 10,
    gap: 10,
    borderLeftWidth: 4,
  },
  matchAvatar: { width: 42, height: 42, borderRadius: 8 },
  matchTopLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  matchMap: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  placementBadge: {
    backgroundColor: '#F59E0B',
    color: '#111827',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  miniBadge: {
    backgroundColor: '#2A3441',
    color: '#E5E7EB',
    fontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  matchScore: { fontSize: 15, fontWeight: '800' },
  matchKda: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#252E3B',
  },
});