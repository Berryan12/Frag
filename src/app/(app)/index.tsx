import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as Battery from 'expo-battery';
import { COLORS, styles } from '../../constants/styles';
import { useAuth } from '../../contexts/AuthContext';
import { tokenManager } from '../../lib/supabase';
import { getAgentObjects } from '../../services/agentService';
import {
  createMission,
  deleteMission,
  getMissions,
  updateMissionStatus,
} from '../../services/missionService';
import {
  copyTacticalText,
  getDevicePowerStatus,
  getReconLocation,
  pickIntelDocument,
} from '../../services/deviceService';
import type { Agent, Player, Role } from '../../types/agent';
import type { Mission } from '../../types/mission';

// Database lokal Pro Players Valorant (hanya muncul saat dicari)
const PRO_PLAYERS_DATA: Player[] = [
  {
    name: 'TenZ',
    rank: 'Radiant · Sentinels',
    kd: 1.38,
    winRate: 58.4,
    headshot: 28.5,
  },
  {
    name: 'f0rsakeN',
    rank: 'Radiant · Paper Rex',
    kd: 1.34,
    winRate: 61.2,
    headshot: 26.8,
  },
  {
    name: 'Chronicle',
    rank: 'Radiant · Fnatic',
    kd: 1.24,
    winRate: 64.5,
    headshot: 24.1,
  },
  {
    name: 'aspas',
    rank: 'Radiant · Leviatan',
    kd: 1.45,
    winRate: 60.1,
    headshot: 27.4,
  },
  {
    name: 'ZmjjKK',
    rank: 'Radiant · EDward Gaming',
    kd: 1.36,
    winRate: 59.8,
    headshot: 25.9,
  },
  {
    name: 'Jinggg',
    rank: 'Radiant · Paper Rex',
    kd: 1.32,
    winRate: 61.5,
    headshot: 23.8,
  },
  {
    name: 'zekken',
    rank: 'Radiant · Sentinels',
    kd: 1.35,
    winRate: 58.9,
    headshot: 26.2,
  },
  {
    name: 'Boaster',
    rank: 'Radiant · Fnatic',
    kd: 0.98,
    winRate: 64.0,
    headshot: 21.5,
  },
  {
    name: 'Derke',
    rank: 'Radiant · Team Vitality',
    kd: 1.37,
    winRate: 62.3,
    headshot: 25.4,
  },
  {
    name: 'Demon1',
    rank: 'Radiant · NRG',
    kd: 1.41,
    winRate: 57.6,
    headshot: 31.2,
  },
];

const recentMatches: string[] = ['W', 'W', 'L', 'W', 'L'];

function getRecommendedRole(currentPlayer: Player): Role {
  if (currentPlayer.kd >= 1.3 && currentPlayer.headshot >= 20) {
    return 'Duelist';
  } else if (currentPlayer.winRate >= 52) {
    return 'Sentinel';
  }
  return 'Controller';
}

function getRoleMessage(role: Role): string {
  if (role === 'Duelist') {
    return 'Your stats fit an aggressive entry playstyle.';
  } else if (role === 'Sentinel') {
    return 'Your stats fit a defensive and consistent playstyle.';
  } else if (role === 'Initiator') {
    return 'Your stats fit a team-support and information playstyle.';
  }
  return 'Your stats fit a supportive and map-control playstyle.';
}

function getMatchSummary(results: string[]): string {
  let wins = 0;
  for (const result of results) {
    if (result === 'W') {
      wins++;
    }
  }
  return `${wins} wins from ${results.length} recent matches`;
}

export default function FragDashboardScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  // Modul 6: Badge count notifikasi
  const [notifCount, setNotifCount] = useState<number>(1);

  // Modul 4: Token & Missions state
  const [storedJwt, setStoredJwt] = useState<string | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionTitle, setMissionTitle] = useState<string>('');
  const [missionReward, setMissionReward] = useState<string>('100');
  const [isMissionsLoading, setIsMissionsLoading] = useState<boolean>(true);
  const [isAddingMission, setIsAddingMission] = useState<boolean>(false);

  // Modul 5: Native Device Access state (Location, Document Picker, Battery, Clipboard)
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [intelFile, setIntelFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [powerStatus, setPowerStatus] = useState<{
    percentage: number | null;
    stateLabel: string;
    lowPower: boolean;
  } | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<string>('');

  // Player Search & Snapshot State
  const displayCallsign =
    (user?.user_metadata?.callsign as string) ||
    user?.email?.split('@')[0] ||
    'gera';

  const defaultUserPlayer: Player = {
    name: displayCallsign,
    rank: 'Ascendant 2',
    kd: 1.42,
    winRate: 55.6,
    headshot: 24.7,
  };

  const allPlayers: Player[] = [defaultUserPlayer, ...PRO_PLAYERS_DATA];
  const [playerSearch, setPlayerSearch] = useState<string>('');
  const [activePlayer, setActivePlayer] = useState<Player>(defaultUserPlayer);

  // Agent Finder state
  const [search, setSearch] = useState<string>('');
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const recommendedRole: Role = getRecommendedRole(activePlayer);

  async function loadAgents(targetRole: Role): Promise<void> {
    setIsLoadingAgents(true);
    setErrorMessage('');
    try {
      const fetchedAgents = await getAgentObjects(targetRole);
      setAgents(fetchedAgents);
      if (fetchedAgents.length > 0) {
        setSelectedAgent(fetchedAgents[0].id);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not load agents. Check your internet connection and try again.'
      );
    } finally {
      setIsLoadingAgents(false);
    }
  }

  async function handleRefreshBattery(withHaptic = false): Promise<void> {
    try {
      const power = await getDevicePowerStatus();
      setPowerStatus(power);
      if (withHaptic) {
        await Haptics.selectionAsync();
      }
    } catch {
      // Abaikan jika dijalankan di lingkungan tanpa sensor baterai
    }
  }

  async function loadUserData(): Promise<void> {
    const token = await tokenManager.getToken();
    setStoredJwt(token);
    await handleRefreshBattery(false);

    if (!user) return;
    setIsMissionsLoading(true);
    try {
      const data = await getMissions(user.id);
      setMissions(data);
    } catch (err) {
      console.warn('Failed to fetch missions:', err);
    } finally {
      setIsMissionsLoading(false);
    }
  }

  useEffect(() => {
    void loadAgents(recommendedRole);
  }, [recommendedRole]);

  useEffect(() => {
    setActivePlayer((prev) =>
      prev.rank === 'Ascendant 2' ? { ...prev, name: displayCallsign } : prev
    );
    void loadUserData();
  }, [user]);

  // Real-time Listener untuk perubahan level, status charger, & Low Power Mode baterai
  useEffect(() => {
    const levelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
      setPowerStatus((prev) =>
        prev
          ? {
              ...prev,
              percentage: batteryLevel >= 0 ? Math.round(batteryLevel * 100) : prev.percentage,
            }
          : null
      );
    });

    const stateSub = Battery.addBatteryStateListener(() => {
      void handleRefreshBattery(false);
    });

    const lowPowerSub = Battery.addLowPowerModeListener(() => {
      void handleRefreshBattery(false);
    });

    return () => {
      levelSub.remove();
      stateSub.remove();
      lowPowerSub.remove();
    };
  }, []);

  async function handleAddMission(): Promise<void> {
    if (!user || !missionTitle.trim()) return;
    const reward = parseInt(missionReward, 10) || 100;
    setIsAddingMission(true);
    try {
      const created = await createMission(user.id, missionTitle.trim(), reward);
      setMissions((prev) => [created, ...prev]);
      setMissionTitle('');
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      Alert.alert('Mission Error', err instanceof Error ? err.message : 'Failed to create mission.');
    } finally {
      setIsAddingMission(false);
    }
  }

  async function handleToggleMission(mission: Mission): Promise<void> {
    if (!user) return;
    const nextStatus = mission.status === 'pending' ? 'completed' : 'pending';
    try {
      const updated = await updateMissionStatus(user.id, mission.id, nextStatus);
      setMissions((prev) => prev.map((m) => (m.id === mission.id ? updated : m)));
      await Haptics.selectionAsync();
    } catch (err) {
      Alert.alert('Update Error', err instanceof Error ? err.message : 'Failed to update mission.');
    }
  }

  async function handleDeleteMission(missionId: string): Promise<void> {
    if (!user) return;
    try {
      await deleteMission(user.id, missionId);
      setMissions((prev) => prev.filter((m) => m.id !== missionId));
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch (err) {
      Alert.alert('Delete Error', err instanceof Error ? err.message : 'Failed to delete mission.');
    }
  }

  // Modul 5 Handler: Lock Recon GPS Coordinates
  async function handleGetLocation(): Promise<void> {
    setIsLocating(true);
    try {
      const currentLoc = await getReconLocation();
      setLocation(currentLoc);
    } catch (err) {
      Alert.alert(
        'Location Access',
        err instanceof Error ? err.message : 'Permission lokasi ditolak.'
      );
    } finally {
      setIsLocating(false);
    }
  }

  // Modul 5 Handler: Pick Intel Document
  async function handlePickDocument(): Promise<void> {
    const file = await pickIntelDocument();
    if (file) {
      setIntelFile(file);
    }
  }

  // Modul 5 Handler: Copy GPS Coordinates to Clipboard
  async function handleCopyCoordinates(): Promise<void> {
    if (!location) return;
    const coordText = `${location.coords.latitude}, ${location.coords.longitude}`;
    await copyTacticalText(coordText);
    setCopiedNotice('Coordinates copied to clipboard!');
    setTimeout(() => setCopiedNotice(''), 2500);
  }

  async function handleSelectPlayer(selected: Player): Promise<void> {
    setActivePlayer(selected);
    await Haptics.selectionAsync();
  }

  async function handleSignOut(): Promise<void> {
    try {
      await signOut();
      setStoredJwt(null);
      router.replace('/(auth)/login' as never);
    } catch (err) {
      Alert.alert('Sign Out Error', err instanceof Error ? err.message : 'Failed to sign out.');
    }
  }

  const trimmedPlayerSearch = playerSearch.trim().toLowerCase();
  const filteredPlayers =
    trimmedPlayerSearch === ''
      ? []
      : allPlayers.filter(
          (p) =>
            p.name.toLowerCase().includes(trimmedPlayerSearch) ||
            p.rank.toLowerCase().includes(trimmedPlayerSearch)
        );

  const filteredAgents = agents.filter((agent) => {
    const searchText = search.trim().toLowerCase();
    return (
      agent.name.toLowerCase().includes(searchText) ||
      agent.role.toLowerCase().includes(searchText)
    );
  });

  const matchSummary = getMatchSummary(recentMatches);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Original Header + Notification Bell (Modul 6) */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="stats-chart" size={30} color={COLORS.red} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.brand}>FRAG</Text>
            <Text style={styles.subtitle}>Player Stats & Agent Finder</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable
              onPress={() => {
                setNotifCount(0);
                router.push('/notifications' as never);
              }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: '#18181B',
                borderWidth: 1,
                borderColor: '#3F3F46',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
              {notifCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -3,
                    right: -3,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: '#E53935',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    borderWidth: 1.5,
                    borderColor: '#09090B',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                    {notifCount > 9 ? '9+' : notifCount}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable style={styles.signOutButton} onPress={() => void handleSignOut()}>
              <Ionicons name="log-out-outline" size={16} color={COLORS.text} />
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </View>
        </View>

        {/* Active Operative & Stored JWT Card (Module 4) */}
        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>OPERATIVE SESSION</Text>
            <View style={styles.userBadge}>
              <Ionicons name="shield-checkmark" size={13} color={COLORS.red} />
              <Text style={styles.userBadgeText}>{displayCallsign}</Text>
            </View>
          </View>
          <Text style={styles.apiNote}>Stored JWT Access Token:</Text>
          <Text style={[styles.vaultMessage, { marginTop: 4 }]} numberOfLines={2}>
            {storedJwt ?? 'No active JWT token stored.'}
          </Text>
        </View>

        {/* Module 5: Native Device Access Card (Location, Document Picker, Battery, Clipboard, Haptics) */}
        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>TACTICAL DEVICE ACCESS</Text>
            <Text style={styles.demoTag}>MODULE 5</Text>
          </View>
          <Text style={styles.apiNote}>
            Hardware telemetry: GPS recon, local intel picker, battery monitor, clipboard & haptics.
          </Text>

          {/* Device Battery Status (expo-battery) */}
          {powerStatus && (
            <View
              style={[
                styles.missionCard,
                {
                  marginTop: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View>
                <Text style={styles.missionTitle}>
                  Device Power: {powerStatus.percentage !== null ? `${powerStatus.percentage}%` : 'N/A'}
                </Text>
                <Text style={styles.missionMeta}>
                  Status: {powerStatus.stateLabel} · Low Power Mode: {powerStatus.lowPower ? 'ON' : 'OFF'}
                </Text>
              </View>
              <Pressable
                style={styles.smallActionButton}
                onPress={() => void handleRefreshBattery(true)}
              >
                <Text style={styles.smallActionText}>Sync</Text>
              </Pressable>
            </View>
          )}

          <View style={[styles.vaultActions, { marginTop: 12 }]}>
            <Pressable
              style={[styles.primaryButton, { paddingHorizontal: 14 }, isLocating && styles.disabledButton]}
              onPress={() => void handleGetLocation()}
              disabled={isLocating}
            >
              {isLocating ? (
                <ActivityIndicator size="small" color={COLORS.text} />
              ) : (
                <Text style={styles.primaryButtonText}>Lock Recon GPS</Text>
              )}
            </Pressable>

            <Pressable
              style={styles.smallActionButton}
              onPress={() => void handlePickDocument()}
            >
              <Text style={styles.smallActionText}>Attach Intel File</Text>
            </Pressable>
          </View>

          {location && (
            <View style={[styles.missionCard, { marginTop: 12 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.missionTitle}>GPS Coordinates Locked</Text>
                <Pressable style={styles.smallActionButton} onPress={() => void handleCopyCoordinates()}>
                  <Text style={styles.smallActionText}>Copy GPS</Text>
                </Pressable>
              </View>
              <Text style={styles.missionMeta}>Latitude: {location.coords.latitude}</Text>
              <Text style={styles.missionMeta}>Longitude: {location.coords.longitude}</Text>
              <Text style={styles.missionMeta}>
                Accuracy: {location.coords.accuracy?.toFixed(2)} meters
              </Text>
              {copiedNotice !== '' && (
                <Text style={styles.formSuccess}>{copiedNotice}</Text>
              )}
            </View>
          )}

          {intelFile && (
            <View style={[styles.missionCard, { marginTop: 10 }]}>
              <Text style={styles.missionTitle}>Intel Document Attached</Text>
              <Text style={styles.missionMeta}>File Name: {intelFile.name}</Text>
              <Text style={styles.missionMeta}>Size: {intelFile.size ?? 0} bytes</Text>
              <Text style={styles.missionMeta}>MIME Type: {intelFile.mimeType ?? 'Unknown'}</Text>
              <Text style={styles.missionMeta} numberOfLines={2}>
                URI: {intelFile.uri}
              </Text>
            </View>
          )}
        </View>

        {/* Original Mission Board (Module 4 CRUD) */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>MISSION BOARD</Text>
          <Text style={styles.apiNote}>
            Personal tactical missions synced with Supabase RLS.
          </Text>

          <View style={styles.missionFormRow}>
            <TextInput
              value={missionTitle}
              onChangeText={setMissionTitle}
              placeholder="New mission objective..."
              placeholderTextColor={COLORS.muted}
              style={styles.missionInput}
            />
            <TextInput
              value={missionReward}
              onChangeText={setMissionReward}
              placeholder="XP"
              placeholderTextColor={COLORS.muted}
              keyboardType="numeric"
              style={styles.missionRewardInput}
            />
            <Pressable
              style={[styles.missionAddButton, isAddingMission && styles.disabledButton]}
              onPress={() => void handleAddMission()}
              disabled={isAddingMission}
            >
              <Text style={styles.missionAddText}>Add</Text>
            </Pressable>
          </View>

          {isMissionsLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={COLORS.red} />
              <Text style={styles.mutedText}>Loading missions...</Text>
            </View>
          ) : missions.length === 0 ? (
            <Text style={styles.emptyText}>No missions yet. Add your first objective above.</Text>
          ) : (
            missions.map((mission) => {
              const isDone = mission.status === 'completed';
              return (
                <View key={mission.id} style={styles.missionCard}>
                  <Text
                    style={[
                      styles.missionTitle,
                      isDone && { textDecorationLine: 'line-through', color: COLORS.muted },
                    ]}
                  >
                    {mission.title}
                  </Text>
                  <Text style={styles.missionMeta}>
                    Reward: {mission.reward_points} XP · Status: {mission.status.toUpperCase()}
                  </Text>
                  <View style={styles.missionActions}>
                    <Pressable
                      style={[styles.missionStatusButton, isDone && styles.missionStatusDone]}
                      onPress={() => void handleToggleMission(mission)}
                    >
                      <Text style={styles.missionStatusText}>
                        {isDone ? 'COMPLETED' : 'MARK COMPLETE'}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.missionDeleteButton}
                      onPress={() => void handleDeleteMission(mission.id)}
                    >
                      <Text style={styles.missionDeleteText}>DELETE</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Player Database Search (Hidden until searched) */}
        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>PLAYER DATABASE</Text>
            <Text style={styles.demoTag}>SEARCH</Text>
          </View>
          <Text style={styles.apiNote}>
            Type a player name or team to search (e.g. TenZ, f0rsakeN, aspas, Paper Rex, Fnatic).
          </Text>

          <TextInput
            value={playerSearch}
            onChangeText={setPlayerSearch}
            placeholder="Search e.g. TenZ, f0rsakeN, Chronicle, Paper Rex..."
            placeholderTextColor={COLORS.muted}
            style={[styles.missionInput, { marginTop: 10 }]}
            autoCapitalize="none"
          />

          {trimmedPlayerSearch !== '' &&
            (filteredPlayers.length === 0 ? (
              <Text style={styles.emptyText}>No player or team found matching "{playerSearch}".</Text>
            ) : (
              filteredPlayers.map((item) => {
                const isCurrent = activePlayer.name.toLowerCase() === item.name.toLowerCase();
                return (
                  <Pressable
                    key={item.name}
                    onPress={() => void handleSelectPlayer(item)}
                    style={[
                      styles.missionCard,
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderColor: isCurrent ? COLORS.red : COLORS.border,
                        backgroundColor: isCurrent ? COLORS.redDark : COLORS.background,
                      },
                    ]}
                  >
                    <View>
                      <Text style={styles.missionTitle}>{item.name}</Text>
                      <Text style={styles.missionMeta}>
                        {item.rank} · K/D {item.kd} · HS {item.headshot}%
                      </Text>
                    </View>
                    <Text style={styles.sectionAction}>
                      {isCurrent ? 'ACTIVE' : 'SELECT'}
                    </Text>
                  </Pressable>
                );
              })
            ))}
        </View>

        {/* Original Player Snapshot Card (Dynamically shows selected player) */}
        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>PLAYER SNAPSHOT</Text>
            <Text style={styles.demoTag}>DEMO DATA</Text>
          </View>

          <View style={styles.playerRow}>
            <Ionicons name="person-circle-outline" size={54} color={COLORS.red} />
            <View style={styles.playerInfo}>
              <Text style={styles.playerName}>{activePlayer.name}</Text>
              <Text style={styles.mutedText}>{activePlayer.rank}</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{activePlayer.kd}</Text>
              <Text style={styles.statLabel}>K/D</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{activePlayer.winRate}%</Text>
              <Text style={styles.statLabel}>Win Rate</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{activePlayer.headshot}%</Text>
              <Text style={styles.statLabel}>Headshot</Text>
            </View>
          </View>
          <Text style={styles.apiNote}>
            These player statistics are sample values for the prototype.
          </Text>
        </View>

        {/* Original Recommended Role Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>RECOMMENDED ROLE</Text>
          <View style={styles.roleRow}>
            <Ionicons name="flash-outline" size={30} color={COLORS.red} />
            <View style={styles.roleText}>
              <Text style={styles.roleName}>{recommendedRole}</Text>
              <Text style={styles.mutedText}>{getRoleMessage(recommendedRole)}</Text>
            </View>
          </View>
        </View>

        {/* Original Suggested Agents Section */}
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>SUGGESTED AGENTS</Text>
            <Text style={styles.apiNote}>Live data from Valorant API</Text>
          </View>
          <Pressable
            style={styles.refreshButton}
            onPress={() => void loadAgents(recommendedRole)}
            disabled={isLoadingAgents}
          >
            <Ionicons name="refresh-outline" size={17} color={COLORS.text} />
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search agent or role"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
          autoCapitalize="none"
        />

        {!isLoadingAgents && errorMessage === '' && (
          <Text style={styles.resultCount}>
            Showing {filteredAgents.length} of {agents.length} agents · highest role fit first
          </Text>
        )}

        {isLoadingAgents && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={COLORS.red} />
            <Text style={styles.mutedText}>Loading agents...</Text>
          </View>
        )}

        {errorMessage !== '' && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to load agents</Text>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable style={styles.primaryButton} onPress={() => void loadAgents(recommendedRole)}>
              <Text style={styles.primaryButtonText}>Try Again</Text>
            </Pressable>
          </View>
        )}

        {!isLoadingAgents &&
          errorMessage === '' &&
          filteredAgents.map((agent) => {
            const isSelected = selectedAgent === agent.id;
            return (
              <Pressable
                key={agent.id}
                onPress={() => {
                  setSelectedAgent(agent.id);
                  router.push({
                    pathname: '/detail',
                    params: {
                      id: agent.id,
                      name: agent.name,
                      role: agent.role,
                      match: String(agent.fit),
                      description: agent.description,
                      icon: agent.icon,
                    },
                  } as never);
                }}
                style={[
                  styles.agentCard,
                  {
                    borderColor: isSelected ? COLORS.red : COLORS.border,
                    backgroundColor: isSelected ? COLORS.redDark : COLORS.card,
                  },
                ]}
              >
                {agent.icon ? (
                  <Image source={{ uri: agent.icon }} style={styles.agentIcon} />
                ) : (
                  <Ionicons name="person-circle-outline" size={42} color={COLORS.red} />
                )}

                <View style={styles.agentInfo}>
                  <Text style={styles.agentName}>{agent.name}</Text>
                  <Text style={styles.mutedText}>{agent.role}</Text>
                  <Text style={styles.agentDescription} numberOfLines={2}>
                    {agent.description}
                  </Text>
                </View>

                <View style={styles.fitContainer}>
                  <Text style={styles.fitValue}>{agent.fit}%</Text>
                  <Text style={styles.fitLabel}>Role Fit</Text>
                </View>
              </Pressable>
            );
          })}

        {/* Original Recent Matches Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>RECENT MATCHES</Text>
          <View style={styles.matchesRow}>
            {recentMatches.map((result, index) => (
              <View
                key={`${result}-${index}`}
                style={[
                  styles.matchBox,
                  {
                    backgroundColor: result === 'W' ? COLORS.win : COLORS.redDark,
                  },
                ]}
              >
                <Text style={styles.matchText}>{result}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.mutedText}>{matchSummary}</Text>
        </View>

        <Text style={styles.footerText}>
          FRAG · React Native and TypeScript prototype
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}