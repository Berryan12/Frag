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
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, styles } from '../../constants/styles';
import { useAuth } from '../../context/AuthContext';
import { fetchValorantAgents } from '../../services/agentService';
import {
  copyTacticalText,
  getDevicePowerStatus,
  getReconLocation,
  pickIntelDocument,
  triggerTactileFeedback,
} from '../../services/deviceService';
import {
  createMission,
  deleteMission,
  getMissions,
  updateMissionStatus,
} from '../../services/missionService';
import type { Agent, Player, RoleName } from '../../types/agent';
import type { Mission } from '../../types/mission';

const player: Player = {
  name: 'Koyok',
  rank: 'Ascendant 2',
  kd: 1.42,
  winRate: 55.6,
  headshot: 24.7,
};

function getRecommendedRole(currentPlayer: Player): RoleName {
  if (currentPlayer.kd >= 1.3 && currentPlayer.headshot >= 20) return 'Duelist';
  if (currentPlayer.winRate >= 52) return 'Sentinel';
  return 'Controller';
}

export default function Index() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  // State Modul 3: Valorant API
  const [search, setSearch] = useState<string>('');
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // State Modul 5: Device Hardware & Sensors
  const [coordsText, setCoordsText] = useState<string>('Belum dipindai');
  const [docName, setDocName] = useState<string>('Belum ada dokumen intel');
  const [batteryText, setBatteryText] = useState<string>('Belum dicek');
  const [deviceLoading, setDeviceLoading] = useState<boolean>(false);

  // State Modul 5: Missions CRUD (Supabase)
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionTitle, setMissionTitle] = useState<string>('');
  const [missionLoading, setMissionLoading] = useState<boolean>(false);

  const recommendedRole = getRecommendedRole(player);

  useEffect(() => {
    fetchValorantAgents()
      .then((data) => {
        setAgents(data);
        setIsLoading(false);
      })
      .catch((err) => {
        setErrorMessage(err.message ?? 'Gagal memuat data agen.');
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadMissions();
    }
  }, [user]);

  async function loadMissions() {
    if (!user?.id) return;
    setMissionLoading(true);
    try {
      const data = await getMissions(user.id);
      setMissions(data);
    } catch (err: any) {
      Alert.alert('Mission Error', err.message ?? 'Gagal memuat misi.');
    } finally {
      setMissionLoading(false);
    }
  }

  async function handleAddMission() {
    if (!user?.id || !missionTitle.trim()) return;
    try {
      await triggerTactileFeedback();
      const created = await createMission(user.id, missionTitle.trim(), 150);
      setMissions((prev) => [created, ...prev]);
      setMissionTitle('');
    } catch (err: any) {
      Alert.alert('Gagal Tambah Misi', err.message);
    }
  }

  async function handleToggleMission(mission: Mission) {
    if (!user?.id) return;
    try {
      await triggerTactileFeedback();
      const nextStatus = mission.status === 'pending' ? 'completed' : 'pending';
      const updated = await updateMissionStatus(user.id, mission.id, nextStatus);
      setMissions((prev) => prev.map((m) => (m.id === mission.id ? updated : m)));
    } catch (err: any) {
      Alert.alert('Gagal Update Misi', err.message);
    }
  }

  async function handleDeleteMission(missionId: string) {
    if (!user?.id) return;
    try {
      await triggerTactileFeedback();
      await deleteMission(user.id, missionId);
      setMissions((prev) => prev.filter((m) => m.id !== missionId));
    } catch (err: any) {
      Alert.alert('Gagal Hapus Misi', err.message);
    }
  }

  async function handleScanLocation() {
    setDeviceLoading(true);
    try {
      const loc = await getReconLocation();
      const formatted = `${loc.coords.latitude.toFixed(5)}, ${loc.coords.longitude.toFixed(5)}`;
      setCoordsText(formatted);
    } catch (err: any) {
      Alert.alert('GPS Error', err.message);
    } finally {
      setDeviceLoading(false);
    }
  }

  async function handlePickDocument() {
    try {
      const file = await pickIntelDocument();
      if (file) {
        setDocName(file.name);
      }
    } catch (err: any) {
      Alert.alert('Document Picker Error', err.message);
    }
  }

  async function handleCheckBattery() {
    try {
      await triggerTactileFeedback();
      const status = await getDevicePowerStatus();
      const pct = status.percentage !== null ? `${status.percentage}%` : 'N/A';
      setBatteryText(`${pct} · ${status.stateLabel}${status.lowPower ? ' (Low Power)' : ''}`);
    } catch (err: any) {
      Alert.alert('Battery Error', err.message);
    }
  }

  async function handleCopyCoords() {
    await copyTacticalText(`HQ Recon Coords: ${coordsText} | Intel: ${docName}`);
    Alert.alert('Copied', 'Data recon disalin ke clipboard perangkat.');
  }

  const filteredAgents = agents.filter(
    (agent) =>
      agent.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      agent.role.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Bar Identitas & Sign Out (Modul 4) */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={styles.mutedText}>
            Agent: {user?.user_metadata?.callsign ?? user?.email}
          </Text>
          <Pressable onPress={signOut} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6, backgroundColor: COLORS.redDark }}>
            <Text style={{ color: COLORS.text, fontWeight: '700', fontSize: 12 }}>Sign Out</Text>
          </Pressable>
        </View>

        {/* Header FRAG */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="stats-chart" size={30} color={COLORS.red} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.brand}>FRAG</Text>
            <Text style={styles.subtitle}>Tactical Tracker & Field Recon</Text>
          </View>
        </View>

        {/* MODUL 5: Device Hardware & Sensors */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>TACTICAL DEVICE RECON (MODUL 5)</Text>
          <Text style={styles.mutedText}>GPS Coords: {coordsText}</Text>
          <Text style={styles.mutedText}>Intel File: {docName}</Text>
          <Text style={[styles.mutedText, { marginBottom: 10 }]}>Power Status: {batteryText}</Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              onPress={handleScanLocation}
              disabled={deviceLoading}
              style={{ backgroundColor: COLORS.red, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
            >
              <Text style={{ color: COLORS.text, fontWeight: '700', fontSize: 12 }}>
                {deviceLoading ? 'Scanning...' : 'Scan GPS'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePickDocument}
              style={{ backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
            >
              <Text style={{ color: COLORS.text, fontWeight: '700', fontSize: 12 }}>Pick Intel Doc</Text>
            </Pressable>

            <Pressable
              onPress={handleCheckBattery}
              style={{ backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
            >
              <Text style={{ color: COLORS.text, fontWeight: '700', fontSize: 12 }}>Check Battery</Text>
            </Pressable>

            <Pressable
              onPress={handleCopyCoords}
              style={{ backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
            >
              <Text style={{ color: COLORS.text, fontWeight: '700', fontSize: 12 }}>Copy Recon</Text>
            </Pressable>
          </View>
        </View>

        {/* MODUL 5: Cloud Missions CRUD */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>AGENT MISSIONS (SUPABASE CRUD)</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 10 }}>
            <TextInput
              value={missionTitle}
              onChangeText={setMissionTitle}
              placeholder="Tambah misi baru (misal: Win 2 Ranked)..."
              placeholderTextColor={COLORS.muted}
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <Pressable
              onPress={handleAddMission}
              style={{ backgroundColor: COLORS.red, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 8 }}
            >
              <Text style={{ color: COLORS.text, fontWeight: '700' }}>Add</Text>
            </Pressable>
          </View>

          {missionLoading ? (
            <ActivityIndicator size="small" color={COLORS.red} />
          ) : missions.length === 0 ? (
            <Text style={styles.mutedText}>Belum ada misi aktif.</Text>
          ) : (
            missions.map((mission) => (
              <View
                key={mission.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 8,
                  borderTopWidth: 1,
                  borderTopColor: COLORS.border,
                }}
              >
                <Pressable onPress={() => handleToggleMission(mission)} style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: mission.status === 'completed' ? COLORS.muted : COLORS.text,
                      textDecorationLine: mission.status === 'completed' ? 'line-through' : 'none',
                      fontWeight: '600',
                    }}
                  >
                    {mission.status === 'completed' ? '✓ ' : '○ '}
                    {mission.title} (+{mission.reward_points} XP)
                  </Text>
                </Pressable>
                <Pressable onPress={() => handleDeleteMission(mission.id)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.red} />
                </Pressable>
              </View>
            ))
          )}
        </View>

        {/* MODUL 3: Suggested Agents */}
        <Text style={[styles.sectionTitle, { marginTop: 8 }]}>
          SUGGESTED AGENTS ({recommendedRole})
        </Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search agent or role"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
          autoCapitalize="none"
        />

        {isLoading && <ActivityIndicator size="small" color={COLORS.red} />}
        {errorMessage !== '' && (
          <Text style={{ color: COLORS.red, marginBottom: 12, fontSize: 13 }}>
            {errorMessage}
          </Text>
        )}

        {!isLoading &&
          filteredAgents.map((agent) => (
            <Pressable
              key={agent.id}
              onPress={() =>
                router.push({
                  pathname: '/(app)/detail',
                  params: {
                    id: agent.id,
                    name: agent.name,
                    role: agent.role,
                    description: agent.description,
                    icon: agent.icon,
                  },
                })
              }
              style={styles.agentCard}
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
            </Pressable>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}