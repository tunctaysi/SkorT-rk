import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { PlayerSearchResult } from '../types/match';
import { TeamColorBadge } from './TeamColorBadge';

const QUICK_SEARCHES = [
  'Victor Osimhen',
  'Arda Güler',
  'Kylian Mbappé',
  'Erling Haaland',
  'Mauro Icardi',
  'Mohamed Salah',
  'Hakan Çalhanoğlu',
  'LeBron James',
];

const SPORT_LABEL: Record<string, string> = {
  soccer: 'Futbol',
  basketball: 'Basketbol',
  football: 'NFL',
  hockey: 'Hokey',
  baseball: 'Beyzbol',
};

export function PlayersTab() {
  const [query, setQuery] = useState('Arda Güler');
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchedQuery('');
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/players?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error('Arama başarısız.');
        const data = (await res.json()) as { players: PlayerSearchResult[] };
        setResults(data.players ?? []);
        setSearchedQuery(trimmed);
      } catch {
        setError('Oyuncu araması şu anda yapılamıyor.');
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <section className="max-w-5xl mx-auto space-y-4">
      <div
        className="rounded-2xl border p-5 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div>
          <h1
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Oyuncu Arama
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Dünya genelindeki futbol, basketbol ve diğer branş oyuncularını adıyla arayın.
          </p>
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
            placeholder="Oyuncu adı yazın (ör. Osimhen, Arda Güler, Mbappé)..."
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

        {/* Quick suggestions */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SEARCHES.map((name) => {
            const active = query.trim().toLowerCase() === name.toLowerCase();
            return (
              <button
                key={name}
                type="button"
                onClick={() => setQuery(name)}
                className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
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
            Arama Sonuçları
          </span>
          <span className="font-mono-tabular">
            {loading ? 'Aranıyor...' : `${results.length} oyuncu`}
          </span>
        </div>

        {error && (
          <div className="p-6 text-center text-sm" style={{ color: 'var(--live-text)' }}>
            {error}
          </div>
        )}

        {loading && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-xl animate-pulse"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              />
            ))}
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {searchedQuery
              ? `"${searchedQuery}" için oyuncu bulunamadı.`
              : 'Arama yapmak için en az 2 karakter yazın.'}
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {results.map((p) => (
              <div
                key={`${p.id}-${p.clubAbbr}`}
                className="rounded-xl border p-3.5 flex items-start gap-3 transition-colors"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <TeamColorBadge
                  primaryColor={p.clubPrimaryColor}
                  secondaryColor={p.clubSecondaryColor}
                  abbreviation={p.clubAbbr}
                  name={p.clubName}
                  size="md"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="text-sm font-bold truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {p.name}
                    </div>
                    {p.jersey && p.jersey !== '-' && (
                      <span
                        className="font-mono-tabular text-xs font-extrabold shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        #{p.jersey}
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                    {p.clubName}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    <span className="font-semibold" style={{ color: 'var(--accent-brand)' }}>
                      {p.position}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{SPORT_LABEL[p.sport] ?? p.sport}</span>
                    {p.country && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{p.country}</span>
                      </>
                    )}
                  </div>

                  {p.leagueName && (
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {p.leagueName}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
