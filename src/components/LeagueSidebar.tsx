import { useMemo, useState } from 'react';
import { ChevronDown, Search, Star, Trophy, X } from 'lucide-react';
import type { Lang, LeagueConfig, MatchSummaryCard } from '../types/match';
import { UI_TEXT, getRegionLabel } from '../utils/i18n';
import { AdSlotCard } from './AdSlotCard';
import { CountryFlag } from './CountryFlag';

interface LeagueSidebarProps {
  leagues: LeagueConfig[];
  matches: MatchSummaryCard[];
  selectedLeague: string | null;
  favoriteLeagues: string[];
  mode?: 'leagues' | 'cups' | 'all';
  lang: Lang;
  onSelectLeague: (slug: string | null) => void;
  onToggleFavoriteLeague: (leagueKey: string) => void;
  onOpenAdContact: (placement: string) => void;
}

const LEAGUE_REGION_TABS = ['Tümü', 'Türkiye', 'Avrupa', 'Amerika', 'Dünya'] as const;

const PINNED_COUNTRY_ORDER = [
  'Türkiye',
  'Avrupa',
  'Dünya',
  'İngiltere',
  'İspanya',
  'İtalya',
  'Almanya',
  'Fransa',
];

function compareCountries(a: string, b: string): number {
  if (a === 'Türkiye' && b !== 'Türkiye') return -1;
  if (b === 'Türkiye' && a !== 'Türkiye') return 1;
  return a.localeCompare(b, 'tr');
}

interface CountryGroup {
  country: string;
  countryCode: string;
  leagues: LeagueConfig[];
  totalMatches: number;
  liveMatches: number;
}

export function LeagueSidebar({
  leagues,
  matches,
  selectedLeague,
  favoriteLeagues,
  mode = 'all',
  lang,
  onSelectLeague,
  onToggleFavoriteLeague,
  onOpenAdContact,
}: LeagueSidebarProps) {
  const [regionFilter, setRegionFilter] = useState<string>('Tümü');
  const [leagueQuery, setLeagueQuery] = useState<string>('');
  const [expandedCountries, setExpandedCountries] = useState<Record<string, boolean>>({});
  const t = UI_TEXT[lang];

  const counts = useMemo(() => {
    const map = new Map<string, { total: number; live: number }>();
    for (const m of matches) {
      const prev = map.get(m.leagueSlug) ?? { total: 0, live: 0 };
      prev.total += 1;
      if (m.state === 'in') prev.live += 1;
      map.set(m.leagueSlug, prev);
    }
    return map;
  }, [matches]);

  const effectiveLeagues = useMemo(() => {
    const known = new Set(leagues.map((l) => l.slug));
    const extras: LeagueConfig[] = [];
    for (const m of matches) {
      if (!known.has(m.leagueSlug)) {
        known.add(m.leagueSlug);
        extras.push({
          sport: m.sport,
          slug: m.leagueSlug,
          name: m.leagueName,
          country: m.country,
          countryCode: m.countryCode,
          region: m.isCup ? 'Kupalar' : 'Dünya',
          isCup: m.isCup,
          priority: 95,
        });
      }
    }
    const combined = extras.length > 0 ? [...leagues, ...extras] : leagues;
    if (mode === 'leagues') return combined.filter((l) => !l.isCup && l.region !== 'Kupalar');
    if (mode === 'cups') return combined.filter((l) => l.isCup || l.region === 'Kupalar');
    return combined;
  }, [leagues, matches, mode]);

  const filteredLeagues = useMemo(() => {
    const q = leagueQuery.trim().toLowerCase();
    return effectiveLeagues.filter((l) => {
      if (regionFilter !== 'Tümü' && l.region !== regionFilter) return false;
      if (q) {
        const hay = `${l.country} ${l.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [effectiveLeagues, regionFilter, leagueQuery]);

  const countryGroups = useMemo(() => {
    const byCountry = new Map<string, CountryGroup>();
    for (const l of filteredLeagues) {
      const stat = counts.get(l.slug) ?? { total: 0, live: 0 };
      let g = byCountry.get(l.country);
      if (!g) {
        g = {
          country: l.country,
          countryCode: l.countryCode,
          leagues: [],
          totalMatches: 0,
          liveMatches: 0,
        };
        byCountry.set(l.country, g);
      }
      g.leagues.push(l);
      g.totalMatches += stat.total;
      g.liveMatches += stat.live;
    }

    const list = Array.from(byCountry.values());
    for (const g of list) {
      g.leagues.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name, 'tr'));
    }

    // Countries with live/today matches first (Türkiye always #1), then remaining A-Z by country
    list.sort((a, b) => {
      if (a.country === 'Türkiye' && b.country !== 'Türkiye') return -1;
      if (b.country === 'Türkiye' && a.country !== 'Türkiye') return 1;
      const aHas = a.totalMatches > 0 ? 1 : 0;
      const bHas = b.totalMatches > 0 ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      return compareCountries(a.country, b.country);
    });

    return list;
  }, [filteredLeagues, counts]);

  const isCountryExpanded = (g: CountryGroup): boolean => {
    if (leagueQuery.trim().length > 0 || regionFilter !== 'Tümü') return true;
    if (g.country in expandedCountries) return expandedCountries[g.country];
    if (g.totalMatches > 0) return true;
    if (g.leagues.some((l) => l.slug === selectedLeague)) return true;
    return PINNED_COUNTRY_ORDER.includes(g.country);
  };

  const toggleCountry = (country: string, currentExpanded: boolean) => {
    setExpandedCountries((prev) => ({ ...prev, [country]: !currentExpanded }));
  };

  const renderLeagueRow = (league: LeagueConfig) => {
    const key = `${league.sport}:${league.slug}`;
    const isFav = favoriteLeagues.includes(key);
    const active = selectedLeague === league.slug;
    const stat = counts.get(league.slug) ?? { total: 0, live: 0 };

    return (
      <div
        key={league.slug}
        className="flex items-center justify-between gap-2 pl-3 pr-2 py-1.5 rounded-lg transition-colors"
        style={{
          backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
        }}
      >
        <button
          type="button"
          onClick={() => onSelectLeague(active ? null : league.slug)}
          className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
        >
          <CountryFlag code={league.countryCode} country={league.country} size="sm" />
          {league.isCup && (
            <Trophy
              className="w-3 h-3 shrink-0 opacity-75"
              style={{ color: 'var(--fav-color)' }}
              aria-hidden="true"
            />
          )}
          <span
            className="text-[12px] font-medium truncate"
            title={`${league.country}: ${league.name}`}
          >
            {league.name}
          </span>
          {stat.live > 0 && (
            <span
              className="ml-auto inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[10.5px] font-mono-tabular font-extrabold bg-red-600 text-white shrink-0"
              title={`${stat.live} ${t.liveLabel}`}
            >
              {stat.live}
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {stat.live === 0 && stat.total > 0 && (
            <span
              className="font-mono-tabular text-[10.5px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {stat.total}
            </span>
          )}

          <button
            type="button"
            onClick={() => onToggleFavoriteLeague(key)}
            aria-label={isFav ? `${league.name} favoriden çıkar` : `${league.name} favoriye ekle`}
            className="p-0.5 rounded cursor-pointer hover:opacity-80"
          >
            <Star
              className="w-3 h-3"
              style={{ color: isFav ? 'var(--fav-color)' : 'var(--text-muted)' }}
              fill={isFav ? 'var(--fav-color)' : 'none'}
            />
          </button>
        </div>
      </div>
    );
  };

  return (
    <aside className="w-full lg:w-[272px] shrink-0 self-start lg:sticky lg:top-[72px]">
      <div
        className="rounded-xl border p-3 lg:max-h-[calc(100vh-280px)] lg:overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label={t.leaguesAndCups}
      >
        <div
          className="flex items-center justify-between px-1 pb-2 mb-2 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 className="text-xs font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {mode === 'cups' ? t.cupsOnly : mode === 'leagues' ? t.leaguesOnly : t.leaguesAndCups} ({effectiveLeagues.length})
          </h2>
          {selectedLeague && (
            <button
              type="button"
              onClick={() => onSelectLeague(null)}
              className="text-xs font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--accent-brand)' }}
            >
              {t.all}
            </button>
          )}
        </div>

        {/* Quick country / league search inside sidebar */}
        {effectiveLeagues.length > 6 && (
          <div className="relative mb-2.5">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={leagueQuery}
              onChange={(e) => setLeagueQuery(e.target.value)}
              placeholder={lang === 'en' ? 'Filter country or league...' : 'Ülke veya lig ara...'}
              className="w-full pl-8 pr-7 py-1.5 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            {leagueQuery && (
              <button
                type="button"
                onClick={() => setLeagueQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {mode !== 'cups' && effectiveLeagues.length > 5 && (
          <div className="flex flex-wrap gap-1 mb-2.5">
            {LEAGUE_REGION_TABS.map((reg) => {
              const active = regionFilter === reg;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className="px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {getRegionLabel(reg, lang)}
                </button>
              );
            })}
          </div>
        )}

        {/* Grouped and sorted by Country with Country Flags */}
        {countryGroups.length === 0 ? (
          <div className="px-2 py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            {lang === 'en' ? 'No matching countries found.' : 'Eşleşen ülke veya lig bulunamadı.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {countryGroups.map((g) => {
              const expanded = isCountryExpanded(g);
              return (
                <div
                  key={g.country}
                  className="rounded-lg border overflow-hidden"
                  style={{
                    borderColor: g.liveMatches > 0 ? 'rgba(220, 38, 38, 0.35)' : 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleCountry(g.country, expanded)}
                    className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:opacity-90"
                    aria-expanded={expanded}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CountryFlag code={g.countryCode} country={g.country} size="md" />
                      <span
                        className="text-xs font-bold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {g.country}
                      </span>
                      {g.liveMatches > 0 && (
                        <span
                          className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[10px] font-mono-tabular font-extrabold bg-red-600 text-white shrink-0"
                          title={`${g.liveMatches} ${t.liveLabel}`}
                        >
                          {g.liveMatches}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className="font-mono-tabular text-[10.5px] font-semibold"
                        style={{ color: g.totalMatches > 0 ? 'var(--text-secondary)' : 'var(--text-muted)' }}
                      >
                        {g.totalMatches > 0 ? g.totalMatches : g.leagues.length}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
                        style={{ color: 'var(--text-muted)' }}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {expanded && (
                    <div
                      className="py-1 space-y-0.5 border-t"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      {g.leagues.map(renderLeagueRow)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty Ad Slot in Sidebar */}
      <AdSlotCard variant="sidebar" lang={lang} onContact={onOpenAdContact} />
    </aside>
  );
}
