import { useEffect, useState } from 'react';
import { Search, X, ArrowRight, TrendingUp, Flame } from 'lucide-react';
import type { PlayerSearchResult } from '../types/match';
import { MOST_SEARCHED_PLAYERS } from '../data/featuredPlayers';
import { TeamColorBadge } from './TeamColorBadge';

const SPORT_LABEL: Record<string, string> = {
  soccer: 'Futbol',
  basketball: 'Basketbol',
  football: 'NFL',
  hockey: 'Hokey',
  baseball: 'Beyzbol',
};

interface PlayersTabProps {
  initialQuery?: string;
}

type PlayerCategory = 'all' | 'gk' | 'df' | 'os' | 'fv' | 'superlig' | 'youth';

const PLAYER_CATEGORIES: Array<{ id: PlayerCategory; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'gk', label: 'Kaleci' },
  { id: 'df', label: 'Defans' },
  { id: 'os', label: 'Orta Saha' },
  { id: 'fv', label: 'Forvet' },
  { id: 'superlig', label: 'Süper Lig' },
  { id: 'youth', label: 'Genç (≤22)' },
];

function matchesCategory(p: PlayerSearchResult, category: PlayerCategory): boolean {
  if (category === 'all') return true;
  const pos = (p.position || '').toLowerCase();
  if (category === 'gk') return pos.includes('kaleci') || pos.includes('(kl)') || pos.includes('gk');
  if (category === 'df') return pos.includes('(df)') || pos.includes('stoper') || pos.includes('bek') || pos.includes('defans');
  if (category === 'os') return pos.includes('(os)') || pos.includes('orta saha') || pos.includes('libero') || pos.includes('numara');
  if (category === 'fv') return pos.includes('(fv)') || pos.includes('santrafor') || pos.includes('kanat') || pos.includes('forvet');
  if (category === 'superlig') return p.league === 'tur.1' || (p.leagueName || '').toLowerCase().includes('süper lig');
  if (category === 'youth') return typeof p.age === 'number' && p.age <= 22;
  return true;
}

export function PlayersTab({ initialQuery = '' }: PlayersTabProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<PlayerCategory>('all');
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchedQuery('');
      return;
    }

    const qLower = trimmed.toLowerCase();
    const localMatches = MOST_SEARCHED_PLAYERS.filter((p) =>
      `${p.name} ${p.clubName} ${p.position} ${p.country} ${p.leagueName}`
        .toLowerCase()
        .includes(qLower)
    );

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/players?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error('Arama başarısız.');
        const data = (await res.json()) as { players: PlayerSearchResult[] };
        const remote = data.players ?? [];
        const localNames = new Set(localMatches.map((p) => p.name.toLowerCase()));
        const merged = [
          ...localMatches,
          ...remote.filter((p) => !localNames.has(p.name.toLowerCase())),
        ];
        setResults(merged);
        setSearchedQuery(trimmed);
      } catch {
        setResults(localMatches);
        setSearchedQuery(trimmed);
        if (localMatches.length === 0) {
          setError('Oyuncu araması şu anda yapılamıyor.');
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query]);

  const showCatalog = query.trim().length < 2;
  const displayedPlayers = (showCatalog ? MOST_SEARCHED_PLAYERS : results).filter((p) =>
    matchesCategory(p, category)
  );

  return (
    <section className="max-w-6xl mx-auto space-y-4">
      <div
        className="rounded-2xl border p-5 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-red-600 dark:text-red-500 mb-1">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>En Çok Aratılanlar · Piyasa Değerleri</span>
            </div>
            <h1
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Oyuncular & Transfer Geçmişi
            </h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              En çok aratılan futbolcuların Transfermarkt referanslı piyasa değerleri, mevkileri ve transfer geçmişi.
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Oyuncu, kulüp, mevki veya ülke ara (ör. Osimhen, Arda Güler, Yamal)..."
            className="w-full pl-10 pr-10 py-3 rounded-xl border text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-1.5">
          {PLAYER_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className="px-3 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                  color: active ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Quick suggestions */}
        <div className="flex flex-wrap gap-1.5">
          {MOST_SEARCHED_PLAYERS.slice(0, 8).map((pl) => {
            const active = query.trim().toLowerCase() === pl.name.toLowerCase();
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  setCategory('all');
                  setQuery(pl.name);
                }}
                className="px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-brand-soft)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                  color: active ? 'var(--accent-brand)' : 'var(--text-secondary)',
                }}
              >
                {pl.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results / Most Searched Grid */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="px-4 py-2.5 border-b flex items-center justify-between text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {showCatalog ? 'En Çok Aratılan Oyuncular' : `Arama Sonuçları: "${searchedQuery || query}"`}
          </span>
          <span className="font-mono-tabular">
            {loading ? 'Aranıyor...' : `${displayedPlayers.length} oyuncu`}
          </span>
        </div>

        {error && (
          <div className="p-6 text-center text-sm" style={{ color: 'var(--live-text)' }}>
            {error}
          </div>
        )}

        {loading && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-44 rounded-xl animate-pulse"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              />
            ))}
          </div>
        )}

        {!loading && !error && displayedPlayers.length === 0 && (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {searchedQuery ? `"${searchedQuery}" için oyuncu bulunamadı.` : 'Oyuncu bulunamadı.'}
          </div>
        )}

        {!loading && displayedPlayers.length > 0 && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {displayedPlayers.map((p) => (
              <article
                key={`${p.id}-${p.clubAbbr}`}
                className="rounded-xl border p-4 flex flex-col gap-3"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-start gap-3">
                  <TeamColorBadge
                    primaryColor={p.clubPrimaryColor}
                    secondaryColor={p.clubSecondaryColor}
                    abbreviation={p.clubAbbr}
                    name={p.clubName}
                    logo={p.clubLogo}
                    size="md"
                  />
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className="text-sm font-extrabold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {p.searchRank ? `#${p.searchRank} ` : ''}
                        {p.name}
                      </h2>
                      {p.jersey && p.jersey !== '-' && (
                        <span
                          className="font-mono-tabular text-xs font-extrabold shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          #{p.jersey}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-secondary)' }}>
                      {p.clubName} · {p.leagueName || SPORT_LABEL[p.sport] || p.sport}
                    </div>
                    <div className="text-[11px] flex flex-wrap items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-bold text-red-600 dark:text-red-400">{p.position}</span>
                      {p.age && (
                        <>
                          <span>·</span>
                          <span className="tabular-nums">{p.age} yaş</span>
                        </>
                      )}
                      {p.country && (
                        <>
                          <span>·</span>
                          <span>{p.country}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {p.marketValue && (
                  <div
                    className="flex items-center justify-between px-3 py-2 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                      Piyasa Değeri
                    </span>
                    <span className="font-mono-tabular text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      {p.marketValue}
                    </span>
                  </div>
                )}

                {p.transfers && p.transfers.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[10.5px] font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                      Transfer Geçmişi
                    </div>
                    <div className="space-y-1">
                      {p.transfers.map((tr, idx) => (
                        <div
                          key={`${p.id}-tr-${idx}`}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="font-mono-tabular text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                              {tr.season}
                            </span>
                            <span className="truncate font-medium" style={{ color: 'var(--text-secondary)' }}>
                              {tr.from}
                            </span>
                            <ArrowRight className="w-3 h-3 shrink-0 text-red-500" aria-hidden="true" />
                            <span className="truncate font-bold" style={{ color: 'var(--text-primary)' }}>
                              {tr.to}
                            </span>
                          </div>
                          <span className="font-mono-tabular font-bold shrink-0 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                            {tr.fee}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
