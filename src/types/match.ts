export type SportKey = 'soccer' | 'basketball' | 'football' | 'hockey' | 'baseball';

export type MatchState = 'pre' | 'in' | 'post';

export type DangerLevel = 'none' | 'pressure' | 'goal_position' | 'goal';

export type ThemeId = 'light' | 'dark' | 'oled' | 'ocean';

export type Lang = 'tr' | 'en';

export type BallZone = 'safe' | 'midfield' | 'attack' | 'dangerous' | 'goal_position' | 'goal';

export interface LeagueConfig {
  sport: SportKey;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  region: string;
  isCup?: boolean;
  priority: number;
}

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  score: string;
  scoreNum: number | null;
  winner: boolean;
  record?: string;
  redCards?: number;
}

export interface QuickStats {
  homeCorners: number;
  awayCorners: number;
  homeYellow: number;
  awayYellow: number;
  homeRed: number;
  awayRed: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeTotalShots: number;
  awayTotalShots: number;
  homePossession: number;
  awayPossession: number;
}

export interface BettingTip {
  id: string;
  market: string;
  pick: string;
  confidence: number;
  reasonTr: string;
  reasonEn: string;
}

export interface CommentaryItem {
  id: string;
  minute: string;
  text: string;
  type: 'goal' | 'card' | 'shot' | 'corner' | 'sub' | 'info' | 'danger';
  teamSide: 'home' | 'away' | 'neutral';
}

export interface BallSimulationState {
  zone: BallZone;
  attackingSide: 'home' | 'away' | 'neutral';
  ballX: number; // 0..100 left-to-right pitch coordinate
  ballY: number; // 0..100 top-to-bottom pitch coordinate
  labelTr: string;
  labelEn: string;
  detailTr: string;
  detailEn: string;
  possessionHome: number;
}

export interface MatchEventItem {
  id: string;
  minute: string;
  text: string;
  type:
    | 'goal'
    | 'penalty'
    | 'own_goal'
    | 'yellow_card'
    | 'red_card'
    | 'substitution'
    | 'shot'
    | 'var'
    | 'info';
  teamSide: 'home' | 'away' | 'neutral';
  player?: string;
}

export interface BettingOdds {
  ms1: number | null;
  msX: number | null;
  ms2: number | null;
  totalLine: number | null;
  over: number | null;
  under: number | null;
  bttsYes: number | null;
  bttsNo: number | null;
  hasLiveMarket: boolean;
}

export interface WinProbabilities {
  homePct: number;
  drawPct: number;
  awayPct: number;
}

export interface MatchSummaryCard {
  id: string;
  sport: SportKey;
  leagueSlug: string;
  leagueName: string;
  country: string;
  countryCode: string;
  isCup?: boolean;
  startTime: string;
  state: MatchState;
  statusDetail: string;
  shortDetail: string;
  period: number;
  rawClockSeconds: number;
  displayClock: string;
  clockFetchedAt: number;
  isHalftime: boolean;
  isStoppage: boolean;
  venue?: string;
  city?: string;
  broadcast?: string;
  home: TeamInfo;
  away: TeamInfo;
  dangerLevel: DangerLevel;
  dangerReason?: string;
  recentEvents: MatchEventItem[];
  odds: BettingOdds | null;
  winProb: WinProbabilities;
  quickStats: QuickStats | null;
  tips: BettingTip[];
  simulation: BallSimulationState;
  goalFlashUntil?: number;
  scoringSide?: 'home' | 'away' | null;
}

export interface MatchStatRow {
  label: string;
  homeValue: string;
  awayValue: string;
  homePercent: number;
  awayPercent: number;
}

export interface RosterPlayer {
  id: string;
  name: string;
  shortName: string;
  jersey: string;
  position: string;
  starter: boolean;
  subbedIn: boolean;
  subbedOut: boolean;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
}

export interface TeamStandingInfo {
  teamId: string;
  teamName: string;
  rank: number | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalDiff: number;
  points: number;
}

export interface LastGameItem {
  id: string;
  date: string;
  opponent: string;
  score: string;
  result: 'W' | 'D' | 'L';
  homeAway: 'H' | 'A';
  league: string;
}

export interface XgStats {
  homeXg: number;
  awayXg: number;
  homePercent: number;
  awayPercent: number;
  isEstimated: boolean;
}

export interface MatchDetailData {
  id: string;
  sport: SportKey;
  leagueSlug: string;
  venue?: string;
  city?: string;
  attendance?: number;
  officials: string[];
  headline?: string;
  events: MatchEventItem[];
  commentary: CommentaryItem[];
  stats: MatchStatRow[];
  quickStats: QuickStats | null;
  xg: XgStats | null;
  homeRoster: RosterPlayer[];
  awayRoster: RosterPlayer[];
  homeStanding: TeamStandingInfo | null;
  awayStanding: TeamStandingInfo | null;
  homeLastFive: LastGameItem[];
  awayLastFive: LastGameItem[];
  odds: BettingOdds | null;
  winProb: WinProbabilities | null;
  tips: BettingTip[];
  simulation: BallSimulationState;
  dangerLevel: DangerLevel;
  dangerReason?: string;
  fetchedAt: number;
}

export interface PlayerSearchResult {
  id: string;
  name: string;
  shortName: string;
  sport: string;
  league: string;
  leagueName: string;
  position: string;
  jersey: string;
  clubName: string;
  clubAbbr: string;
  clubPrimaryColor: string;
  clubSecondaryColor: string;
  country: string;
  active: boolean;
}

export interface ScoreboardResponse {
  sport: SportKey;
  date: string;
  fetchedAt: number;
  leagues: LeagueConfig[];
  matches: MatchSummaryCard[];
  failedLeagues: string[];
}

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  favoriteColor: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  favoriteColor: string;
  createdAt: string;
}

export interface UserPreferences {
  theme: ThemeId;
  lang: Lang;
  refreshInterval: 10 | 15 | 30 | 60;
  autoRefresh: boolean;
  soundEnabled: boolean;
  showDangerAlerts: boolean;
}

export interface StandingsEntryRow {
  rank: number;
  teamId: string;
  teamName: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  winPct?: number;
  noteColor?: string;
  noteLabel?: string;
}

export interface StandingsGroup {
  name: string;
  entries: StandingsEntryRow[];
}

export interface LeagueStandingsResponse {
  sport: SportKey;
  leagueSlug: string;
  leagueName: string;
  country: string;
  countryCode: string;
  seasonLabel: string;
  groups: StandingsGroup[];
  fetchedAt: number;
}

