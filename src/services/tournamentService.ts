import { TournamentItem } from '../types/tournament';

export const MOCK_TOURNAMENTS: TournamentItem[] = [
  {
    id: 't1',
    title: 'FragTeman Community Cup #4',
    organizer: 'FragTeman Esports',
    category: '5v5 Competitive',
    dateLabel: '28 Des 2026 • 19:00 WIB',
    countdownLabel: 'Mulai 3 hari lagi',
    format: '5v5 Single Elim',
    prizePool: 'Rp 2.500.000',
    entryFee: 0,
    maxTeams: 16,
    registeredTeams: 11,
    status: 'Open',
    bannerUrl:
      'https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/splash.png',
  },
  {
    id: 't2',
    title: 'Valorant Campus Showdown',
    organizer: 'UKM Esports Jatim',
    category: 'Premier',
    dateLabel: '25 Des 2026 • 14:00 WIB',
    countdownLabel: 'Sedang berlangsung',
    format: '5v5 Double Elim',
    prizePool: 'Rp 5.000.000',
    entryFee: 25000,
    maxTeams: 32,
    registeredTeams: 32,
    status: 'Ongoing',
    bannerUrl:
      'https://media.valorant-api.com/maps/2bee0dc9-4ffe-519b-1cbd-7fbe763a6047/splash.png',
  },
  {
    id: 't3',
    title: 'Night Skirmish Vol. 9',
    organizer: 'APAC Scrim Hub',
    category: 'Skirmish',
    dateLabel: '18 Des 2026 • 20:00 WIB',
    countdownLabel: 'Telah selesai',
    format: '5v5 Swiss',
    prizePool: 'Rp 1.000.000',
    entryFee: 0,
    maxTeams: 8,
    registeredTeams: 8,
    status: 'Finished',
    bannerUrl:
      'https://media.valorant-api.com/maps/d960549e-485c-e861-8d71-aa9d1aed12a2/splash.png',
  },
  {
    id: 't4',
    title: 'Valorant Premier Circuit #2',
    organizer: 'Komunitas IDN Valo',
    category: 'Premier',
    dateLabel: '26 Des 2026 • 19:00 WIB',
    countdownLabel: 'Mulai besok',
    format: '5v5 Double Elim',
    prizePool: 'Rp 500.000',
    entryFee: 0,
    maxTeams: 64,
    registeredTeams: 64,
    status: 'Full',
    bannerUrl:
      'https://media.valorant-api.com/maps/2c9d57ec-4431-9c5e-2939-8f9ef6ddcba5/splash.png',
  },
  {
    id: 't5',
    title: 'KARASU 2v2 Skirmish Week 25',
    organizer: 'Karasu Gaming Hub',
    category: 'Skirmish',
    dateLabel: '27 Des 2026 • 20:00 WIB',
    countdownLabel: 'Mulai 2 hari lagi',
    format: '2v2 Skirmish',
    prizePool: 'Rp 160.000',
    entryFee: 10000,
    maxTeams: 16,
    registeredTeams: 9,
    status: 'Open',
    bannerUrl:
      'https://media.valorant-api.com/maps/2fe4ed3a-450a-948b-6d6b-e89a78e680a9/splash.png',
  },
];

// ===== MODUL 3: External API Endpoint & Interface =====
export interface ValorantMapInfo {
  uuid: string;
  displayName: string;
  splash: string;
}

interface ValorantMapApiResponse {
  status: number;
  data: ValorantMapInfo[];
}

// Custom async function: fetch external API ke dalam objek ber-interface
export async function fetchValorantMapPool(): Promise<ValorantMapInfo[]> {
  const response = await fetch('https://valorant-api.com/v1/maps');
  if (!response.ok) {
    throw new Error('Gagal mengambil data map dari Valorant API.');
  }
  const json: ValorantMapApiResponse = await response.json();
  return json.data.filter((m) => Boolean(m.splash));
}

// Custom Promise dengan resolve() & reject()
export function validateTeamRegistration(
  teamName: string,
  captainId: string
): Promise<{ teamName: string; captainId: string }> {
  return new Promise((resolve, reject) => {
    const cleanTeam = teamName.trim();
    const cleanCaptain = captainId.trim();

    if (!cleanTeam || !cleanCaptain) {
      reject(new Error('Nama Tim dan Riot ID Kapten wajib diisi.'));
      return;
    }

    if (!cleanCaptain.includes('#')) {
      reject(new Error('Format Riot ID Kapten harus menyertakan tanda #, contoh: AghXo#eyyen'));
      return;
    }

    resolve({ teamName: cleanTeam, captainId: cleanCaptain });
  });
}

// Contoh penggunaan .then() (mengambil 1 banner map acak dari API eksternal)
export function getRandomMapBanner(): Promise<string> {
  return fetchValorantMapPool().then((maps) => {
    if (maps.length === 0) {
      return Promise.reject(new Error('Map pool kosong.'));
    }
    const randomIndex = Math.floor(Math.random() * maps.length);
    return Promise.resolve(maps[randomIndex].splash);
  });
}