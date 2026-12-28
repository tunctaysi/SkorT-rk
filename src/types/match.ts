export type SportKey = 'soccer' | 'basketball' | 'football' | 'hockey' | 'baseball';

export type MatchState = 'pre' | 'in' | 'post';

export type DangerLevel = 'none' | 'pressure' | 'goal_position' | 'goal';

export type ThemeId = 'light' | 'dark' | 'oled' | 'ocean';

export type Lang = 'tr' | 'en';

export type FontFamilyId = 'jakarta' | 'barlow' | 'system' | 'mono';

export type OddsCountryCode = 'tr' | 'uk' | 'eu' | 'us';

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
  logo?: string;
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
    | 'corner'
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

export interface MatchWeatherInfo {
  tempC: number;
  conditionTr: string;
  windKmh?: number;
  humidityPct?: number;
  source: 'live' | 'unavailable';
}

export interface MatchInjuryItem {
  player: string;
  teamSide: 'home' | 'away';
  status: string;
  detail: string;
}

export interface MatchManagerInfo {
  teamSide: 'home' | 'away';
  teamName: string;
  coachName: string;
  recentlyChanged: boolean;
  noteTr: string;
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
  weather?: MatchWeatherInfo | null;
  injuries?: MatchInjuryItem[];
  managers?: MatchManagerInfo[];
  fetchedAt: number;
}

export interface PlayerTransferRecord {
  season: string;
  from: string;
  to: string;
  fee: string;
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
  clubLogo?: string;
  country: string;
  active: boolean;
  marketValue?: string;
  age?: number;
  transfers?: PlayerTransferRecord[];
  searchRank?: number;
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
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  favoriteColor: string;
  avatarDataUrl?: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  email: string;
  favoriteColor: string;
  avatarDataUrl?: string;
  createdAt: string;
  loyaltyPoints?: number;
  arenaPoints?: number;
  arenaWonCoupons?: number;
  arenaLostCoupons?: number;
  arenaWonMatches?: number;
  arenaLostMatches?: number;
  isPremium?: boolean;
}

export type ArenaPickValue =
  | 'MS 1'
  | 'MS X'
  | 'MS 2'
  | '1X'
  | '12'
  | 'X2'
  | 'İY 1'
  | 'İY X'
  | 'İY 2'
  | '1.5 Alt'
  | '1.5 Üst'
  | '2.5 Alt'
  | '2.5 Üst'
  | '3.5 Alt'
  | '3.5 Üst'
  | 'KG Var'
  | 'KG Yok'
  | '1/1'
  | '1/X'
  | '1/2'
  | 'X/1'
  | 'X/X'
  | 'X/2'
  | '2/1'
  | '2/X'
  | '2/2'
  | '0-1 Gol'
  | '2-3 Gol'
  | '4-5 Gol'
  | '6+ Gol'
  | 'H1 (-1)'
  | 'HX (-1)'
  | 'H2 (+1)';

export interface TeamSearchResult {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  sport: SportKey;
  league: string;
  leagueName: string;
  primaryColor: string;
  secondaryColor: string;
  logo?: string;
}

export interface TeamScheduleMatch {
  id: string;
  date: string;
  leagueName: string;
  homeName: string;
  awayName: string;
  homeAbbr: string;
  awayAbbr: string;
  homeColor: string;
  awayColor: string;
  homeLogo?: string;
  awayLogo?: string;
  homeScore: string | null;
  awayScore: string | null;
  state: MatchState;
  statusText: string;
  isHome: boolean;
  result?: 'W' | 'D' | 'L';
}

export interface TeamSquadPlayer {
  id: string;
  name: string;
  jersey: string;
  position: string;
  age?: number;
}

export interface TeamNewsItem {
  id: string;
  title: string;
  summary: string;
  dateLabel: string;
  source: string;
}

export interface TeamScheduleResponse {
  team: TeamSearchResult;
  recordSummary?: string;
  standingSummary?: string;
  coachName?: string;
  formation?: string;
  pointsPerGame?: number;
  leagueRank?: number;
  standings?: StandingsEntryRow[];
  squad?: TeamSquadPlayer[];
  news?: TeamNewsItem[];
  previousMatches: TeamScheduleMatch[];
  upcomingMatches: TeamScheduleMatch[];
}

export type ArenaLegStatus = 'pending' | 'won' | 'lost';
export type ArenaCouponStatus = 'pending' | 'won' | 'lost';

export interface ArenaCouponLeg {
  matchId: string;
  leagueName: string;
  homeName: string;
  awayName: string;
  pick: ArenaPickValue;
  odds: number;
  status: ArenaLegStatus;
  finalScore?: string;
}

export interface ArenaCoupon {
  id: string;
  userId: string;
  username: string;
  color: string;
  avatarDataUrl?: string;
  title?: string;
  note?: string;
  legs: ArenaCouponLeg[];
  totalOdds: number;
  status: ArenaCouponStatus;
  pointsAwarded: number;
  createdAt: string;
  isPremium?: boolean;
  authorWonCoupons?: number;
  authorLostCoupons?: number;
  authorWonMatches?: number;
  authorLostMatches?: number;
}

export interface ArenaLeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  color: string;
  avatarDataUrl?: string;
  arenaPoints: number;
  totalCoupons: number;
  wonCoupons: number;
  lostCoupons: number;
  pendingCoupons: number;
  wonMatches: number;
  lostMatches: number;
  isPremium: boolean;
}

export interface ArenaUserStats {
  userId: string;
  username: string;
  color: string;
  avatarDataUrl?: string;
  arenaPoints: number;
  loyaltyPoints: number;
  totalCoupons: number;
  wonCoupons: number;
  lostCoupons: number;
  pendingCoupons: number;
  wonMatches: number;
  lostMatches: number;
  isPremium: boolean;
  arenaRank: number | null;
  loyaltyRank: number | null;
}

export interface ChatMessageItem {
  id: string;
  matchId: string;
  userId: string;
  username: string;
  color: string;
  avatarDataUrl?: string;
  text: string;
  createdAt: string;
  isPremium?: boolean;
  filtered?: boolean;
}

export interface ForumPostItem {
  id: string;
  matchId: string;
  userId: string;
  username: string;
  color: string;
  avatarDataUrl?: string;
  prediction: 'MS 1' | 'MS X' | 'MS 2' | '2.5 Üst' | '2.5 Alt' | 'KG Var' | 'Diğer';
  scoreGuess?: string;
  comment: string;
  createdAt: string;
  isPremium?: boolean;
  likes: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  color: string;
  avatarDataUrl?: string;
  loyaltyPoints: number;
  chatCount: number;
  forumCount: number;
  isPremium: boolean;
}

export interface NewsArticleItem {
  id: string;
  title: string;
  summary: string;
  category: string;
  dateLabel: string;
  source: string;
  imageKey?: 'var_tech' | 'champions_night' | 'transfer_stadium';
  highlights: string[];
}

export interface CupScheduleInfo {
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  nextDateLabel: string;
  noteTr: string;
}

export interface UserPreferences {
  theme: ThemeId;
  lang: Lang;
  refreshInterval: 10 | 15 | 30 | 60;
  autoRefresh: boolean;
  soundEnabled: boolean;
  showDangerAlerts: boolean;
  fontFamily?: FontFamilyId;
  oddsCountry?: OddsCountryCode;
  showBettingBulletin?: boolean;
  brightness?: number;
}

export interface StandingsEntryRow {
  rank: number;
  teamId: string;
  teamName: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logo?: string;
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
