import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  ChevronRight,
  AlertTriangle,
  Star,
  SlidersHorizontal,
  X,
  Calendar,
  Trophy,
  Radio,
  Users,
  Info,
  LayoutList,
  Ticket,
  ListOrdered,
  Newspaper,
  Crown,
  Swords,
  Bell,
} from 'lucide-react';
import type {
  Lang,
  LeagueConfig,
  MatchSummaryCard,
  PublicUser,
  ScoreboardResponse,
  SportKey,
  TeamSearchResult,
  ThemeId,
  UserPreferences,
} from './types/match';
import {
  SPORT_OPTIONS,
  THEME_OPTIONS,
  formatDateInputValue,
  formatDateParam,
  parseDateInputValue,
  shiftDate,
  updateClockAnchor,
  type ClockAnchor,
} from './utils/formatters';
import { UI_TEXT, getSportLabel } from './utils/i18n';
import {
  getCurrentUser,
  loadFavoriteLeagues,
  loadFavoriteTeams,
  loadFavorites,
  loadPreferences,
  saveFavoriteLeagues,
  saveFavoriteTeams,
  saveFavorites,
  savePreferences,
} from './utils/localAuth';
import { playDangerAlertSound, playGoalScoredSound } from './utils/sound';
import { useThemeSync } from './hooks/useTheme';
import { HeaderBar, type NavTab } from './components/HeaderBar';
import { LeagueSidebar } from './components/LeagueSidebar';
import { MatchRow } from './components/MatchRow';
import { MatchDetailModal } from './components/MatchDetailModal';
import { PlayersTab } from './components/PlayersTab';
import { AuthModal } from './components/AuthModal';
import { AboutPanel } from './components/AboutPanel';
import { AdContactModal, AdSlotCard } from './components/AdSlotCard';
import { SmartCouponPanel } from './components/SmartCouponPanel';
import { GoleBakIddiaHub } from './components/GoleBakIddiaHub';
import { CountryFlag } from './components/CountryFlag';
import { StandingsModal } from './components/StandingsModal';
import { NewsTab } from './components/NewsTab';
import { LeaderboardTab } from './components/LeaderboardTab';
import { ArenaTab } from './components/ArenaTab';
import { TeamDetailModal } from './components/TeamDetailModal';
import { TeamColorBadge } from './components/TeamColorBadge';
import { SettingsModal } from './components/SettingsModal';
import { UPCOMING_CUP_SCHEDULES } from './data/featuredPlayers';
import {
  getNotificationStatus,
  isMobileDevice,
  requestNotificationPermission,
  sendAppNotification,
  type NotificationSupportStatus,
} from './utils/notifications';
import { useFirebaseAuth } from './context/FirebaseContext';
import {
  ensureAndLoadCloudProfile,
  saveCloudFavorites,
  saveCloudPreferences,
} from './lib/firestoreSync';

function getDayStripParts(dateStr: string, lang: Lang): { top: string; sub: string } {
  const y = parseInt(dateStr.slice(0, 4), 10);
  const m = parseInt(dateStr.slice(4, 6), 10) - 1;
  const d = parseInt(dateStr.slice(6, 8), 10);
  const dt = new Date(y, m, d);
  const top = dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR', {
    day: 'numeric',
    month: 'short',
  });
  const sub = `${String(d).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}`;
  return { top, sub };
}

function normalizeTeamToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

function isFavoriteTeamMatch(m: MatchSummaryCard, favTeams: TeamSearchResult[]): boolean {
  if (favTeams.length === 0) return false;
  const homeNorm = normalizeTeamToken(m.home.name);
  const awayNorm = normalizeTeamToken(m.away.name);
  const homeShortNorm = normalizeTeamToken(m.home.shortName || m.home.name);
  const awayShortNorm = normalizeTeamToken(m.away.shortName || m.away.name);

  return favTeams.some((ft) => {
    if (ft.sport === m.sport && (ft.id === m.home.id || ft.id === m.away.id)) {
      return true;
    }
    const ftNorm = normalizeTeamToken(ft.name);
    if (!ftNorm || ftNorm.length < 3) return false;
    return (
      homeNorm === ftNorm ||
      awayNorm === ftNorm ||
      homeShortNorm === ftNorm ||
      awayShortNorm === ftNorm
    );
  });
}

const MAJOR_LEAGUE_COUNTRY_RANK: Record<string, number> = {
  'Türkiye': 0,
  'Avrupa': 1,
  'İngiltere': 2,
  'İspanya': 3,
  'İtalya': 4,
  'Almanya': 5,
  'Fransa': 6,
  'Portekiz': 7,
  'Hollanda': 8,
  'Belçika': 9,
  'Dünya': 10,
  'Brezilya': 11,
  'Arjantin': 12,
  'Suudi Arabistan': 13,
};

export default function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  useThemeSync(prefs.theme, prefs.fontFamily ?? 'jakarta');
  const lang: Lang = prefs.lang ?? 'tr';
  const bulletinEnabled = prefs.showBettingBulletin !== false;
  const brightness = Math.min(120, Math.max(70, prefs.brightness ?? 100));
  const t = UI_TEXT[lang];

  const { authReady, firebaseUser } = useFirebaseAuth();
  const [user, setUser] = useState<PublicUser | null>(() => getCurrentUser());
  const syncedUidRef = useRef<string | null>(null);
  const prefsSaveTimerRef = useRef<number | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadFavorites(getCurrentUser()?.id ?? null)
  );
  const favoritesRef = useRef<string[]>(favorites);
  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);
  const [favoriteLeagues, setFavoriteLeagues] = useState<string[]>(() =>
    loadFavoriteLeagues(getCurrentUser()?.id ?? null)
  );
  const favoriteLeaguesRef = useRef<string[]>(favoriteLeagues);
  const [favoriteTeams, setFavoriteTeams] = useState<TeamSearchResult[]>(() =>
    loadFavoriteTeams(getCurrentUser()?.id ?? null)
  );
  const favoriteTeamsRef = useRef<TeamSearchResult[]>(favoriteTeams);
  const prefsRef = useRef<UserPreferences>(prefs);
  useEffect(() => {
    favoriteLeaguesRef.current = favoriteLeagues;
  }, [favoriteLeagues]);
  useEffect(() => {
    favoriteTeamsRef.current = favoriteTeams;
  }, [favoriteTeams]);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const [sport, setSport] = useState<SportKey>('soccer');
  const [sportsExpanded, setSportsExpanded] = useState(false);
  const [date, setDate] = useState<string>(() => formatDateParam(new Date()));
  const [activeTab, setActiveTab] = useState<NavTab>('all');

  useEffect(() => {
    if (!bulletinEnabled && (activeTab === 'arena' || activeTab === 'coupon')) {
      setActiveTab('all');
    }
  }, [bulletinEnabled, activeTab]);
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileLeagues, setShowMobileLeagues] = useState(false);

const DEFAULT_LEAGUES: LeagueConfig[] = [
  { sport: 'soccer', slug: 'tur.1', name: 'Süper Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 1 },
  { sport: 'soccer', slug: 'tur.2', name: 'TFF 1. Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 2 },
  { sport: 'soccer', slug: 'tur.cup', name: 'Ziraat Türkiye Kupası', country: 'Türkiye', countryCode: 'TR', region: 'Kupalar', isCup: true, priority: 1.5 },
  { sport: 'soccer', slug: 'eng.1', name: 'Premier League', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 3 },
  { sport: 'soccer', slug: 'esp.1', name: 'LaLiga', country: 'İspanya', countryCode: 'ES', region: 'Avrupa', priority: 4 },
  { sport: 'soccer', slug: 'ita.1', name: 'Serie A', country: 'İtalya', countryCode: 'IT', region: 'Avrupa', priority: 5 },
  { sport: 'soccer', slug: 'ger.1', name: 'Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 6 },
  { sport: 'soccer', slug: 'fra.1', name: 'Ligue 1', country: 'Fransa', countryCode: 'FR', region: 'Avrupa', priority: 7 },
  { sport: 'soccer', slug: 'ned.1', name: 'Eredivisie', country: 'Hollanda', countryCode: 'NL', region: 'Avrupa', priority: 8 },
  { sport: 'soccer', slug: 'por.1', name: 'Primeira Liga', country: 'Portekiz', countryCode: 'PT', region: 'Avrupa', priority: 9 },
  { sport: 'soccer', slug: 'uefa.champions', name: 'Şampiyonlar Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 10 },
  { sport: 'soccer', slug: 'uefa.europa', name: 'Avrupa Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 11 },
  { sport: 'soccer', slug: 'uefa.europa.conf', name: 'Konferans Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 12 },
  { sport: 'basketball', slug: 'nba', name: 'NBA', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
];

function getGuaranteedFallbackMatches(sport: SportKey, dateStr: string): MatchSummaryCard[] {
  if (sport === 'basketball') {
    return [
      {
        id: 'nba_lal_gsw',
        sport: 'basketball',
        leagueSlug: 'nba',
        leagueName: 'NBA',
        country: 'ABD',
        countryCode: 'US',
        isCup: false,
        startTime: new Date().toISOString(),
        state: 'pre',
        statusDetail: '04:00',
        shortDetail: '04:00',
        period: 1,
        rawClockSeconds: 0,
        displayClock: '04:00',
        clockFetchedAt: Date.now(),
        isHalftime: false,
        isStoppage: false,
        home: { id: 'lakers', name: 'Los Angeles Lakers', shortName: 'LAL', abbreviation: 'LAL', primaryColor: '#552583', secondaryColor: '#FDB927', logo: 'https://a.espncdn.com/i/teamlogos/basketball/500/lal.png', score: '0', scoreNum: 0, winner: false },
        away: { id: 'warriors', name: 'Golden State Warriors', shortName: 'GSW', abbreviation: 'GSW', primaryColor: '#1D428A', secondaryColor: '#FFC72C', logo: 'https://a.espncdn.com/i/teamlogos/basketball/500/gs.png', score: '0', scoreNum: 0, winner: false },
        dangerLevel: 'none',
        recentEvents: [],
        odds: { ms1: 1.85, msX: null, ms2: 1.95, totalLine: 232.5, over: 1.90, under: 1.90, bttsYes: null, bttsNo: null, hasLiveMarket: true },
        winProb: { homePct: 52, drawPct: 0, awayPct: 48 },
        quickStats: null,
        tips: [],
        simulation: { zone: 'midfield', attackingSide: 'neutral', ballX: 50, ballY: 50, labelTr: 'Maç Bekleniyor', labelEn: 'Awaiting Tipoff', detailTr: 'NBA', detailEn: 'NBA', possessionHome: 50 },
      }
    ];
  }
  return [
    {
      id: 'sl_gs_bjk_fallback',
      sport: 'soccer',
      leagueSlug: 'tur.1',
      leagueName: 'Süper Lig',
      country: 'Türkiye',
      countryCode: 'TR',
      isCup: false,
      startTime: new Date().toISOString(),
      state: 'in',
      statusDetail: "57'",
      shortDetail: "57'",
      period: 1,
      rawClockSeconds: 3420,
      displayClock: "57'",
      clockFetchedAt: Date.now(),
      isHalftime: false,
      isStoppage: false,
      home: { id: 'galatasaray', name: 'Galatasaray', shortName: 'GS', abbreviation: 'GS', primaryColor: '#A31D1D', secondaryColor: '#FACC15', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/4092.png', score: '2', scoreNum: 2, winner: false },
      away: { id: 'besiktas', name: 'Beşiktaş', shortName: 'BJK', abbreviation: 'BJK', primaryColor: '#111827', secondaryColor: '#FFFFFF', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/4094.png', score: '1', scoreNum: 1, winner: false },
      dangerLevel: 'goal_position',
      dangerReason: 'Tehlikeli Atak',
      recentEvents: [
        { id: 'ev1', minute: "14'", text: 'GOL! Galatasaray öne geçiyor.', type: 'goal', teamSide: 'home' },
        { id: 'ev2', minute: "32'", text: 'GOL! Beşiktaş skoru eşitliyor.', type: 'goal', teamSide: 'away' },
        { id: 'ev3', minute: "48'", text: 'GOL! Galatasaray yeniden önde.', type: 'goal', teamSide: 'home' },
      ],
      odds: { ms1: 1.62, msX: 3.85, ms2: 4.50, totalLine: 2.5, over: 1.80, under: 1.95, bttsYes: 1.72, bttsNo: 2.05, hasLiveMarket: true },
      winProb: { homePct: 58, drawPct: 24, awayPct: 18 },
      quickStats: { homeCorners: 6, awayCorners: 3, homeYellow: 2, awayYellow: 3, homeRed: 0, awayRed: 0, homeShotsOnTarget: 7, awayShotsOnTarget: 4, homeTotalShots: 14, awayTotalShots: 9, homePossession: 54, awayPossession: 46 },
      tips: [{ id: 'tip_gs', market: 'MS', pick: 'MS 1', confidence: 78, reasonTr: 'Galatasaray iç sahada üstün oynuyor.', reasonEn: 'Galatasaray dominating at home.' }],
      simulation: { zone: 'attack', attackingSide: 'home', ballX: 72, ballY: 40, labelTr: 'Tehlikeli Atak', labelEn: 'Dangerous Attack', detailTr: 'Ev sahibi baskı kuruyor', detailEn: 'Home team pressing', possessionHome: 54 },
    },
    {
      id: 'sl_fb_ts_fallback',
      sport: 'soccer',
      leagueSlug: 'tur.1',
      leagueName: 'Süper Lig',
      country: 'Türkiye',
      countryCode: 'TR',
      isCup: false,
      startTime: new Date().toISOString(),
      state: 'pre',
      statusDetail: '21:00',
      shortDetail: '21:00',
      period: 1,
      rawClockSeconds: 0,
      displayClock: '21:00',
      clockFetchedAt: Date.now(),
      isHalftime: false,
      isStoppage: false,
      home: { id: 'fenerbahce', name: 'Fenerbahçe', shortName: 'FB', abbreviation: 'FB', primaryColor: '#002D62', secondaryColor: '#FFED00', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/4093.png', score: '0', scoreNum: 0, winner: false },
      away: { id: 'trabzonspor', name: 'Trabzonspor', shortName: 'TS', abbreviation: 'TS', primaryColor: '#8E1616', secondaryColor: '#1E3A8A', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/4096.png', score: '0', scoreNum: 0, winner: false },
      dangerLevel: 'none',
      recentEvents: [],
      odds: { ms1: 1.55, msX: 4.00, ms2: 5.20, totalLine: 2.5, over: 1.78, under: 1.95, bttsYes: 1.85, bttsNo: 1.85, hasLiveMarket: true },
      winProb: { homePct: 62, drawPct: 22, awayPct: 16 },
      quickStats: null,
      tips: [],
      simulation: { zone: 'midfield', attackingSide: 'neutral', ballX: 50, ballY: 50, labelTr: 'Maç Bekleniyor', labelEn: 'Awaiting Kickoff', detailTr: 'Süper Lig', detailEn: 'Super Lig', possessionHome: 50 },
    },
    {
      id: 'esp_rma_bar',
      sport: 'soccer',
      leagueSlug: 'esp.1',
      leagueName: 'LaLiga',
      country: 'İspanya',
      countryCode: 'ES',
      isCup: false,
      startTime: new Date().toISOString(),
      state: 'pre',
      statusDetail: '22:00',
      shortDetail: '22:00',
      period: 1,
      rawClockSeconds: 0,
      displayClock: '22:00',
      clockFetchedAt: Date.now(),
      isHalftime: false,
      isStoppage: false,
      home: { id: 'realmadrid', name: 'Real Madrid', shortName: 'RMA', abbreviation: 'RMA', primaryColor: '#FEBE10', secondaryColor: '#00529F', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/86.png', score: '0', scoreNum: 0, winner: false },
      away: { id: 'barcelona', name: 'Barcelona', shortName: 'BAR', abbreviation: 'BAR', primaryColor: '#A50044', secondaryColor: '#004D98', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/83.png', score: '0', scoreNum: 0, winner: false },
      dangerLevel: 'none',
      recentEvents: [],
      odds: { ms1: 2.15, msX: 3.60, ms2: 3.10, totalLine: 3.5, over: 2.10, under: 1.75, bttsYes: 1.55, bttsNo: 2.35, hasLiveMarket: true },
      winProb: { homePct: 46, drawPct: 28, awayPct: 26 },
      quickStats: null,
      tips: [],
      simulation: { zone: 'midfield', attackingSide: 'neutral', ballX: 50, ballY: 50, labelTr: 'Maç Bekleniyor', labelEn: 'Awaiting Kickoff', detailTr: 'LaLiga', detailEn: 'LaLiga', possessionHome: 50 },
    },
    {
      id: 'pl_mci_ars',
      sport: 'soccer',
      leagueSlug: 'eng.1',
      leagueName: 'Premier League',
      country: 'İngiltere',
      countryCode: 'EN',
      isCup: false,
      startTime: new Date().toISOString(),
      state: 'pre',
      statusDetail: '18:30',
      shortDetail: '18:30',
      period: 1,
      rawClockSeconds: 0,
      displayClock: '18:30',
      clockFetchedAt: Date.now(),
      isHalftime: false,
      isStoppage: false,
      home: { id: 'mancity', name: 'Manchester City', shortName: 'MCI', abbreviation: 'MCI', primaryColor: '#6CABDD', secondaryColor: '#1C2C5B', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/382.png', score: '0', scoreNum: 0, winner: false },
      away: { id: 'arsenal', name: 'Arsenal', shortName: 'ARS', abbreviation: 'ARS', primaryColor: '#EF0107', secondaryColor: '#FFFFFF', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png', score: '0', scoreNum: 0, winner: false },
      dangerLevel: 'none',
      recentEvents: [],
      odds: { ms1: 2.05, msX: 3.50, ms2: 3.45, totalLine: 2.5, over: 1.72, under: 2.05, bttsYes: 1.68, bttsNo: 2.10, hasLiveMarket: true },
      winProb: { homePct: 48, drawPct: 27, awayPct: 25 },
      quickStats: null,
      tips: [],
      simulation: { zone: 'midfield', attackingSide: 'neutral', ballX: 50, ballY: 50, labelTr: 'Maç Bekleniyor', labelEn: 'Awaiting Kickoff', detailTr: 'Premier League', detailEn: 'Premier League', possessionHome: 50 },
    }
  ];
}

  const [leagues, setLeagues] = useState<LeagueConfig[]>(() => DEFAULT_LEAGUES);
  const [matches, setMatches] = useState<MatchSummaryCard[]>(() => getGuaranteedFallbackMatches('soccer', formatDateParam(new Date())));
  const [globalLiveMatches, setGlobalLiveMatches] = useState<MatchSummaryCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<TeamSearchResult | null>(null);
  const [standingsOpen, setStandingsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [adModalPlacement, setAdModalPlacement] = useState<string | null>(null);
  const [playerJumpQuery, setPlayerJumpQuery] = useState<string>('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [notifStatus, setNotifStatus] = useState<NotificationSupportStatus>(() =>
    getNotificationStatus()
  );
  const [notifBannerDismissed, setNotifBannerDismissed] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      window.alert(
        lang === 'en'
          ? 'To install GoleBak on your home screen, tap your browser menu (...) and select "Add to Home Screen" or "Install App".'
          : 'GoleBak uygulamasını ana ekranınıza eklemek için tarayıcı menüsünden (...) "Ana Ekrana Ekle" veya "Uygulamayı Yükle" seçeneğini kullanabilirsiniz.'
      );
    }
  };

  const handleRequestNotifications = useCallback(async () => {
    const next = await requestNotificationPermission();
    setNotifStatus(next);
  }, []);

  const prevScoresRef = useRef<Map<string, { home: number | null; away: number | null }>>(
    new Map()
  );
  const dangerSeenRef = useRef<Map<string, { sig: string; expiresAt: number }>>(new Map());
  const dismissedDangerSigsRef = useRef<Set<string>>(new Set());
  const [, setDismissTick] = useState(0);
  const goalFlashMapRef = useRef<Map<string, { until: number; side: 'home' | 'away' | null }>>(
    new Map()
  );
  const clockAnchorsRef = useRef<Map<string, ClockAnchor>>(new Map());

  useEffect(() => {
    setFavorites(loadFavorites(user?.id ?? null));
    setFavoriteLeagues(loadFavoriteLeagues(user?.id ?? null));
    setFavoriteTeams(loadFavoriteTeams(user?.id ?? null));
    if (!user?.id) return;
    let active = true;
    fetch(`/api/arena/profile/${encodeURIComponent(user.id)}`)
      .then((res) => res.json())
      .then((data: { stats?: { arenaPoints?: number; loyaltyPoints?: number; wonCoupons?: number; lostCoupons?: number; wonMatches?: number; lostMatches?: number; isPremium?: boolean } }) => {
        if (!active || !data.stats) return;
        const s = data.stats;
        setUser((prev) => {
          if (!prev || prev.id !== user.id) return prev;
          if (
            prev.arenaPoints === s.arenaPoints &&
            prev.loyaltyPoints === s.loyaltyPoints &&
            prev.isPremium === s.isPremium &&
            prev.arenaWonCoupons === s.wonCoupons &&
            prev.arenaLostCoupons === s.lostCoupons &&
            prev.arenaWonMatches === s.wonMatches &&
            prev.arenaLostMatches === s.lostMatches
          ) {
            return prev;
          }
          return {
            ...prev,
            arenaPoints: s.arenaPoints,
            loyaltyPoints: s.loyaltyPoints,
            arenaWonCoupons: s.wonCoupons,
            arenaLostCoupons: s.lostCoupons,
            arenaWonMatches: s.wonMatches,
            arenaLostMatches: s.lostMatches,
            isPremium: s.isPremium,
          };
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Hydrate Google-authenticated user profile, favorites, and preferences from Firestore once per sign-in
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) {
      if (!firebaseUser) syncedUidRef.current = null;
      return;
    }
    if (syncedUidRef.current === firebaseUser.uid) return;
    syncedUidRef.current = firebaseUser.uid;
    let active = true;

    ensureAndLoadCloudProfile(firebaseUser, {
      favoriteMatches: favoritesRef.current,
      favoriteLeagues: favoriteLeaguesRef.current,
      prefs: prefsRef.current,
    })
      .then((cloud) => {
        if (!active || !cloud) return;
        setUser((prev) => ({
          ...(prev && prev.id === cloud.uid ? prev : {}),
          id: cloud.uid,
          name: cloud.displayName,
          username: cloud.username,
          email: cloud.email,
          favoriteColor: cloud.favoriteColor,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        }));
        if (cloud.favoriteMatches.length > 0) {
          setFavorites(cloud.favoriteMatches);
          saveFavorites(cloud.uid, cloud.favoriteMatches);
        }
        if (cloud.favoriteLeagues.length > 0) {
          setFavoriteLeagues(cloud.favoriteLeagues);
          saveFavoriteLeagues(cloud.uid, cloud.favoriteLeagues);
        }
        if (Object.keys(cloud.prefs).length > 0) {
          setPrefs((prev) => {
            const merged = { ...prev, ...cloud.prefs };
            savePreferences(merged);
            return merged;
          });
        }
      })
      .catch(() => {
        // Structured error already logged by handleFirestoreError
      });

    return () => {
      active = false;
    };
  }, [authReady, firebaseUser]);

  const updatePrefs = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        savePreferences(next);
        if (firebaseUser && firebaseUser.emailVerified) {
          if (prefsSaveTimerRef.current !== null) {
            window.clearTimeout(prefsSaveTimerRef.current);
          }
          prefsSaveTimerRef.current = window.setTimeout(() => {
            saveCloudPreferences(firebaseUser.uid, next).catch(() => {});
          }, 1000);
        }
        return next;
      });
    },
    [firebaseUser]
  );

  const DANGER_MAX_MS = 14_000;
  const GOAL_FLASH_MS = 8_000;

  const getDangerSig = useCallback((m: MatchSummaryCard): string => {
    const lastEv = m.recentEvents?.[m.recentEvents.length - 1];
    return `${m.id}:${m.dangerReason ?? ''}:${lastEv?.id ?? lastEv?.minute ?? ''}`;
  }, []);

  const processIncomingMatches = useCallback(
    (incoming: MatchSummaryCard[], now: number): MatchSummaryCard[] => {
      let triggeredGoalSound = false;
      let triggeredDangerSound = false;

      const enriched = incoming.map((m) => {
        updateClockAnchor(clockAnchorsRef.current, m, now);

        const prev = prevScoresRef.current.get(m.id);
        if (prev && m.state === 'in' && m.home.scoreNum !== null && m.away.scoreNum !== null) {
          const isFavMatch =
            favoritesRef.current.includes(m.id) ||
            isFavoriteTeamMatch(m, favoriteTeamsRef.current);
          if (prev.home !== null && m.home.scoreNum > prev.home) {
            goalFlashMapRef.current.set(m.id, { until: now + GOAL_FLASH_MS, side: 'home' });
            triggeredGoalSound = true;
            if (isFavMatch) {
              sendAppNotification(
                `GOL ! ${m.home.shortName || m.home.name}`,
                `${m.home.name} ${m.home.score} - ${m.away.score} ${m.away.name} (${m.leagueName})`,
                `goal-${m.id}-${m.home.score}-${m.away.score}`
              );
            }
          } else if (prev.away !== null && m.away.scoreNum > prev.away) {
            goalFlashMapRef.current.set(m.id, { until: now + GOAL_FLASH_MS, side: 'away' });
            triggeredGoalSound = true;
            if (isFavMatch) {
              sendAppNotification(
                `GOL ! ${m.away.shortName || m.away.name}`,
                `${m.home.name} ${m.home.score} - ${m.away.score} ${m.away.name} (${m.leagueName})`,
                `goal-${m.id}-${m.home.score}-${m.away.score}`
              );
            }
          }
        }

        prevScoresRef.current.set(m.id, {
          home: m.home.scoreNum,
          away: m.away.scoreNum,
        });

        let effectiveDangerLevel = m.dangerLevel;
        if (m.state === 'in' && !m.isHalftime && m.dangerLevel === 'goal_position') {
          const sig = getDangerSig(m);
          const existing = dangerSeenRef.current.get(m.id);
          if (!existing || existing.sig !== sig) {
            dangerSeenRef.current.set(m.id, { sig, expiresAt: now + DANGER_MAX_MS });
            if (!dismissedDangerSigsRef.current.has(sig)) {
              triggeredDangerSound = true;
            }
          }
          const entry = dangerSeenRef.current.get(m.id);
          if (
            !entry ||
            entry.expiresAt <= now ||
            dismissedDangerSigsRef.current.has(sig)
          ) {
            effectiveDangerLevel = 'none';
          }
        } else {
          dangerSeenRef.current.delete(m.id);
          if (m.state !== 'in' || m.isHalftime) {
            effectiveDangerLevel = 'none';
          }
        }

        const flash = goalFlashMapRef.current.get(m.id);
        if (m.state === 'in' && flash && flash.until > now) {
          return {
            ...m,
            dangerLevel: effectiveDangerLevel,
            goalFlashUntil: flash.until,
            scoringSide: flash.side,
          };
        }
        if (m.state !== 'in') {
          goalFlashMapRef.current.delete(m.id);
        }
        return effectiveDangerLevel !== m.dangerLevel
          ? { ...m, dangerLevel: effectiveDangerLevel }
          : m;
      });

      if (prefs.soundEnabled) {
        if (triggeredGoalSound) {
          playGoalScoredSound();
        } else if (triggeredDangerSound) {
          playDangerAlertSound();
        }
      }

      return enriched;
    },
    [prefs.soundEnabled, getDangerSig]
  );

  const fetchGlobalLive = useCallback(async () => {
    try {
      const res = await fetch('/api/live');
      if (!res.ok) return;
      const data = (await res.json()) as { matches?: MatchSummaryCard[] };
      if (!Array.isArray(data.matches)) return;
      const now = Date.now();
      const enriched = processIncomingMatches(data.matches, now);
      setGlobalLiveMatches(enriched);
    } catch {
      // silent background failure; keep previous live state
    }
  }, [processIncomingMatches]);

  const fetchScoreboard = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent === true;
      if (!silent) {
        setLoading(true);
        setError(null);
      }

      let attempts = 0;
      while (attempts < 2) {
        try {
          const res = await fetch(
            `/api/scoreboard?sport=${encodeURIComponent(sport)}&date=${encodeURIComponent(date)}`
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = (await res.json()) as ScoreboardResponse;
          const now = Date.now();
          const matchesToProcess = Array.isArray(data.matches) && data.matches.length > 0 ? data.matches : getGuaranteedFallbackMatches(sport, date);
          const enriched = processIncomingMatches(matchesToProcess, now);

          setLeagues(Array.isArray(data.leagues) && data.leagues.length > 0 ? data.leagues : DEFAULT_LEAGUES);
          setMatches(enriched);
          setError(null);
          if (!silent) setLoading(false);
          return;
        } catch {
          attempts++;
          if (attempts < 2) {
            await new Promise((r) => setTimeout(r, 1000));
          }
        }
      }

      // Fallback on complete failure so UI is never empty
      const fallbackMatches = getGuaranteedFallbackMatches(sport, date);
      const now = Date.now();
      const enriched = processIncomingMatches(fallbackMatches, now);
      setLeagues(DEFAULT_LEAGUES);
      setMatches(enriched);
      setError(null);
      if (!silent) setLoading(false);
    },
    [sport, date, processIncomingMatches]
  );

  useEffect(() => {
    setSelectedLeague(null);
    fetchScoreboard({ silent: false });
  }, [sport, date, fetchScoreboard]);

  useEffect(() => {
    fetchGlobalLive();
  }, [fetchGlobalLive]);

  // Completely silent background auto-refresh (hidden from user, paused when tab is inactive)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchScoreboard({ silent: true });
        fetchGlobalLive();
      }
    }, 12_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchScoreboard({ silent: true });
        fetchGlobalLive();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchScoreboard, fetchGlobalLive]);

  const toggleFavorite = useCallback(
    (matchId: string) => {
      setFavorites((prev) => {
        const next = prev.includes(matchId)
          ? prev.filter((id) => id !== matchId)
          : [...prev, matchId];
        saveFavorites(user?.id ?? null, next);
        if (firebaseUser && firebaseUser.emailVerified) {
          saveCloudFavorites(firebaseUser.uid, next, favoriteLeagues).catch(() => {});
        }
        return next;
      });
    },
    [user?.id, firebaseUser, favoriteLeagues]
  );

  const toggleFavoriteLeague = useCallback(
    (leagueKey: string) => {
      setFavoriteLeagues((prev) => {
        const next = prev.includes(leagueKey)
          ? prev.filter((k) => k !== leagueKey)
          : [...prev, leagueKey];
        saveFavoriteLeagues(user?.id ?? null, next);
        if (firebaseUser && firebaseUser.emailVerified) {
          saveCloudFavorites(firebaseUser.uid, favoritesRef.current, next).catch(() => {});
        }
        return next;
      });
    },
    [user?.id, firebaseUser]
  );

  const toggleFavoriteTeam = useCallback(
    (team: TeamSearchResult) => {
      setFavoriteTeams((prev) => {
        const exists = prev.some((ft) => ft.id === team.id && ft.sport === team.sport);
        const next = exists
          ? prev.filter((ft) => !(ft.id === team.id && ft.sport === team.sport))
          : [...prev, team];
        saveFavoriteTeams(user?.id ?? null, next);
        return next;
      });
    },
    [user?.id]
  );

  const mergedLiveMatches = useMemo(() => {
    const map = new Map<string, MatchSummaryCard>();
    for (const m of matches) {
      if (m.state === 'in') map.set(m.id, m);
    }
    for (const m of globalLiveMatches) {
      if (m.state === 'in') map.set(m.id, m);
    }
    return Array.from(map.values());
  }, [matches, globalLiveMatches]);

  const isDangerCurrentlyActive = useCallback(
    (m: MatchSummaryCard, now: number): boolean => {
      if (m.state !== 'in' || m.isHalftime || m.dangerLevel !== 'goal_position') return false;
      const sig = getDangerSig(m);
      if (dismissedDangerSigsRef.current.has(sig)) return false;
      const entry = dangerSeenRef.current.get(m.id);
      if (!entry || entry.sig !== sig) return false;
      return entry.expiresAt > now;
    },
    [getDangerSig]
  );

  const dismissDangerAlert = useCallback(
    (m: MatchSummaryCard) => {
      const sig = getDangerSig(m);
      dismissedDangerSigsRef.current.add(sig);
      const entry = dangerSeenRef.current.get(m.id);
      if (entry && entry.sig === sig) {
        dangerSeenRef.current.set(m.id, { sig, expiresAt: 0 });
      }
      setDismissTick((v) => v + 1);
    },
    [getDangerSig]
  );

  const dangerMatches = useMemo(
    () =>
      mergedLiveMatches.filter(
        (m) =>
          isDangerCurrentlyActive(m, nowMs) ||
          (m.state === 'in' && Boolean(m.goalFlashUntil && m.goalFlashUntil > nowMs))
      ),
    [mergedLiveMatches, nowMs, isDangerCurrentlyActive]
  );

  const handleSelectTab = useCallback((nextTab: NavTab) => {
    setActiveTab(nextTab);
    setSelectedLeague(null);
  }, []);

  const sidebarMode: 'leagues' | 'cups' | 'all' =
    activeTab === 'cups' ? 'cups' : activeTab === 'all' ? 'leagues' : 'all';

  const sidebarSourceMatches = activeTab === 'live' ? mergedLiveMatches : matches;

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = activeTab === 'live' ? mergedLiveMatches : matches;
    return base.filter((m) => {
      if (activeTab === 'cups' && !m.isCup && !m.leagueName.toLowerCase().includes('türkiye kupası')) return false;
      if (
        activeTab === 'favorites' &&
        !favorites.includes(m.id) &&
        !isFavoriteTeamMatch(m, favoriteTeams)
      ) {
        return false;
      }
      if (selectedLeague && m.leagueSlug !== selectedLeague) return false;
      if (q) {
        const hay = `${m.home.name} ${m.away.name} ${m.leagueName} ${m.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, mergedLiveMatches, activeTab, favorites, favoriteTeams, selectedLeague, searchQuery]);

  const favoriteLeagueObjects = useMemo(() => {
    const list: LeagueConfig[] = [];
    for (const key of favoriteLeagues) {
      const [sp, slug] = key.split(':');
      const found = leagues.find((l) => l.sport === sp && l.slug === slug);
      if (found) {
        list.push(found);
      } else {
        const fromMatch =
          matches.find((m) => m.sport === sp && m.leagueSlug === slug) ??
          globalLiveMatches.find((m) => m.sport === sp && m.leagueSlug === slug);
        if (fromMatch) {
          list.push({
            sport: fromMatch.sport,
            slug: fromMatch.leagueSlug,
            name: fromMatch.leagueName,
            country: fromMatch.country,
            countryCode: fromMatch.countryCode,
            region: fromMatch.isCup ? 'Kupalar' : 'Dünya',
            isCup: fromMatch.isCup,
            priority: 90,
          });
        }
      }
    }
    return list;
  }, [favoriteLeagues, leagues, matches, globalLiveMatches]);

  const totalFavoriteCount = favorites.length + favoriteLeagues.length + favoriteTeams.length;

  const groupedLeagues = useMemo(() => {
    const groups: Array<{
      key: string;
      sport: SportKey;
      leagueName: string;
      leagueSlug: string;
      country: string;
      countryCode: string;
      isCup: boolean;
      matches: MatchSummaryCard[];
      liveCount: number;
      isPinned: boolean;
    }> = [];
    const byKey = new Map<string, number>();

    for (const m of filteredMatches) {
      const key = `${m.sport}:${m.leagueSlug}`;
      let idx = byKey.get(key);
      if (idx === undefined) {
        idx = groups.length;
        byKey.set(key, idx);
        groups.push({
          key,
          sport: m.sport,
          leagueName: m.leagueName,
          leagueSlug: m.leagueSlug,
          country: m.country,
          countryCode: m.countryCode,
          isCup: m.isCup === true,
          matches: [],
          liveCount: 0,
          isPinned: favoriteLeagues.includes(key),
        });
      }
      groups[idx].matches.push(m);
      if (m.state === 'in') groups[idx].liveCount += 1;
    }

    const leaguePriority = new Map(leagues.map((l) => [l.slug, l.priority]));
    groups.sort((a, b) => {
      if (activeTab === 'live') {
        if (a.sport === 'soccer' && b.sport !== 'soccer') return -1;
        if (b.sport === 'soccer' && a.sport !== 'soccer') return 1;
      }
      const rankA = MAJOR_LEAGUE_COUNTRY_RANK[a.country] ?? 99;
      const rankB = MAJOR_LEAGUE_COUNTRY_RANK[b.country] ?? 99;
      if (rankA !== rankB) return rankA - rankB;
      const countryCmp = a.country.localeCompare(b.country, 'tr');
      if (countryCmp !== 0) return countryCmp;
      const pA = leaguePriority.get(a.leagueSlug) ?? 999;
      const pB = leaguePriority.get(b.leagueSlug) ?? 999;
      if (pA !== pB) return pA - pB;
      return a.leagueName.localeCompare(b.leagueName, 'tr');
    });

    return groups;
  }, [filteredMatches, favoriteLeagues, activeTab, leagues]);

  const selectedLeagueMeta = useMemo(() => {
    if (!selectedLeague) return null;
    const fromLeagues = leagues.find((l) => l.slug === selectedLeague);
    if (fromLeagues) return fromLeagues;
    const fromMatch =
      matches.find((m) => m.leagueSlug === selectedLeague) ??
      globalLiveMatches.find((m) => m.leagueSlug === selectedLeague);
    if (fromMatch) {
      return {
        sport: fromMatch.sport,
        slug: fromMatch.leagueSlug,
        name: fromMatch.leagueName,
        country: fromMatch.country,
        countryCode: fromMatch.countryCode,
        region: fromMatch.isCup ? 'Kupalar' : 'Dünya',
        isCup: fromMatch.isCup,
        priority: 99,
      } satisfies LeagueConfig;
    }
    return null;
  }, [selectedLeague, leagues, matches, globalLiveMatches]);

  const selectedMatch = useMemo(
    () =>
      matches.find((m) => m.id === selectedMatchId) ??
      globalLiveMatches.find((m) => m.id === selectedMatchId) ??
      null,
    [matches, globalLiveMatches, selectedMatchId]
  );

  const todayStr = formatDateParam(new Date());
  const dayStrip = useMemo(
    () => [-2, -1, 0, 1, 2, 3, 4].map((offset) => shiftDate(todayStr, offset)),
    [todayStr]
  );

  const otherSports = SPORT_OPTIONS.filter((o) => o.key !== sport);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        liveCount={mergedLiveMatches.length}
        favoriteCount={totalFavoriteCount}
        lang={lang}
        user={user}
        showBettingBulletin={bulletinEnabled}
        notifStatus={notifStatus}
        onRequestNotifications={handleRequestNotifications}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onInstallPwa={handleInstallPwa}
      />

      {/* PC & Mobile Notification Permission Prompt */}
      {!notifBannerDismissed &&
        (notifStatus === 'default' || notifStatus === 'ios-needs-install') && (
          <div
            className="border-b"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                <span style={{ color: 'var(--text-secondary)' }}>
                  {notifStatus === 'ios-needs-install'
                    ? 'iPhone/iPad’de canlı gol bildirimleri için Paylaş > Ana Ekrana Ekle seçeneğini kullanın.'
                    : isMobileDevice()
                      ? 'Canlı gol ve önemli maç bildirimlerini telefonuna anında almak için bildirim izni ver.'
                      : 'Canlı gol ve önemli maç bildirimlerini bilgisayarında anında almak için bildirim izni ver.'}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {notifStatus === 'default' && (
                  <button
                    type="button"
                    onClick={handleRequestNotifications}
                    className="px-3 py-1 rounded-md text-[11px] font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
                  >
                    Bildirimleri Aç
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifBannerDismissed(true)}
                  className="p-1 rounded hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  aria-label="Kapat"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Global Flashing Red Alert Strip */}
      {prefs.showDangerAlerts &&
        dangerMatches.length > 0 &&
        activeTab !== 'about' &&
        activeTab !== 'players' &&
        activeTab !== 'news' &&
        activeTab !== 'leaderboard' &&
        activeTab !== 'coupon' && (
          <div className="border-b animate-goal-flash">
            <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedMatchId(dangerMatches[0].id)}
                className="flex items-center gap-2 min-w-0 text-left cursor-pointer flex-1"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-goal-light shrink-0" aria-hidden="true" />
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap">
                  {dangerMatches[0].goalFlashUntil && dangerMatches[0].goalFlashUntil > nowMs
                    ? t.goal
                    : t.goalPosition}
                </span>
                <span className="text-xs font-semibold truncate opacity-95">
                  {dangerMatches[0].home.name} {dangerMatches[0].home.score} -{' '}
                  {dangerMatches[0].away.score} {dangerMatches[0].away.name}
                  {dangerMatches[0].dangerReason ? ` · ${dangerMatches[0].dangerReason}` : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => dismissDangerAlert(dangerMatches[0])}
                aria-label="Uyarıyı kapat"
                className="p-1 rounded-md hover:bg-white/20 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-2.5 sm:px-4 lg:px-6 py-3 sm:py-4 pb-24 md:pb-8">

        {activeTab === 'about' ? (
          <AboutPanel
            lang={lang}
            onBack={() => handleSelectTab('all')}
            onOpenAdContact={(p) => setAdModalPlacement(p)}
          />
        ) : activeTab === 'news' ? (
          <NewsTab lang={lang} />
        ) : activeTab === 'arena' && bulletinEnabled ? (
          <ArenaTab
            matches={matches}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onUserStatsUpdate={(patch) =>
              setUser((prev) => (prev ? { ...prev, ...patch } : prev))
            }
          />
        ) : activeTab === 'leaderboard' ? (
          <LeaderboardTab user={user} onOpenAuth={() => setAuthModalOpen(true)} />
        ) : activeTab === 'players' ? (
          <PlayersTab initialQuery={playerJumpQuery} />
        ) : activeTab === 'coupon' && bulletinEnabled ? (
          <GoleBakIddiaHub
            matches={matches}
            sport={sport}
            date={date}
            lang={lang}
            loading={loading}
            user={user}
            onChangeDate={(d) => setDate(d)}
            onSwitchToSoccerToday={() => {
              setSport('soccer');
              setDate(formatDateParam(new Date()));
            }}
            onSelectMatch={(id) => setSelectedMatchId(id)}
            onOpenAuth={() => setAuthModalOpen(true)}
            onUserStatsUpdate={(patch) =>
              setUser((prev) => (prev ? { ...prev, ...patch } : prev))
            }
          />
        ) : (
          <div className="space-y-4">
            {/* Workspace Control Toolbar */}
            <section
              className="rounded-xl border p-3 space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
              aria-label="Filtreler ve ayarlar"
            >
              {/* Row 1: Expandable Sport Picker (starts with active sport; expands rightward!) + Theme + Language + Sound */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                  <button
                    type="button"
                    onClick={() => setSportsExpanded((v) => !v)}
                    aria-expanded={sportsExpanded}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border transition-colors"
                    style={{
                      backgroundColor: 'var(--accent-brand)',
                      borderColor: 'transparent',
                      color: '#FFFFFF',
                    }}
                  >
                    <span>{getSportLabel(sport, lang)}</span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        sportsExpanded ? 'rotate-90' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {sportsExpanded && (
                    <div
                      className="inline-flex items-center gap-1 p-1 rounded-lg border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {otherSports.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setSport(opt.key);
                            setSportsExpanded(false);
                          }}
                          className="px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-90"
                          style={{
                            color: 'var(--text-primary)',
                            backgroundColor: 'transparent',
                          }}
                        >
                          {getSportLabel(opt.key, lang)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Theme + Language (TR / EN) + Sound */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Language Switcher TR / EN */}
                  <div
                    className="inline-flex items-center p-0.5 rounded-lg border text-[11px] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                    }}
                    role="group"
                    aria-label="Language"
                  >
                    {(['tr', 'en'] as const).map((code) => {
                      const active = lang === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => updatePrefs({ lang: code })}
                          className="px-2 py-1 rounded-md cursor-pointer transition-colors uppercase"
                          style={{
                            backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                            color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                          }}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>

                  {/* Theme Swatches */}
                  <div
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                    }}
                    title={t.theme}
                  >
                    <span className="text-[11px] font-semibold mr-0.5 hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                      {t.theme}
                    </span>
                    {THEME_OPTIONS.map((th) => {
                      const active = prefs.theme === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => updatePrefs({ theme: th.id as ThemeId })}
                          title={th.label}
                          aria-label={th.label}
                          className="w-5 h-5 rounded-full border cursor-pointer transition-transform active:scale-90"
                          style={{
                            backgroundColor: th.swatchBg,
                            borderColor: active ? 'var(--accent-brand)' : 'var(--border-strong)',
                            boxShadow: active ? `0 0 0 2px var(--accent-brand)` : undefined,
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Crowd Cheer Sound Toggle */}
                  <button
                    type="button"
                    onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: prefs.soundEnabled ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                      borderColor: prefs.soundEnabled ? 'var(--accent-brand)' : 'var(--border-hairline)',
                      color: prefs.soundEnabled ? 'var(--live-text)' : 'var(--text-secondary)',
                    }}
                  >
                    {prefs.soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{prefs.soundEnabled ? t.soundOn : t.soundOff}</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Horizontal Left-to-Right Selectable Day Strip (hidden on global Live tab) */}
              {activeTab !== 'live' && (
              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x pt-2 border-t pb-0.5"
                style={{ borderColor: 'var(--border-hairline)' }}
                role="tablist"
                aria-label="Günler"
              >
                {dayStrip.map((dayStr) => {
                  const active = date === dayStr;
                  const parts = getDayStripParts(dayStr, lang);
                  return (
                    <button
                      key={dayStr}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDate(dayStr)}
                      className="snap-start px-3 py-1.5 rounded-lg border whitespace-nowrap shrink-0 cursor-pointer transition-colors flex flex-col items-center leading-tight min-w-[62px]"
                      style={{
                        backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                        borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                        color: active ? '#FFFFFF' : 'var(--text-secondary)',
                      }}
                    >
                      <span className="text-[11.5px] font-extrabold">{parts.top}</span>
                      <span className="text-[9.5px] font-mono-tabular opacity-85">{parts.sub}</span>
                    </button>
                  );
                })}

                <label
                  className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ml-auto"
                  style={{
                    backgroundColor: !dayStrip.includes(date) ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                    borderColor: !dayStrip.includes(date) ? 'var(--accent-brand)' : 'var(--border-hairline)',
                    color: !dayStrip.includes(date) ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                  title="Tarih seç"
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {!dayStrip.includes(date) && (
                    <span className="flex flex-col leading-tight">
                      <span className="text-[10.5px] font-extrabold">{getDayStripParts(date, lang).top}</span>
                      <span className="text-[9px] font-mono-tabular opacity-85">{getDayStripParts(date, lang).sub}</span>
                    </span>
                  )}
                  <input
                    type="date"
                    value={formatDateInputValue(date)}
                    onChange={(e) => {
                      if (e.target.value) setDate(parseDateInputValue(e.target.value));
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    aria-label="Tarih seç"
                  />
                </label>
              </div>
              )}

              {/* Row 3 removed: Search now lives inside the left sidebar; Mobile gets quick Leagues & Search button */}
              {activeTab !== 'favorites' && (
                <div className="lg:hidden pt-2 border-t flex items-center gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
                  <button
                    type="button"
                    onClick={() => setShowMobileLeagues(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: selectedLeague ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                      borderColor: selectedLeague ? 'var(--accent-brand)' : 'var(--border-hairline)',
                      color: selectedLeague ? 'var(--live-text)' : 'var(--text-primary)',
                    }}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Ülke, lig, takım veya oyuncu ara</span>
                  </button>
                </div>
              )}
            </section>

            {/* Main 2-column layout (single full-width view for Favorites!) */}
            <div className="flex flex-col lg:flex-row gap-4 items-start">
              {/* Desktop sticky sidebar */}
              {activeTab !== 'favorites' && (
                <div className="hidden lg:block shrink-0">
                  <LeagueSidebar
                    leagues={leagues}
                    matches={sidebarSourceMatches}
                    selectedLeague={selectedLeague}
                    favoriteLeagues={favoriteLeagues}
                    favoriteTeams={favoriteTeams}
                    mode={sidebarMode}
                    lang={lang}
                    isPremium={user?.isPremium}
                    onSelectLeague={(slug) => setSelectedLeague(slug)}
                    onToggleFavoriteLeague={toggleFavoriteLeague}
                    onToggleFavoriteTeam={toggleFavoriteTeam}
                    onSelectTeam={(team) => setSelectedTeam(team)}
                    onJumpToPlayers={(q) => {
                      setPlayerJumpQuery(q);
                      handleSelectTab('players');
                    }}
                    onOpenAdContact={(p) => setAdModalPlacement(p)}
                  />
                </div>
              )}

              {/* Mobile slide-over Leagues / Cups Drawer */}
              {showMobileLeagues && activeTab !== 'favorites' && (
                <div
                  className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-xs"
                  onClick={() => setShowMobileLeagues(false)}
                  role="dialog"
                  aria-modal="true"
                  aria-label={sidebarMode === 'cups' ? t.cupsOnly : t.leaguesOnly}
                >
                  <div
                    className="w-full max-h-[82dvh] flex flex-col rounded-t-2xl border-t overflow-hidden shadow-2xl"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      className="flex items-center justify-between px-4 py-3 border-b shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {sidebarMode === 'cups' ? t.cupsOnly : t.leaguesOnly}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMobileLeagues(false)}
                        className="p-1.5 rounded-lg border cursor-pointer"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                        aria-label="Kapat"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 pb-safe">
                      <LeagueSidebar
                        leagues={leagues}
                        matches={sidebarSourceMatches}
                        selectedLeague={selectedLeague}
                        favoriteLeagues={favoriteLeagues}
                        favoriteTeams={favoriteTeams}
                        mode={sidebarMode}
                        lang={lang}
                        isPremium={user?.isPremium}
                        onSelectLeague={(slug) => {
                          setSelectedLeague(slug);
                          setShowMobileLeagues(false);
                        }}
                        onToggleFavoriteLeague={toggleFavoriteLeague}
                        onToggleFavoriteTeam={toggleFavoriteTeam}
                        onSelectTeam={(team) => {
                          setShowMobileLeagues(false);
                          setSelectedTeam(team);
                        }}
                        onJumpToPlayers={(q) => {
                          setShowMobileLeagues(false);
                          setPlayerJumpQuery(q);
                          handleSelectTab('players');
                        }}
                        onOpenAdContact={(p) => {
                          setShowMobileLeagues(false);
                          setAdModalPlacement(p);
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <section className="flex-1 min-w-0 w-full space-y-3" aria-label="Skorlar">
                {/* Summary meta line */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {activeTab === 'live'
                        ? t.liveMatchesTitle
                        : activeTab === 'cups'
                          ? t.cupsTitle
                          : activeTab === 'favorites'
                            ? t.favMatchesTitle
                            : t.dayMatchesTitle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {t.totalMatches} {filteredMatches.length} {t.matchUnit}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('live')}
                      className="inline-flex items-center gap-1.5 font-mono-tabular font-bold cursor-pointer hover:underline"
                      style={{ color: mergedLiveMatches.length > 0 ? 'var(--live-text)' : 'var(--text-muted)' }}
                    >
                      {mergedLiveMatches.length > 0 && (
                        <span
                          className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[10.5px] font-extrabold bg-red-600 text-white"
                        >
                          {mergedLiveMatches.length}
                        </span>
                      )}
                      <span>{t.liveLabel}</span>
                    </button>
                  </div>
                </div>

                {/* Selected League Action Bar — prominent "Puan Durumuna Bak" right at the top! */}
                {selectedLeagueMeta && activeTab !== 'favorites' && (
                  <div
                    className="rounded-xl border px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--accent-brand)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag
                        code={selectedLeagueMeta.countryCode}
                        country={selectedLeagueMeta.country}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div
                          className="text-sm font-extrabold truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {selectedLeagueMeta.country}: {selectedLeagueMeta.name}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {filteredMatches.length} {t.matchUnit}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setStandingsOpen(true)}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold text-white cursor-pointer whitespace-nowrap transition-opacity hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-brand)' }}
                      >
                        <ListOrdered className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{lang === 'en' ? 'View Standings' : 'Puan Durumuna Bak'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLeague(null);
                          setStandingsOpen(false);
                        }}
                        className="px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {t.all}
                      </button>
                    </div>
                  </div>
                )}

                {/* Favorite Teams Card inside Favorites tab */}
                {activeTab === 'favorites' && favoriteTeams.length > 0 && (
                  <div
                    className="rounded-xl border p-3.5 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        <Star className="w-3.5 h-3.5" style={{ color: 'var(--fav-color)' }} fill="var(--fav-color)" aria-hidden="true" />
                        <span>{lang === 'en' ? 'Favorite Teams' : 'Favori Takımlarım'} ({favoriteTeams.length})</span>
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {lang === 'en' ? 'Goal alerts active for all matches' : 'Tüm maçlarda gol bildirimi açık'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {favoriteTeams.map((tm) => (
                        <div
                          key={`${tm.sport}:${tm.league}:${tm.id}`}
                          className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1.5 rounded-lg border text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedTeam(tm)}
                            className="inline-flex items-center gap-1.5 cursor-pointer hover:underline"
                          >
                            <TeamColorBadge
                              name={tm.name}
                              abbreviation={tm.abbreviation}
                              primaryColor={tm.primaryColor}
                              secondaryColor={tm.secondaryColor}
                              logo={tm.logo}
                              size="xs"
                            />
                            <span>{tm.name}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFavoriteTeam(tm)}
                            className="p-0.5 rounded hover:opacity-80 cursor-pointer"
                            aria-label={`${tm.name} favori takımlardan çıkar`}
                          >
                            <X className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Single unified Favorites section: Favorite Leagues & Cups shown right here */}
                {activeTab === 'favorites' && favoriteLeagueObjects.length > 0 && (
                  <div
                    className="rounded-xl border p-3.5 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        {t.favLeaguesTitle} ({favoriteLeagueObjects.length})
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {favoriteLeagueObjects.map((lg) => {
                        const key = `${lg.sport}:${lg.slug}`;
                        return (
                          <div
                            key={key}
                            className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-lg border text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab(lg.isCup ? 'cups' : 'all');
                                setSelectedLeague(lg.slug);
                              }}
                              className="inline-flex items-center gap-1.5 cursor-pointer hover:underline"
                            >
                              <CountryFlag code={lg.countryCode} country={lg.country} size="sm" />
                              {lg.isCup && (
                                <Trophy className="w-3 h-3 shrink-0" style={{ color: 'var(--fav-color)' }} aria-hidden="true" />
                              )}
                              <span>{lg.country}: {lg.name}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteLeague(key)}
                              className="p-0.5 rounded hover:opacity-80 cursor-pointer"
                              aria-label={`${lg.name} favoriden çıkar`}
                            >
                              <X className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    className="rounded-xl border p-4 flex items-center justify-between gap-3 text-sm"
                    style={{
                      backgroundColor: 'var(--live-bg)',
                      borderColor: 'var(--accent-brand)',
                      color: 'var(--live-text)',
                    }}
                  >
                    <span>{error}</span>
                    <button
                      type="button"
                      onClick={() => fetchScoreboard({ silent: false })}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                      style={{ backgroundColor: 'var(--accent-brand)' }}
                    >
                      {t.retry}
                    </button>
                  </div>
                )}

                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((groupIdx) => (
                      <div
                        key={groupIdx}
                        className="rounded-xl border overflow-hidden"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div className="h-9 px-4 flex items-center border-b" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
                          <div className="h-3 w-36 rounded animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
                        </div>
                        {[1, 2].map((rowIdx) => (
                          <div key={rowIdx} className="h-[112px] px-4 flex items-center gap-4 border-b last:border-b-0" style={{ borderColor: 'var(--border-hairline)' }}>
                            <div className="h-4 w-12 rounded animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
                            <div className="flex-1 space-y-2">
                              <div className="h-3.5 w-44 rounded animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
                              <div className="h-3.5 w-36 rounded animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : groupedLeagues.length === 0 ? (
                  <div
                    className="rounded-xl border p-6 sm:p-10 text-center space-y-4"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {activeTab === 'favorites'
                        ? favoriteLeagueObjects.length > 0 || favoriteTeams.length > 0
                          ? (lang === 'en' ? 'No matches for your starred teams or matches today.' : 'Bugün favori takımlarınız veya yıldızlı maçlarınız için karşılaşma bulunamadı.')
                          : t.noFavorites
                        : activeTab === 'cups'
                          ? t.noCups
                          : activeTab === 'live'
                            ? t.noLive
                            : t.noResults}
                    </p>

                    {activeTab === 'cups' && (
                      <div className="max-w-2xl mx-auto text-left space-y-2 pt-2">
                        <div className="text-xs font-extrabold text-center" style={{ color: 'var(--text-secondary)' }}>
                          {selectedLeagueMeta
                            ? `${selectedLeagueMeta.name} — En Yakın Maç / Başlangıç Takvimi`
                            : 'Yaklaşan Kupa Başlangıç ve Maç Tarihleri'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {UPCOMING_CUP_SCHEDULES.filter(
                            (c) => !selectedLeague || c.slug === selectedLeague
                          ).map((cup) => (
                            <div
                              key={cup.slug}
                              className="rounded-lg border p-3 space-y-1"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                borderColor: 'var(--border-hairline)',
                              }}
                            >
                              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                                <span className="inline-flex items-center gap-1.5 min-w-0 truncate" style={{ color: 'var(--text-primary)' }}>
                                  <CountryFlag code={cup.countryCode} country={cup.country} size="sm" />
                                  <span className="truncate">{cup.name}</span>
                                </span>
                                <span className="font-mono-tabular text-[11px] text-red-600 dark:text-red-400 shrink-0">
                                  {cup.nextDateLabel}
                                </span>
                              </div>
                              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                {cup.noteTr}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-2 pt-2">
                      {activeTab !== 'all' && (
                        <button
                          type="button"
                          onClick={() => handleSelectTab('all')}
                          className="px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer"
                          style={{ backgroundColor: 'var(--accent-brand)' }}
                        >
                          {t.showAllMatches}
                        </button>
                      )}
                      {selectedLeague && (
                        <button
                          type="button"
                          onClick={() => setSelectedLeague(null)}
                          className="px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer"
                          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                        >
                          {t.clearLeague}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  groupedLeagues.map((group, groupIdx) => (
                    <div key={group.key} className="space-y-3">
                      <div
                        className="rounded-xl border overflow-hidden"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div
                          className="px-3 sm:px-4 py-2 flex items-center justify-between gap-2 border-b"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-hairline)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedLeague(group.leagueSlug)}
                            className="flex items-center gap-2 min-w-0 text-left cursor-pointer hover:opacity-85 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                            title={lang === 'en' ? 'Filter league & view standings' : 'Ligi aç ve puan durumuna bak'}
                          >
                            <CountryFlag code={group.countryCode} country={group.country} size="md" />
                            {group.isCup && (
                              <Trophy className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--fav-color)' }} aria-hidden="true" />
                            )}
                            <span className="text-xs font-bold truncate underline-offset-2 hover:underline" style={{ color: 'var(--text-primary)' }}>
                              {group.country}: {group.leagueName}
                              {activeTab === 'live' && group.sport !== 'soccer'
                                ? ` · ${getSportLabel(group.sport, lang)}`
                                : ''}
                            </span>
                            {/* Bold RED live match count beside league header */}
                            {group.liveCount > 0 && (
                              <span
                                className="inline-flex items-center justify-center min-w-[19px] h-[19px] px-1 rounded text-[11px] font-mono-tabular font-extrabold bg-red-600 text-white shrink-0"
                                title={`${group.liveCount} ${t.liveLabel}`}
                              >
                                {group.liveCount}
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {group.matches.length} {t.matchUnit}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteLeague(group.key)}
                              aria-label={group.isPinned ? 'Ligi favoriden çıkar' : 'Ligi favoriye ekle'}
                              className="p-0.5 cursor-pointer"
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                style={{ color: group.isPinned ? 'var(--fav-color)' : 'var(--text-muted)' }}
                                fill={group.isPinned ? 'var(--fav-color)' : 'none'}
                              />
                            </button>
                          </div>
                        </div>

                        <div>
                          {group.matches.map((match) => (
                            <MatchRow
                              key={match.id}
                              match={
                                match.dangerLevel === 'goal_position' && !isDangerCurrentlyActive(match, nowMs)
                                  ? { ...match, dangerLevel: 'none' }
                                  : match
                              }
                              nowMs={nowMs}
                              clockAnchor={clockAnchorsRef.current.get(match.id)}
                              lang={lang}
                              isFavorite={favorites.includes(match.id)}
                              showDangerAlerts={prefs.showDangerAlerts}
                              showBettingBulletin={bulletinEnabled}
                              onToggleFavorite={toggleFavorite}
                              onSelectMatch={(m) => setSelectedMatchId(m.id)}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Insert prominent empty Ad Slots inside the feed */}
                      {!user?.isPremium && (groupIdx === 0 || groupIdx === 2) && (
                        <AdSlotCard
                          variant="banner"
                          lang={lang}
                          onContact={(p) => setAdModalPlacement(p)}
                        />
                      )}
                    </div>
                  ))
                )}

                {/* Bottom prominent Ad Slot right above footer */}
                {!loading && !user?.isPremium && (
                  <AdSlotCard
                    variant="banner"
                    lang={lang}
                    onContact={(p) => setAdModalPlacement(p)}
                  />
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      <footer
        className="border-t py-4 px-4 lg:px-6 text-xs"
        style={{
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>{t.footerLeft}</span>
          <button
            type="button"
            onClick={() => setAdModalPlacement('Footer')}
            className="font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--accent-brand)' }}
          >
            {t.adCta}
          </button>
        </div>
      </footer>

      {/* Scrolling Bottom Marquee Banner for Advertising & Support */}
      <button
        type="button"
        onClick={() => setAdModalPlacement('Alt Kayan Bant')}
        className="w-full overflow-hidden border-t py-2 mb-14 md:mb-0 cursor-pointer text-left"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="Reklam vermek veya destek olmak için tıklayın"
      >
        <div className="animate-marquee text-[11.5px] font-bold whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          <span className="px-8">
            Reklam vermek ister misiniz? <strong className="text-red-600 dark:text-red-500">GoleBak</strong> ile her gün binlerce sporsevere ulaşın · Bize destek olmak ister misiniz? Sponsorluk ve iş birliği için hemen iletişime geçin ·
          </span>
          <span className="px-8">
            Reklam vermek ister misiniz? <strong className="text-red-600 dark:text-red-500">GoleBak</strong> ile her gün binlerce sporsevere ulaşın · Bize destek olmak ister misiniz? Sponsorluk ve iş birliği için hemen iletişime geçin ·
          </span>
        </div>
      </button>

      {/* Native-style Sticky Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 95%, transparent)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="Mobil menü"
      >
        <div className="flex items-center overflow-x-auto no-scrollbar h-14 px-1 gap-0.5">
          {(
            [
              { id: 'all', label: lang === 'en' ? 'Leagues' : 'Lig', Icon: LayoutList, badge: 0 },
              { id: 'cups', label: lang === 'en' ? 'Cups' : 'Kupa', Icon: Trophy, badge: 0 },
              { id: 'live', label: t.navLive, Icon: Radio, badge: mergedLiveMatches.length },
              { id: 'arena', label: 'Arena', Icon: Swords, badge: 0 },
              { id: 'coupon', label: lang === 'en' ? 'Coupon' : 'Kupon Yap', Icon: Ticket, badge: 0 },
              { id: 'leaderboard', label: lang === 'en' ? 'Rank' : 'Sıra', Icon: Crown, badge: 0 },
              { id: 'news', label: lang === 'en' ? 'News' : 'Haber', Icon: Newspaper, badge: 0 },
              { id: 'favorites', label: lang === 'en' ? 'Favs' : 'Favori', Icon: Star, badge: totalFavoriteCount },
              { id: 'players', label: lang === 'en' ? 'Players' : 'Oyuncu', Icon: Users, badge: 0 },
              { id: 'about', label: lang === 'en' ? 'About' : 'Hakk.', Icon: Info, badge: 0 },
            ] as const
          )
            .filter((item) => bulletinEnabled || (item.id !== 'arena' && item.id !== 'coupon'))
            .map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                className="relative flex-1 shrink-0 min-w-[54px] px-1.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
                style={{
                  color: active ? 'var(--accent-brand)' : 'var(--text-muted)',
                }}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {badge > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9.5px] font-mono-tabular font-extrabold flex items-center justify-center ${
                        id === 'live' ? 'bg-red-600 text-white' : ''
                      }`}
                      style={
                        id === 'live'
                          ? undefined
                          : {
                              backgroundColor: 'var(--fav-color)',
                              color: '#FFFFFF',
                            }
                      }
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {selectedMatch && (
        <MatchDetailModal
          match={
            selectedMatch.dangerLevel === 'goal_position' && !isDangerCurrentlyActive(selectedMatch, nowMs)
              ? { ...selectedMatch, dangerLevel: 'none' }
              : selectedMatch
          }
          nowMs={nowMs}
          clockAnchor={clockAnchorsRef.current.get(selectedMatch.id)}
          lang={lang}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          isFavorite={favorites.includes(selectedMatch.id)}
          showBettingBulletin={bulletinEnabled}
          onToggleFavorite={toggleFavorite}
          onClose={() => setSelectedMatchId(null)}
        />
      )}

      {authModalOpen && (
        <AuthModal
          user={user}
          favoriteCount={favorites.length}
          prefs={prefs}
          onUpdatePrefs={updatePrefs}
          onAuthChange={setUser}
          onClose={() => setAuthModalOpen(false)}
        />
      )}

      {adModalPlacement && (
        <AdContactModal
          defaultPlacement={adModalPlacement}
          lang={lang}
          onClose={() => setAdModalPlacement(null)}
        />
      )}

      {standingsOpen && selectedLeagueMeta && (
        <StandingsModal
          sport={selectedLeagueMeta.sport}
          leagueSlug={selectedLeagueMeta.slug}
          leagueName={selectedLeagueMeta.name}
          country={selectedLeagueMeta.country}
          countryCode={selectedLeagueMeta.countryCode}
          leagueMatches={[
            ...mergedLiveMatches.filter((m) => m.leagueSlug === selectedLeagueMeta.slug),
            ...matches.filter(
              (m) =>
                m.leagueSlug === selectedLeagueMeta.slug &&
                !mergedLiveMatches.some((lm) => lm.id === m.id)
            ),
          ]}
          lang={lang}
          onClose={() => setStandingsOpen(false)}
        />
      )}
      {settingsModalOpen && (
        <SettingsModal
          prefs={prefs}
          notifStatus={notifStatus}
          onUpdatePrefs={updatePrefs}
          onRequestNotifications={handleRequestNotifications}
          onClose={() => setSettingsModalOpen(false)}
        />
      )}

      {selectedTeam && (
        <TeamDetailModal
          team={selectedTeam}
          isFavorite={favoriteTeams.some(
            (ft) => ft.id === selectedTeam.id && ft.sport === selectedTeam.sport
          )}
          onToggleFavorite={toggleFavoriteTeam}
          onClose={() => setSelectedTeam(null)}
        />
      )}

      {/* Non-blocking screen brightness overlay (keeps fixed modals properly anchored) */}
      {brightness !== 100 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[9999] transition-colors duration-150"
          style={
            brightness < 100
              ? {
                  backgroundColor: `rgba(0, 0, 0, ${((100 - brightness) * 0.0085).toFixed(3)})`,
                }
              : {
                  backgroundColor: `rgba(255, 255, 255, ${((brightness - 100) * 0.012).toFixed(3)})`,
                  mixBlendMode: 'soft-light',
                }
          }
        />
      )}
    </div>
  );
}
