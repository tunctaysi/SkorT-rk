import { useEffect, useState } from 'react';
import {
  X,
  Calendar,
  History,
  Trophy,
  Users,
  ListOrdered,
  Newspaper,
  UserCheck,
  TrendingUp,
  Star,
} from 'lucide-react';
import type { TeamScheduleMatch, TeamScheduleResponse, TeamSearchResult } from '../types/match';
import { TeamColorBadge } from './TeamColorBadge';

interface TeamDetailModalProps {
  team: TeamSearchResult;
  isFavorite?: boolean;
  onToggleFavorite?: (team: TeamSearchResult) => void;
  onClose: () => void;
}

type TeamTab = 'upcoming' | 'previous' | 'squad' | 'standings' | 'news';

function formatFixtureDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getResultBadge(result: TeamScheduleMatch['result']) {
  if (result === 'W') return { label: 'G', bg: 'rgba(22,163,74,0.16)', color: '#16A34A' };
  if (result === 'L') return { label: 'M', bg: 'rgba(220,38,38,0.16)', color: '#DC2626' };
  return { label: 'B', bg: 'rgba(100,116,139,0.2)', color: 'var(--text-secondary)' };
}

export function TeamDetailModal({
  team,
  isFavorite = false,
  onToggleFavorite,
  onClose,
}: TeamDetailModalProps) {
  const [tab, setTab] = useState<TeamTab>('upcoming');
  const [data, setData] = useState<TeamScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(
      `/api/teams/${encodeURIComponent(team.sport)}/${encodeURIComponent(team.league)}/${encodeURIComponent(team.id)}/schedule`
    )
      .then(async (res) => {
        if (!res.ok) throw new Error('Alınamadı');
        return (await res.json()) as TeamScheduleResponse;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) setError('Bu takımın bilgileri şu anda alınamadı.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [team.id, team.league, team.sport]);

  const matchList = tab === 'upcoming' ? (data?.upcomingMatches ?? []) : (data?.previousMatches ?? []);
  const squad = data?.squad ?? [];
  const standings = data?.standings ?? [];
  const news = data?.news ?? [];

  const groupedSquad = ['Kaleci', 'Defans', 'Orta Saha', 'Forvet', 'Guard', 'Pivot'].map((pos) => ({
    pos,
    players: squad.filter((p) => p.position === pos),
  }));
  const otherPlayers = squad.filter(
    (p) => !['Kaleci', 'Defans', 'Orta Saha', 'Forvet', 'Guard', 'Pivot'].includes(p.position)
  );
  if (otherPlayers.length > 0) {
    groupedSquad.push({ pos: 'Diğer', players: otherPlayers });
  }
  const activeGroups = groupedSquad.filter((g) => g.players.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${team.name} takım detayları`}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b space-y-3 shrink-0"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <TeamColorBadge
                name={data?.team.name ?? team.name}
                abbreviation={data?.team.abbreviation ?? team.abbreviation}
                primaryColor={data?.team.primaryColor ?? team.primaryColor}
                secondaryColor={data?.team.secondaryColor ?? team.secondaryColor}
                logo={data?.team.logo ?? team.logo}
                size="lg"
              />
              <div className="min-w-0">
                <h2
                  className="font-display text-2xl font-extrabold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {data?.team.name ?? team.name}
                </h2>
                <div className="text-xs flex flex-wrap items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="w-3 h-3 text-amber-500" aria-hidden="true" />
                    {data?.team.leagueName ?? team.leagueName}
                  </span>
                  {data?.standingSummary && <span>· {data.standingSummary}</span>}
                  {data?.recordSummary && <span>· {data.recordSummary}</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(data?.team ?? team)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors"
                  style={{
                    borderColor: isFavorite ? 'var(--fav-color)' : 'var(--border-hairline)',
                    backgroundColor: isFavorite ? 'rgba(234, 179, 8, 0.14)' : 'var(--bg-surface)',
                    color: isFavorite ? 'var(--fav-color)' : 'var(--text-secondary)',
                  }}
                  aria-label={isFavorite ? 'Favori takımlardan çıkar' : 'Favori takımlara ekle'}
                  aria-pressed={isFavorite}
                >
                  <Star
                    className="w-3.5 h-3.5"
                    style={{ color: isFavorite ? 'var(--fav-color)' : 'var(--text-muted)' }}
                    fill={isFavorite ? 'var(--fav-color)' : 'none'}
                  />
                  <span className="hidden sm:inline">{isFavorite ? 'Favoride' : 'Favorile'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg border cursor-pointer shrink-0"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Summary KPI chips: PPG, Rank, Coach */}
          {!loading && !error && (
            <div className="grid grid-cols-3 gap-2">
              <div
                className="rounded-xl border px-3 py-2 flex items-center gap-2"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
              >
                <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Puan Ortalaması
                  </div>
                  <div className="font-mono-tabular text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    {data?.pointsPerGame !== undefined ? data.pointsPerGame.toFixed(2) : '—'}
                  </div>
                </div>
              </div>

              <div
                className="rounded-xl border px-3 py-2 flex items-center gap-2"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
              >
                <ListOrdered className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Lig Sırası
                  </div>
                  <div className="font-mono-tabular text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    {data?.leagueRank ? `${data.leagueRank}. Sıra` : '—'}
                  </div>
                </div>
              </div>

              <div
                className="rounded-xl border px-3 py-2 flex items-center gap-2"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
              >
                <UserCheck className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Teknik Direktör
                  </div>
                  <div className="text-xs font-extrabold truncate" style={{ color: 'var(--text-primary)' }}>
                    {data?.coachName ?? 'Belirtilmemiş'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div
          className="px-4 py-2.5 border-b flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {(
            [
              { id: 'upcoming', label: `Fikstür (${data?.upcomingMatches.length ?? 0})`, Icon: Calendar },
              { id: 'previous', label: `Önceki Maçlar (${data?.previousMatches.length ?? 0})`, Icon: History },
              { id: 'squad', label: `Kadrolar (${squad.length})`, Icon: Users },
              { id: 'standings', label: 'Puan Durumu', Icon: ListOrdered },
              { id: 'news', label: `Haberler (${news.length})`, Icon: Newspaper },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Takım bilgileri yükleniyor...
            </div>
          ) : error ? (
            <div className="py-10 text-center text-xs text-red-500 font-semibold">{error}</div>
          ) : tab === 'upcoming' || tab === 'previous' ? (
            matchList.length === 0 ? (
              <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                {tab === 'upcoming'
                  ? 'Yaklaşan planlı karşılaşma bulunamadı.'
                  : 'Tamamlanmış önceki maç kaydı bulunamadı.'}
              </div>
            ) : (
              matchList.map((m) => {
                const badge = m.result ? getResultBadge(m.result) : null;
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border px-3.5 py-3 flex items-center justify-between gap-3 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        <span className="font-mono-tabular font-semibold">{formatFixtureDate(m.date)}</span>
                        <span>·</span>
                        <span className="truncate">{m.leagueName}</span>
                        <span>·</span>
                        <span>{m.isHome ? 'İç Saha' : 'Deplasman'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-bold min-w-0" style={{ color: 'var(--text-primary)' }}>
                        <TeamColorBadge
                          name={m.homeName}
                          abbreviation={m.homeAbbr}
                          primaryColor={m.homeColor}
                          secondaryColor="#1E293B"
                          logo={m.homeLogo}
                          size="xs"
                        />
                        <span className="truncate">{m.homeName}</span>
                        <span className="font-mono-tabular text-red-600 dark:text-red-400 shrink-0 px-0.5">
                          {m.homeScore !== null && m.awayScore !== null
                            ? `${m.homeScore} - ${m.awayScore}`
                            : 'vs'}
                        </span>
                        <TeamColorBadge
                          name={m.awayName}
                          abbreviation={m.awayAbbr}
                          primaryColor={m.awayColor}
                          secondaryColor="#1E293B"
                          logo={m.awayLogo}
                          size="xs"
                        />
                        <span className="truncate">{m.awayName}</span>
                      </div>
                    </div>

                    {badge ? (
                      <span
                        className="w-7 h-7 rounded-lg font-mono-tabular text-xs font-extrabold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: badge.bg, color: badge.color }}
                      >
                        {badge.label}
                      </span>
                    ) : (
                      <span
                        className="px-2 py-1 rounded-md text-[10.5px] font-bold shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {m.statusText}
                      </span>
                    )}
                  </div>
                );
              })
            )
          ) : tab === 'squad' ? (
            <div className="space-y-3">
              {data?.formation && (
                <div
                  className="rounded-xl border px-4 py-2.5 flex items-center justify-between text-xs"
                  style={{
                    backgroundColor: 'var(--accent-brand-soft)',
                    borderColor: 'var(--accent-brand)',
                  }}
                >
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                    Takım Dizilişi
                  </span>
                  <span className="font-mono-tabular text-sm font-extrabold text-red-600 dark:text-red-400">
                    {data.formation}
                  </span>
                </div>
              )}

              {activeGroups.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  Bu takım için güncel kadro listesi şu anda bulunamadı.
                </div>
              ) : (
                activeGroups.map((g) => (
                  <div key={g.pos} className="space-y-1.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wide px-1" style={{ color: 'var(--text-muted)' }}>
                      {g.pos} ({g.players.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {g.players.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-hairline)',
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 h-7 rounded-md font-mono-tabular text-[11px] font-extrabold flex items-center justify-center shrink-0"
                              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
                            >
                              {p.jersey}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                                {p.name}
                              </div>
                              <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                                {p.position}
                                {p.age ? ` · ${p.age} yaş` : ''}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'standings' ? (
            standings.length === 0 ? (
              <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Bu lig için puan durumu tablosu şu anda bulunamadı.
              </div>
            ) : (
              <div
                className="rounded-xl border overflow-x-auto"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <table className="w-full text-xs">
                  <thead>
                    <tr
                      className="text-[10.5px] font-bold border-b"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <th className="py-2 px-2 text-center w-8">#</th>
                      <th className="py-2 px-2 text-left">Takım</th>
                      <th className="py-2 px-1.5 text-center">O</th>
                      <th className="py-2 px-1.5 text-center">G</th>
                      <th className="py-2 px-1.5 text-center">B</th>
                      <th className="py-2 px-1.5 text-center">M</th>
                      <th className="py-2 px-1.5 text-center">AV</th>
                      <th className="py-2 px-2 text-center">P</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                    {standings.map((row) => {
                      const isThisTeam =
                        row.teamId === team.id ||
                        row.teamName.toLowerCase() === (data?.team.name ?? team.name).toLowerCase();
                      return (
                        <tr
                          key={row.teamId}
                          style={{
                            backgroundColor: isThisTeam ? 'var(--accent-brand-soft)' : 'transparent',
                          }}
                        >
                          <td
                            className="py-2 px-2 text-center font-mono-tabular font-extrabold"
                            style={{ color: isThisTeam ? 'var(--accent-brand)' : 'var(--text-muted)' }}
                          >
                            {row.rank}
                          </td>
                          <td className="py-2 px-2 font-bold" style={{ color: 'var(--text-primary)' }}>
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamColorBadge
                                name={row.teamName}
                                abbreviation={row.abbreviation}
                                primaryColor={row.primaryColor}
                                secondaryColor={row.secondaryColor}
                                logo={row.logo}
                                size="sm"
                              />
                              <span className={`truncate ${isThisTeam ? 'font-extrabold' : ''}`}>
                                {row.teamName}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-1.5 text-center font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>{row.played}</td>
                          <td className="py-2 px-1.5 text-center font-mono-tabular text-emerald-500 font-semibold">{row.wins}</td>
                          <td className="py-2 px-1.5 text-center font-mono-tabular" style={{ color: 'var(--text-muted)' }}>{row.draws}</td>
                          <td className="py-2 px-1.5 text-center font-mono-tabular text-red-500 font-semibold">{row.losses}</td>
                          <td className="py-2 px-1.5 text-center font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                            {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                          </td>
                          <td className="py-2 px-2 text-center font-mono-tabular font-extrabold" style={{ color: 'var(--text-primary)' }}>
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : news.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Bu takım hakkında şu anda güncel haber kaydı bulunamadı.
            </div>
          ) : (
            news.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border p-3.5 space-y-1.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                  <span className="font-bold text-red-600 dark:text-red-400">{item.source}</span>
                  <span>{item.dateLabel}</span>
                </div>
                <h3 className="text-sm font-extrabold leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {item.summary}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
