export type TournamentStatus = 'Open' | 'Full' | 'Ongoing' | 'Finished';
export type TournamentCategory = '5v5 Competitive' | 'Premier' | 'Skirmish';
export type TournamentFormat =
  | '5v5 Single Elim'
  | '5v5 Double Elim'
  | '5v5 Swiss'
  | '2v2 Skirmish';

export interface TournamentItem {
  id: string;
  title: string;
  organizer: string;
  category: TournamentCategory;
  dateLabel: string;
  countdownLabel: string;
  format: TournamentFormat;
  prizePool: string;
  entryFee: number; // 0 = GRATIS
  maxTeams: number;
  registeredTeams: number;
  status: TournamentStatus;
  bannerUrl: string;
}