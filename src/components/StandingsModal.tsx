import { useEffect, useMemo, useState } from 'react';
import { X, Trophy, Loader2, Radio, ArrowUp, ArrowDown } from 'lucide-react';
import type {
  Lang,
  LeagueStandingsResponse,
  MatchSummaryCard,
  SportKey,
  StandingsEntryRow,
} from '../types/match';
import { CountryFlag } from './CountryFlag';
import { TeamColorBadge } from './TeamColorBadge';

interface StandingsModalProps {
  sport: SportKey;
  leagueSlug: string;
  leagueName: string;
  country: string;
  countryCode: string;
  leagueMatches: MatchSummaryCard[];
  lang: Lang;
  onClose: () => void;
}

type LiveMatchOutcome = 'win' | 'draw' | 'loss';

interface LiveTeamDelta {
  outcome: LiveMatchOutcome;
  pointsAdded: number;
  goalsForAdded: number;
  goalsAgainstAdded: number;
  scoreText: string;
  clockText: string;
  opponentName: string;
  matchId: string;
}

interface ComputedStandingRow extends StandingsEntryRow {
  officialRank: number;
  rankDelta: number; // positive = moved UP in live table
  liveDelta: LiveTeamDelta | null;
}

function normTeamName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '').trim();
}

export function StandingsModal({
  sport,
  leagueSlug,
  leagueName,
  country,
  countryCode,
  leagueMatches,
  lang,
  onClose,
}: StandingsModalProps) {
  const isEn = lang === 'en';
  const [data, setData] = useState<LeagueStandingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [showLiveTable, setShowLiveTable] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchStandings = (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      fetch(`/api/standings/${encodeURIComponent(sport)}/${encodeURIComponent(leagueSlug)}`)
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return (await res.json()) as LeagueStandingsResponse;
        })
        .then((json) => {
          if (!active) return;
          setData(json);
          setError(null);
        })
        .catch(() => {
          if (!active || silent) return;
          setError(
            isEn
              ? 'Standings table is not available for this league or cup right now.'
              : 'Bu lig veya kupa için şu anda puan durumu tablosu bulunmuyor.'
          );
        })
        .finally(() => {
          if (active && !silent) setLoading(false);
        });
    };

    setGroupIdx(0);
    fetchStandings(false);

    // Silently refresh standings every 30s while modal stays open
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchStandings(true);
      }
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [sport, leagueSlug, isEn]);

  const isSoccer = sport === 'soccer';

  // Map currently LIVE matches in this league to live point/goal/outcome deltas per team
  const liveLeagueMatches = useMemo(
    () =>
      leagueMatches.filter(
        (m) => m.state === 'in' && m.leagueSlug === leagueSlug
      ),
    [leagueMatches, leagueSlug]
  );

  const liveDeltaMap = useMemo(() => {
    const byId = new Map<string, LiveTeamDelta>();
    const byName = new Map<string, LiveTeamDelta>();

    for (const m of liveLeagueMatches) {
      const hScore = m.home.scoreNum ?? 0;
      const aScore = m.away.scoreNum ?? 0;
      const hOut: LiveMatchOutcome = hScore > aScore ? 'win' : hScore < aScore ? 'loss' : 'draw';
      const aOut: LiveMatchOutcome = aScore > hScore ? 'win' : aScore < hScore ? 'loss' : 'draw';
      const clockText = m.isHalftime ? (isEn ? 'HT' : 'İY') : m.displayClock || (isEn ? 'LIVE' : 'CANLI');

      const homeDelta: LiveTeamDelta = {
        outcome: hOut,
        pointsAdded: isSoccer ? (hOut === 'win' ? 3 : hOut === 'draw' ? 1 : 0) : hOut === 'win' ? 1 : 0,
        goalsForAdded: hScore,
        goalsAgainstAdded: aScore,
        scoreText: `${hScore}-${aScore}`,
        clockText,
        opponentName: m.away.shortName || m.away.name,
        matchId: m.id,
      };
      const awayDelta: LiveTeamDelta = {
        outcome: aOut,
        pointsAdded: isSoccer ? (aOut === 'win' ? 3 : aOut === 'draw' ? 1 : 0) : aOut === 'win' ? 1 : 0,
        goalsForAdded: aScore,
        goalsAgainstAdded: hScore,
        scoreText: `${aScore}-${hScore}`,
        clockText,
        opponentName: m.home.shortName || m.home.name,
        matchId: m.id,
      };

      byId.set(m.home.id, homeDelta);
      byId.set(m.away.id, awayDelta);
      byName.set(normTeamName(m.home.name), homeDelta);
      byName.set(normTeamName(m.away.name), awayDelta);
    }

    return { byId, byName };
  }, [liveLeagueMatches, isSoccer, isEn]);

  const activeGroup = data?.groups?.[groupIdx] ?? data?.groups?.[0] ?? null;

  const displayRows: ComputedStandingRow[] = useMemo(() => {
    if (!activeGroup) return [];
    const base: ComputedStandingRow[] = activeGroup.entries.map((row) => {
      const delta =
        liveDeltaMap.byId.get(row.teamId) ??
        liveDeltaMap.byName.get(normTeamName(row.teamName)) ??
        null;

      if (!delta || !showLiveTable) {
        return {
          ...row,
          officialRank: row.rank,
          rankDelta: 0,
          liveDelta: delta,
        };
      }

      const wins = row.wins + (delta.outcome === 'win' ? 1 : 0);
      const draws = row.draws + (delta.outcome === 'draw' ? 1 : 0);
      const losses = row.losses + (delta.outcome === 'loss' ? 1 : 0);
      const played = row.played + 1;
      const goalsFor = row.goalsFor + delta.goalsForAdded;
      const goalsAgainst = row.goalsAgainst + delta.goalsAgainstAdded;
      const goalDiff = row.goalDiff + (delta.goalsForAdded - delta.goalsAgainstAdded);
      const points = isSoccer ? row.points + delta.pointsAdded : row.points;
      const winPct = !isSoccer && played > 0 ? Math.round((wins / played) * 1000) / 10 : row.winPct;

      return {
        ...row,
        played,
        wins,
        draws,
        losses,
        goalsFor,
        goalsAgainst,
        goalDiff,
        points,
        winPct,
        officialRank: row.rank,
        rankDelta: 0,
        liveDelta: delta,
      };
    });

    if (showLiveTable && liveLeagueMatches.length > 0) {
      base.sort((a, b) => {
        if (isSoccer) {
          if (b.points !== a.points) return b.points - a.points;
          if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
          if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
          return a.officialRank - b.officialRank;
        }
        const pctDiff = (b.winPct ?? 0) - (a.winPct ?? 0);
        if (pctDiff !== 0) return pctDiff;
        return b.wins - a.wins;
      });
      return base.map((r, idx) => ({
        ...r,
        rank: idx + 1,
        rankDelta: r.officialRank - (idx + 1),
      }));
    }

    return base;
  }, [activeGroup, liveDeltaMap, showLiveTable, liveLeagueMatches.length, isSoccer]);

  const legendItems = activeGroup
    ? Array.from(
        new Map(
          activeGroup.entries
            .filter((e) => e.noteLabel && e.noteColor)
            .map((e) => [e.noteLabel as string, e.noteColor as string])
        ).entries()
      )
    : [];

  const getOutcomeStyle = (outcome: LiveMatchOutcome) => {
    if (outcome === 'win') {
      return {
        rowBg: 'rgba(22, 163, 74, 0.11)',
        pillBg: '#16A34A',
        text: '#16A34A',
        label: isEn ? 'WIN' : 'GALİP',
      };
    }
    if (outcome === 'draw') {
      return {
        rowBg: 'rgba(217, 119, 6, 0.11)',
        pillBg: '#D97706',
        text: '#D97706',
        label: isEn ? 'DRAW' : 'BERABER',
      };
    }
    return {
      rowBg: 'rgba(220, 38, 38, 0.10)',
      pillBg: '#DC2626',
      text: '#DC2626',
      label: isEn ? 'LOSS' : 'MAĞLUP',
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${leagueName} ${isEn ? 'Standings' : 'Puan Durumu'}`}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CountryFlag code={countryCode} country={country} size="md" />
            <div className="min-w-0">
              <h2
                className="text-sm sm:text-base font-extrabold truncate flex items-center gap-1.5"
                style={{ color: 'var(--text-primary)' }}
              >
                <Trophy className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} aria-hidden="true" />
                <span className="truncate">
                  {country}: {leagueName} — {isEn ? 'Standings' : 'Puan Durumu'}
                </span>
              </h2>
              {data?.seasonLabel && (
                <div className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                  {data.seasonLabel}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border cursor-pointer shrink-0"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label={isEn ? 'Close' : 'Kapat'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Standings Control Bar */}
        {!loading && !error && activeGroup && (
          <div
            className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
            style={{
              backgroundColor:
                liveLeagueMatches.length > 0 ? 'rgba(220, 38, 38, 0.07)' : 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {liveLeagueMatches.length > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10.5px] font-extrabold shrink-0">
                    <Radio className="w-3 h-3 animate-live-pulse" aria-hidden="true" />
                    <span>{liveLeagueMatches.length} {isEn ? 'LIVE' : 'CANLI'}</span>
                  </span>
                  <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {isEn
                      ? 'Live scores are reflected in points and rankings.'
                      : 'Oynanan maçların puanları ve galip/mağlup durumları tabloda canlı gösteriliyor.'}
                  </span>
                </>
              ) : (
                <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  {isEn
                    ? 'No live matches right now — live point updates appear automatically during matches.'
                    : 'Şu anda bu ligde canlı maç yok — maçlar oynanırken puan ve galip/mağlup durumları canlı yansır.'}
                </span>
              )}
            </div>

            {liveLeagueMatches.length > 0 && (
              <div
                className="inline-flex items-center p-0.5 rounded-lg border shrink-0 text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowLiveTable(true)}
                  className="px-2.5 py-1 rounded-md cursor-pointer"
                  style={{
                    backgroundColor: showLiveTable ? 'var(--accent-brand)' : 'transparent',
                    color: showLiveTable ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {isEn ? 'Live Table' : 'Canlı Tablo'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLiveTable(false)}
                  className="px-2.5 py-1 rounded-md cursor-pointer"
                  style={{
                    backgroundColor: !showLiveTable ? 'var(--bg-elevated)' : 'transparent',
                    color: !showLiveTable ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {isEn ? 'Official' : 'Resmi'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Multi-group switcher */}
        {data && data.groups.length > 1 && (
          <div
            className="px-4 py-2 border-b flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {data.groups.map((g, i) => {
              const active = i === groupIdx;
              return (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setGroupIdx(i)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto pb-safe">
          {loading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-brand)' }} />
              <span>{isEn ? 'Loading standings...' : 'Puan durumu yükleniyor...'}</span>
            </div>
          ) : error || !activeGroup || displayRows.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'No Standings Table Found' : 'Puan Durumu Tablosu Bulunamadı'}
              </div>
              <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
                {error ??
                  (isEn
                    ? 'Knockout cup tournaments typically do not have a league standings table.'
                    : 'Eleme usulü oynanan kupa turnuvalarında puan durumu tablosu yer almayabilir.')}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead
                  className="sticky top-0 z-10 border-b text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <tr>
                    <th className="py-2.5 pl-3 pr-1.5 w-12 text-center">#</th>
                    <th className="py-2.5 px-2">{isEn ? 'Team' : 'Takım'}</th>
                    {isSoccer ? (
                      <>
                        <th className="py-2.5 px-1.5 text-center w-8" title={isEn ? 'Played' : 'Oynanan'}>O</th>
                        <th className="py-2.5 px-1.5 text-center w-8" title={isEn ? 'Won' : 'Galibiyet'}>G</th>
                        <th className="py-2.5 px-1.5 text-center w-8" title={isEn ? 'Draw' : 'Beraberlik'}>B</th>
                        <th className="py-2.5 px-1.5 text-center w-8" title={isEn ? 'Lost' : 'Mağlubiyet'}>M</th>
                        <th className="py-2.5 px-1.5 text-center w-9 hidden sm:table-cell" title={isEn ? 'Goals For' : 'Atılan Gol'}>AG</th>
                        <th className="py-2.5 px-1.5 text-center w-9 hidden sm:table-cell" title={isEn ? 'Goals Against' : 'Yenen Gol'}>YG</th>
                        <th className="py-2.5 px-1.5 text-center w-10" title={isEn ? 'Goal Diff' : 'Averaj'}>AV</th>
                        <th className="py-2.5 pl-1.5 pr-3 text-right w-16" style={{ color: 'var(--text-primary)' }} title={isEn ? 'Points' : 'Puan'}>P</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2.5 px-2 text-center w-10">G</th>
                        <th className="py-2.5 px-2 text-center w-10">M</th>
                        <th className="py-2.5 px-2 text-center w-14">{isEn ? 'Win%' : 'Oran'}</th>
                        <th className="py-2.5 pl-2 pr-3 text-center w-12">AV</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y font-mono-tabular" style={{ borderColor: 'var(--border-hairline)' }}>
                  {displayRows.map((row) => {
                    const live = row.liveDelta;
                    const oStyle = live ? getOutcomeStyle(live.outcome) : null;
                    return (
                      <tr
                        key={row.teamId}
                        className="transition-colors"
                        style={{
                          backgroundColor:
                            showLiveTable && oStyle ? oStyle.rowBg : undefined,
                        }}
                      >
                        <td className="py-2.5 pl-2 pr-1 text-center relative">
                          {row.noteColor && (
                            <span
                              className="absolute left-0 top-1 bottom-1 w-1 rounded-r"
                              style={{ backgroundColor: row.noteColor }}
                              aria-hidden="true"
                            />
                          )}
                          <div className="inline-flex items-center gap-0.5 justify-center">
                            <span className="font-extrabold" style={{ color: 'var(--text-primary)' }}>
                              {row.rank}
                            </span>
                            {showLiveTable && row.rankDelta > 0 && (
                              <span
                                className="inline-flex items-center text-[9.5px] font-extrabold text-emerald-600 dark:text-emerald-400"
                                title={`+${row.rankDelta}`}
                              >
                                <ArrowUp className="w-2.5 h-2.5" aria-hidden="true" />
                              </span>
                            )}
                            {showLiveTable && row.rankDelta < 0 && (
                              <span
                                className="inline-flex items-center text-[9.5px] font-extrabold text-red-500"
                                title={`${row.rankDelta}`}
                              >
                                <ArrowDown className="w-2.5 h-2.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-sans">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamColorBadge
                                primaryColor={row.primaryColor}
                                secondaryColor={row.secondaryColor}
                                abbreviation={row.abbreviation}
                                name={row.teamName}
                                logo={row.logo}
                                size="sm"
                              />
                              <span
                                className="font-bold truncate max-w-[130px] sm:max-w-[230px]"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {row.teamName}
                              </span>
                              {live && oStyle && (
                                <span
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-extrabold text-white shrink-0"
                                  style={{ backgroundColor: oStyle.pillBg }}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-pulse" aria-hidden="true" />
                                  <span>{oStyle.label}</span>
                                </span>
                              )}
                            </div>
                            {live && oStyle && (
                              <div
                                className="text-[10.5px] font-mono-tabular font-semibold pl-7 truncate"
                                style={{ color: oStyle.text }}
                              >
                                {live.clockText} · {live.scoreText} ({live.opponentName})
                              </div>
                            )}
                          </div>
                        </td>
                        {isSoccer ? (
                          <>
                            <td className="py-2.5 px-1.5 text-center" style={{ color: 'var(--text-secondary)' }}>
                              {row.played}
                            </td>
                            <td
                              className="py-2.5 px-1.5 text-center font-semibold"
                              style={{
                                color:
                                  showLiveTable && live?.outcome === 'win'
                                    ? '#16A34A'
                                    : '#16A34A',
                                fontWeight: showLiveTable && live?.outcome === 'win' ? 800 : undefined,
                              }}
                            >
                              {row.wins}
                            </td>
                            <td
                              className="py-2.5 px-1.5 text-center"
                              style={{
                                color:
                                  showLiveTable && live?.outcome === 'draw'
                                    ? '#D97706'
                                    : 'var(--text-secondary)',
                                fontWeight: showLiveTable && live?.outcome === 'draw' ? 800 : undefined,
                              }}
                            >
                              {row.draws}
                            </td>
                            <td
                              className="py-2.5 px-1.5 text-center"
                              style={{
                                color: '#DC2626',
                                fontWeight: showLiveTable && live?.outcome === 'loss' ? 800 : undefined,
                              }}
                            >
                              {row.losses}
                            </td>
                            <td className="py-2.5 px-1.5 text-center hidden sm:table-cell" style={{ color: 'var(--text-muted)' }}>
                              {row.goalsFor}
                            </td>
                            <td className="py-2.5 px-1.5 text-center hidden sm:table-cell" style={{ color: 'var(--text-muted)' }}>
                              {row.goalsAgainst}
                            </td>
                            <td
                              className="py-2.5 px-1.5 text-center"
                              style={{
                                color:
                                  row.goalDiff > 0
                                    ? '#16A34A'
                                    : row.goalDiff < 0
                                      ? '#DC2626'
                                      : 'var(--text-muted)',
                              }}
                            >
                              {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                            </td>
                            <td className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap">
                              <span
                                className="font-extrabold text-[13px]"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {row.points}
                              </span>
                              {live && oStyle && (
                                <span
                                  className="ml-1 inline-flex items-center px-1 py-0.5 rounded text-[9.5px] font-extrabold text-white align-middle"
                                  style={{ backgroundColor: oStyle.pillBg }}
                                  title={
                                    isEn
                                      ? `Live points from current match`
                                      : `Canlı maçtan anlık puan değişimi`
                                  }
                                >
                                  +{live.pointsAdded}
                                </span>
                              )}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2.5 px-2 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                              {row.wins}
                            </td>
                            <td className="py-2.5 px-2 text-center text-red-500">
                              {row.losses}
                            </td>
                            <td className="py-2.5 px-2 text-center" style={{ color: 'var(--text-primary)' }}>
                              {row.winPct !== undefined ? `%${row.winPct.toFixed(1)}` : '-'}
                            </td>
                            <td
                              className="py-2.5 pl-2 pr-3 text-center"
                              style={{
                                color:
                                  row.goalDiff > 0
                                    ? '#16A34A'
                                    : row.goalDiff < 0
                                      ? '#DC2626'
                                      : 'var(--text-muted)',
                              }}
                            >
                              {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Live Outcome & Zone Legends */}
              <div
                className="px-4 py-3 border-t flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {liveLeagueMatches.length > 0 && (
                  <>
                    <div className="inline-flex items-center gap-1.5 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" aria-hidden="true" />
                      <span>{isEn ? 'Winning (+3)' : 'Galip (+3)'}</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 shrink-0" aria-hidden="true" />
                      <span>{isEn ? 'Drawing (+1)' : 'Beraber (+1)'}</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-xs bg-red-600 shrink-0" aria-hidden="true" />
                      <span>{isEn ? 'Losing (+0)' : 'Mağlup (+0)'}</span>
                    </div>
                  </>
                )}
                {legendItems.map(([label, color]) => (
                  <div key={label} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
