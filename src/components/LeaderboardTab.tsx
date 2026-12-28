import { useEffect, useState } from 'react';
import { Crown, Trophy, MessageSquare, FileText, Sparkles } from 'lucide-react';
import type { LeaderboardEntry, PublicUser } from '../types/match';

interface LeaderboardTabProps {
  user: PublicUser | null;
  onOpenAuth: () => void;
}

export function LeaderboardTab({ user, onOpenAuth }: LeaderboardTabProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = () => {
    fetch('/api/community/leaderboard')
      .then((res) => res.json())
      .then((data: { entries?: LeaderboardEntry[] }) => {
        if (Array.isArray(data.entries)) {
          setEntries(data.entries);
        }
      })
      .catch(() => {
        // silent
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLeaderboard();
    const timer = window.setInterval(loadLeaderboard, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const topThree = entries.slice(0, 3);
  const myEntry = user ? entries.find((e) => e.userId === user.id) : null;

  return (
    <section className="max-w-5xl mx-auto space-y-4">
      <div
        className="rounded-2xl border p-5 sm:p-6 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-500">
              <Crown className="w-4 h-4" aria-hidden="true" />
              <span>Sadakat &amp; Topluluk Listesi</span>
            </div>
            <h1
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Tribün Liderleri — Sadakat Sıralaması
            </h1>
            <p className="text-xs sm:text-sm max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
              GoleBak tribününün nabzını tutan en aktif sporseverler burada buluşuyor! Maç içi
              canlı sohbetlerde yaptığınız her katkı <strong className="text-emerald-500">+5 sadakat puanı</strong>,
              maç öncesi forumdaki her analiziniz ise <strong className="text-emerald-500">+10 sadakat puanı</strong> olarak
              hesabınıza yazılır. Zirvedeki <strong>ilk 3 tribün lideri</strong> özel{' '}
              <strong className="text-amber-500">GoleBak Premium</strong> rozetini taşır.
            </p>
          </div>

          {!user ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2.5 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer whitespace-nowrap"
            >
              Tribüne Katıl
            </button>
          ) : (
            <div
              className="rounded-xl border px-4 py-2.5 text-right"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
            >
              <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Senin Durumun · @{user.username}
              </div>
              <div className="font-display text-2xl font-extrabold tabular-nums text-red-600 dark:text-red-400">
                {myEntry ? `${myEntry.loyaltyPoints} P · #${myEntry.rank}` : '0 P'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top 3 GoleBak Premium Podium */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {topThree.map((entry) => {
            const ringColor =
              entry.rank === 1
                ? 'rgba(245, 158, 11, 0.7)'
                : entry.rank === 2
                  ? 'rgba(148, 163, 184, 0.7)'
                  : 'rgba(180, 83, 9, 0.7)';
            const labelColor =
              entry.rank === 1 ? '#F59E0B' : entry.rank === 2 ? '#94A3B8' : '#D97706';
            return (
              <div
                key={entry.userId}
                className="rounded-2xl border-2 p-5 text-center space-y-2.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: ringColor,
                }}
              >
                <div className="inline-flex items-center gap-1 text-xs font-extrabold" style={{ color: labelColor }}>
                  <Crown className="w-4 h-4" aria-hidden="true" />
                  <span>#{entry.rank} · GoleBak Premium</span>
                </div>
                {entry.avatarDataUrl ? (
                  <img
                    src={entry.avatarDataUrl}
                    alt={entry.username}
                    className="w-12 h-12 rounded-2xl mx-auto object-cover border"
                    style={{ borderColor: ringColor }}
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center font-display text-xl font-extrabold text-white"
                    style={{ backgroundColor: entry.color }}
                  >
                    {entry.username.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="font-extrabold text-base truncate" style={{ color: 'var(--text-primary)' }}>
                  @{entry.username}
                </div>
                <div className="font-display text-3xl font-extrabold tabular-nums text-amber-500">
                  {entry.loyaltyPoints} Puan
                </div>
                <div className="flex items-center justify-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" /> {entry.chatCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3 h-3" /> {entry.forumCount}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Rankings Table */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between text-xs font-bold"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            Tüm Kullanıcı Sıralaması
          </span>
          <span className="font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
            {entries.length} üye
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Sıralama yükleniyor...
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {entries.map((entry) => (
              <div
                key={entry.userId}
                className="px-4 py-3 flex items-center justify-between gap-3"
                style={{
                  backgroundColor:
                    user && entry.userId === user.id ? 'var(--accent-brand-soft)' : 'transparent',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 text-center font-mono-tabular text-sm font-extrabold shrink-0 ${
                      entry.rank <= 3 ? 'text-amber-500' : ''
                    }`}
                    style={entry.rank <= 3 ? undefined : { color: 'var(--text-muted)' }}
                  >
                    {entry.rank}.
                  </span>
                  {entry.avatarDataUrl ? (
                    <img
                      src={entry.avatarDataUrl}
                      alt={entry.username}
                      className="w-8 h-8 rounded-lg object-cover shrink-0 border"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    />
                  ) : (
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-sm font-extrabold text-white shrink-0"
                      style={{ backgroundColor: entry.color }}
                    >
                      {entry.username.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                        @{entry.username}
                      </span>
                      {entry.isPremium && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-500 shrink-0">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          GoleBak Premium
                        </span>
                      )}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {entry.chatCount} sohbet mesajı · {entry.forumCount} forum tahmini
                    </div>
                  </div>
                </div>
                <div className="font-display text-xl font-extrabold tabular-nums shrink-0" style={{ color: 'var(--text-primary)' }}>
                  {entry.loyaltyPoints} <span className="text-xs font-sans font-semibold" style={{ color: 'var(--text-muted)' }}>P</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
