import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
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
} from 'lucide-react';
import type {
  Lang,
  LeagueConfig,
  MatchSummaryCard,
  PublicUser,
  ScoreboardResponse,
  SportKey,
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
  loadFavorites,
  loadPreferences,
  saveFavoriteLeagues,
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
import { CountryFlag } from './components/CountryFlag';
import { StandingsModal } from './components/StandingsModal';

function getDayStripLabel(dateStr: string, todayStr: string, lang: Lang): string {
  const t = UI_TEXT[lang];
  if (dateStr === todayStr) return t.today;
  if (dateStr === shiftDate(todayStr, -1)) return t.yesterday;
  if (dateStr === shiftDate(todayStr, 1)) return t.tomorrow;
  const y = parseInt(dateStr.slice(0, 4), 10);
  const m = parseInt(dateStr.slice(4, 6), 10) - 1;
  const d = parseInt(dateStr.slice(6, 8), 10);
  const dt = new Date(y, m, d);
  return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR', {
    day: 'numeric',
    month: 'short',
  });
}

export default function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  useThemeSync(prefs.theme);
  const lang: Lang = prefs.lang ?? 'tr';
  const t = UI_TEXT[lang];

  const [user, setUser] = useState<PublicUser | null>(() => getCurrentUser());
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadFavorites(getCurrentUser()?.id ?? null)
  );
  const [favoriteLeagues, setFavoriteLeagues] = useState<string[]>(() =>
    loadFavoriteLeagues(getCurrentUser()?.id ?? null)
  );

  const [sport, setSport] = useState<SportKey>('soccer');
  const [sportsExpanded, setSportsExpanded] = useState(false);
  const [date, setDate] = useState<string>(() => formatDateParam(new Date()));
  const [activeTab, setActiveTab] = useState<NavTab>('all');
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileLeagues, setShowMobileLeagues] = useState(false);

  const [leagues, setLeagues] = useState<LeagueConfig[]>([]);
  const [matches, setMatches] = useState<MatchSummaryCard[]>([]);
  const [globalLiveMatches, setGlobalLiveMatches] = useState<MatchSummaryCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [standingsOpen, setStandingsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adModalPlacement, setAdModalPlacement] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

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
  }, [user?.id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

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
          if (prev.home !== null && m.home.scoreNum > prev.home) {
            goalFlashMapRef.current.set(m.id, { until: now + GOAL_FLASH_MS, side: 'home' });
            triggeredGoalSound = true;
          } else if (prev.away !== null && m.away.scoreNum > prev.away) {
            goalFlashMapRef.current.set(m.id, { until: now + GOAL_FLASH_MS, side: 'away' });
            triggeredGoalSound = true;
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

      try {
        const res = await fetch(
          `/api/scoreboard?sport=${encodeURIComponent(sport)}&date=${encodeURIComponent(date)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ScoreboardResponse;
        const now = Date.now();
        const enriched = processIncomingMatches(data.matches, now);

        setLeagues(data.leagues);
        setMatches(enriched);
        setError(null);
      } catch {
        if (!silent) {
          setError(
            lang === 'en'
              ? 'Live scores are temporarily unavailable. Please try again.'
              : 'Canlı skor verileri şu anda alınamadı. Lütfen birkaç saniye sonra tekrar deneyin.'
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [sport, date, lang, processIncomingMatches]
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
        return next;
      });
    },
    [user?.id]
  );

  const toggleFavoriteLeague = useCallback(
    (leagueKey: string) => {
      setFavoriteLeagues((prev) => {
        const next = prev.includes(leagueKey)
          ? prev.filter((k) => k !== leagueKey)
          : [...prev, leagueKey];
        saveFavoriteLeagues(user?.id ?? null, next);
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
      if (activeTab === 'all' && m.isCup) return false;
      if (activeTab === 'cups' && !m.isCup) return false;
      if (activeTab === 'favorites' && !favorites.includes(m.id)) return false;
      if (selectedLeague && m.leagueSlug !== selectedLeague) return false;
      if (q) {
        const hay = `${m.home.name} ${m.away.name} ${m.leagueName} ${m.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, mergedLiveMatches, activeTab, favorites, selectedLeague, searchQuery]);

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

  const totalFavoriteCount = favorites.length + favoriteLeagues.length;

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
      if (a.country === 'Türkiye' && b.country !== 'Türkiye') return -1;
      if (b.country === 'Türkiye' && a.country !== 'Türkiye') return 1;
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
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {/* Global Flashing Red Alert Strip */}
      {prefs.showDangerAlerts &&
        dangerMatches.length > 0 &&
        activeTab !== 'about' &&
        activeTab !== 'players' &&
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
        ) : activeTab === 'players' ? (
          <PlayersTab />
        ) : activeTab === 'coupon' ? (
          <SmartCouponPanel
            matches={matches}
            sport={sport}
            date={date}
            lang={lang}
            loading={loading}
            onChangeDate={(d) => setDate(d)}
            onSwitchToSoccerToday={() => {
              setSport('soccer');
              setDate(formatDateParam(new Date()));
            }}
            onSelectMatch={(id) => setSelectedMatchId(id)}
          />
        ) : (
          <div className="space-y-4">
            {/* Prominent Top Featured Ad Space */}
            <AdSlotCard
              variant="top"
              lang={lang}
              onContact={(p) => setAdModalPlacement(p)}
            />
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
                  return (
                    <button
                      key={dayStr}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDate(dayStr)}
                      className="snap-start px-3 py-2 sm:py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                        borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                        color: active ? '#FFFFFF' : 'var(--text-secondary)',
                      }}
                    >
                      {getDayStripLabel(dayStr, todayStr, lang)}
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
                  {!dayStrip.includes(date) && <span>{getDayStripLabel(date, todayStr, lang)}</span>}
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

              {/* Row 3: Search + Mobile League Filter (Auto-refresh runs silently in background) */}
              <div
                className="flex items-center gap-2 pt-2 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-9 pr-8 py-2 sm:py-1.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Temizle"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  )}
                </div>

                {activeTab !== 'favorites' && (
                  <button
                    type="button"
                    onClick={() => setShowMobileLeagues(true)}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: selectedLeague ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                      borderColor: selectedLeague ? 'var(--accent-brand)' : 'var(--border-hairline)',
                      color: selectedLeague ? 'var(--live-text)' : 'var(--text-primary)',
                    }}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{activeTab === 'cups' ? t.navCups : t.leagues}</span>
                  </button>
                )}
              </div>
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
                    mode={sidebarMode}
                    lang={lang}
                    onSelectLeague={(slug) => setSelectedLeague(slug)}
                    onToggleFavoriteLeague={toggleFavoriteLeague}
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
                        mode={sidebarMode}
                        lang={lang}
                        onSelectLeague={(slug) => {
                          setSelectedLeague(slug);
                          setShowMobileLeagues(false);
                        }}
                        onToggleFavoriteLeague={toggleFavoriteLeague}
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
                    className="rounded-xl border p-10 text-center space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {activeTab === 'favorites'
                        ? favoriteLeagueObjects.length > 0
                          ? (lang === 'en' ? 'You have not starred any matches yet.' : 'Henüz yıldızlı maç eklemediniz.')
                          : t.noFavorites
                        : activeTab === 'cups'
                          ? t.noCups
                          : activeTab === 'live'
                            ? t.noLive
                            : t.noResults}
                    </p>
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
                              onToggleFavorite={toggleFavorite}
                              onSelectMatch={(m) => setSelectedMatchId(m.id)}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Insert prominent empty Ad Slots inside the feed */}
                      {(groupIdx === 0 || groupIdx === 2) && (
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
                {!loading && (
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
        className="border-t py-4 px-4 lg:px-6 text-xs mb-16 md:mb-0"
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

      {/* Native-style Sticky Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 95%, transparent)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="Mobil menü"
      >
        <div className="grid grid-cols-7 h-14">
          {(
            [
              { id: 'all', label: lang === 'en' ? 'Leagues' : 'Lig', Icon: LayoutList, badge: 0 },
              { id: 'cups', label: lang === 'en' ? 'Cups' : 'Kupa', Icon: Trophy, badge: 0 },
              { id: 'live', label: t.navLive, Icon: Radio, badge: mergedLiveMatches.length },
              { id: 'coupon', label: lang === 'en' ? 'Coupon' : 'İddia', Icon: Ticket, badge: 0 },
              { id: 'favorites', label: lang === 'en' ? 'Favs' : 'Favori', Icon: Star, badge: totalFavoriteCount },
              { id: 'players', label: lang === 'en' ? 'Players' : 'Oyuncu', Icon: Users, badge: 0 },
              { id: 'about', label: lang === 'en' ? 'About' : 'Hakk.', Icon: Info, badge: 0 },
            ] as const
          ).map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                className="relative flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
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
          isFavorite={favorites.includes(selectedMatch.id)}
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
    </div>
  );
}
