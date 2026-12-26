import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

interface PlayerRow {
  riotId: string;
  agent: string;
  agentIcon: string;
  acs: number;
  kills: number;
  deaths: number;
  assists: number;
  kd: string;
  hsPct: number;
  team: 'ally' | 'enemy';
  isUser?: boolean;
}

const DEFAULT_AGENTS = {
  jett: 'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/displayicon.png',
  reyna: 'https://media.valorant-api.com/agents/a3bfb853-43b2-7238-a4f1-ad90e9e46bcc/displayicon.png',
  omen: 'https://media.valorant-api.com/agents/8e253930-4c05-31dd-1b6c-968525494517/displayicon.png',
  sova: 'https://media.valorant-api.com/agents/320b2a48-4d9b-a075-30f1-1f93a9b638fa/displayicon.png',
  cypher: 'https://media.valorant-api.com/agents/117ed9e3-49f3-6512-3ccf-0cada7e3823b/displayicon.png',
  chamber: 'https://media.valorant-api.com/agents/22697a3d-45bf-8dd7-4fec-84a9e28c69d7/displayicon.png',
};

export default function MatchDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    map?: string;
    mode?: string;
    score?: string;
    result?: string;
    timeAgo?: string;
    agent?: string;
    kills?: string;
    deaths?: string;
    assists?: string;
    hsPct?: string;
    trs?: string;
    placement?: string;
  }>();

  const isWin = params.result === 'WIN';
  const mapName = params.map || 'Ascent';
  const score = params.score || '13 : 9';
  const userKills = Number(params.kills || 22);
  const userDeaths = Number(params.deaths || 14);
  const userAssists = Number(params.assists || 6);
  const userHs = Number(params.hsPct || 28);
  const userKd = (userKills / Math.max(1, userDeaths)).toFixed(2);

  // Mock scoreboard 10 pemain berbasis data match yang dipilih
  const scoreboard: PlayerRow[] = useMemo(
    () => [
      {
        riotId: 'AghXo#eyyen',
        agent: params.agent || 'Jett',
        agentIcon: DEFAULT_AGENTS.jett,
        acs: 278,
        kills: userKills,
        deaths: userDeaths,
        assists: userAssists,
        kd: userKd,
        hsPct: userHs,
        team: 'ally',
        isUser: true,
      },
      { riotId: 'Kairo#IDN', agent: 'Reyna', agentIcon: DEFAULT_AGENTS.reyna, acs: 241, kills: 19, deaths: 15, assists: 4, kd: '1.27', hsPct: 24, team: 'ally' },
      { riotId: 'NyxSmoke#SEA', agent: 'Omen', agentIcon: DEFAULT_AGENTS.omen, acs: 205, kills: 15, deaths: 13, assists: 11, kd: '1.15', hsPct: 21, team: 'ally' },
      { riotId: 'DroneMaster#99', agent: 'Sova', agentIcon: DEFAULT_AGENTS.sova, acs: 189, kills: 13, deaths: 14, assists: 9, kd: '0.93', hsPct: 19, team: 'ally' },
      { riotId: 'Tripwire#AP', agent: 'Cypher', agentIcon: DEFAULT_AGENTS.cypher, acs: 164, kills: 11, deaths: 15, assists: 7, kd: '0.73', hsPct: 17, team: 'ally' },
      { riotId: 'Vipera#KR', agent: 'Chamber', agentIcon: DEFAULT_AGENTS.chamber, acs: 252, kills: 20, deaths: 16, assists: 3, kd: '1.25', hsPct: 31, team: 'enemy' },
      { riotId: 'Zenith#JP', agent: 'Jett', agentIcon: DEFAULT_AGENTS.jett, acs: 218, kills: 16, deaths: 17, assists: 5, kd: '0.94', hsPct: 25, team: 'enemy' },
      { riotId: 'Hollow#SG', agent: 'Omen', agentIcon: DEFAULT_AGENTS.omen, acs: 192, kills: 14, deaths: 15, assists: 8, kd: '0.93', hsPct: 22, team: 'enemy' },
      { riotId: 'Recon#PH', agent: 'Sova', agentIcon: DEFAULT_AGENTS.sova, acs: 171, kills: 12, deaths: 16, assists: 6, kd: '0.75', hsPct: 16, team: 'enemy' },
      { riotId: 'TrapKing#MY', agent: 'Cypher', agentIcon: DEFAULT_AGENTS.cypher, acs: 148, kills: 9, deaths: 16, assists: 5, kd: '0.56', hsPct: 14, team: 'enemy' },
    ],
    [params.agent, userAssists, userDeaths, userHs, userKd, userKills]
  );

  const allies = scoreboard.filter((p) => p.team === 'ally');
  const enemies = scoreboard.filter((p) => p.team === 'enemy');

  const renderTable = (title: string, rows: PlayerRow[], accent: string) => (
    <View style={styles.tableCard}>
      <View style={[styles.tableHeader, { borderLeftColor: accent }]}>
        <Text style={styles.tableTitle}>{title}</Text>
        <Text style={styles.colHeader}>ACS</Text>
        <Text style={styles.colHeader}>K/D/A</Text>
        <Text style={styles.colHeader}>HS%</Text>
      </View>

      {rows.map((p) => (
        <View
          key={p.riotId}
          style={[styles.playerRow, p.isUser && styles.playerRowHighlight]}
        >
          <View style={styles.playerInfo}>
            <Image source={{ uri: p.agentIcon }} style={styles.agentIcon} />
            <View style={{ flex: 1 }}>
              <Text style={styles.playerName} numberOfLines={1}>
                {p.riotId} {p.isUser ? '(You)' : ''}
              </Text>
              <Text style={styles.agentSub}>{p.agent}</Text>
            </View>
          </View>
          <Text style={styles.statCell}>{p.acs}</Text>
          <Text style={styles.statCell}>
            {p.kills}/{p.deaths}/{p.assists}
          </Text>
          <Text style={styles.statCell}>{p.hsPct}%</Text>
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          <Text style={styles.backText}>Kembali</Text>
        </Pressable>
        <Text style={styles.topTitle}>MATCH DETAIL</Text>
        <View style={{ width: 70 }} />
      </View>

      {/* Summary Banner */}
      <View
        style={[
          styles.summaryCard,
          { borderLeftColor: isWin ? '#10B981' : '#EF4444' },
        ]}
      >
        <View>
          <Text style={styles.modeLabel}>
            {params.mode || 'Competitive'} • {params.timeAgo || 'Baru saja'}
          </Text>
          <Text style={styles.mapTitle}>{mapName}</Text>
          <View style={styles.badgeRow}>
            <Text
              style={[
                styles.resultBadge,
                { backgroundColor: isWin ? '#10B981' : '#EF4444' },
              ]}
            >
              {isWin ? 'VICTORY' : 'DEFEAT'}
            </Text>
            {params.placement ? (
              <Text style={styles.placementBadge}>{params.placement}</Text>
            ) : null}
          </View>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text
            style={[
              styles.scoreText,
              { color: isWin ? '#34D399' : '#F87171' },
            ]}
          >
            {score}
          </Text>
          <Text style={styles.modeLabel}>TRS {params.trs || '740'}</Text>
        </View>
      </View>

      {/* Scoreboard Tim Kamu & Lawan */}
      {renderTable('TIM KAMU (ALLY)', allies, '#10B981')}
      {renderTable('TIM LAWAN (ENEMY)', enemies, '#EF4444')}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F1419' },
  content: { padding: 14, paddingBottom: 36, gap: 14 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 70 },
  backText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  topTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900', letterSpacing: 1 },
  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1B222C',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 5,
  },
  modeLabel: { color: '#9CA3AF', fontSize: 11, fontWeight: '600' },
  mapTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  resultBadge: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  placementBadge: {
    backgroundColor: '#F59E0B',
    color: '#111827',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  scoreText: { fontSize: 26, fontWeight: '900' },
  tableCard: {
    backgroundColor: '#1B222C',
    borderRadius: 12,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#141A21',
    borderLeftWidth: 4,
  },
  tableTitle: { flex: 1, color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  colHeader: {
    width: 48,
    textAlign: 'right',
    color: '#9CA3AF',
    fontSize: 10,
    fontWeight: '700',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#252E3B',
  },
  playerRowHighlight: {
    backgroundColor: 'rgba(255, 70, 85, 0.14)',
  },
  playerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  agentIcon: { width: 30, height: 30, borderRadius: 6 },
  playerName: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  agentSub: { color: '#9CA3AF', fontSize: 10 },
  statCell: {
    width: 48,
    textAlign: 'right',
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '700',
  },
});