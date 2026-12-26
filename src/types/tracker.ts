export type GameMode = 'Competitive' | 'Premier' | 'Unrated' | 'Deathmatch';
export type AgentRole = 'Duelist' | 'Sentinel' | 'Controller' | 'Initiator';
export type MatchResult = 'WIN' | 'LOSS' | 'DRAW';

export interface LeaderboardEntry {
  rank: number;
  riotId: string;
  tag: string;
  region: 'EU' | 'NA' | 'APAC';
  rating: number;
  avatarUrl: string;
}

export interface AgentStat {
  name: string;
  role: AgentRole;
  matches: number;
  hours: number;
  winRate: number;
  kd: number;
  adr: number;
  acs: number;
  dda: number;
  bestMap: string;
  bestMapWinRate: number;
  avatarUrl: string;
}

export interface RoleStat {
  role: AgentRole;
  winRate: number;
  wins: number;
  losses: number;
  kda: number;
  kills: number;
  deaths: number;
  assists: number;
}

export interface WeaponStat {
  name: string;
  category: string;
  kills: number;
  headshotPct: number;
  bodyPct: number;
  legPct: number;
}

export interface MapStat {
  name: string;
  winRate: number;
  wins: number;
  losses: number;
}

export interface MatchItem {
  id: string;
  dateGroup: string; // contoh: "Dec 24"
  timeAgo: string;   // contoh: "59m ago"
  mode: GameMode;
  map: string;
  agent: string;
  agentAvatarUrl: string;
  result: MatchResult;
  score: string;     // contoh: "13 : 9"
  placement: string; // contoh: "MVP", "2nd", "9th"
  trs: number;       // Tracker Score match
  kd: number;
  kills: number;
  deaths: number;
  assists: number;
  dda: number;
  hsPct: number;
  acs: number;
  badges: string[];  // contoh: ["Ace", "4k", "1v1 Clutch"]
}

export interface AccuracyBreakdown {
  headPct: number;
  headHits: number;
  bodyPct: number;
  bodyHits: number;
  legsPct: number;
  legsHits: number;
  avgHsHistory: number[]; // nilai untuk grafik garis mini
}

export interface PlayerOverviewStats {
  actLabel: string;
  playtimeHours: number;
  totalMatches: number;
  wins: number;
  losses: number;
  damagePerRound: number;
  kdRatio: number;
  headshotPct: number;
  winPct: number;
  kastPct: number;
  ddaPerRound: number;
  kills: number;
  deaths: number;
  assists: number;
  acs: number;
  kadRatio: number;
  killsPerRound: number;
  firstBloods: number;
  flawlessRounds: number;
  aces: number;
  trackerScore: number;
  roundWinPct: number;
}

export interface PlayerProfile {
  riotId: string;
  tag: string;
  level: number;
  views: number;
  avatarUrl: string;
  bannerUrl: string;
  currentRank: string;
  currentRankIcon: string;
  peakRank: string;
  peakRR: number;
  peakAct: string;
  teamName?: string;
  teamTag?: string;
  statsByMode: Record<GameMode, PlayerOverviewStats>;
  accuracy: AccuracyBreakdown;
  topAgents: AgentStat[];
  roles: RoleStat[];
  topWeapons: WeaponStat[];
  topMaps: MapStat[];
  matches: MatchItem[];
}