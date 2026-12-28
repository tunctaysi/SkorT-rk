import { Star, ChevronRight, AlertTriangle, Flag, Target, Crosshair } from 'lucide-react';
import type { Lang, MatchSummaryCard } from '../types/match';
import { formatOdd, getLiveClockDisplay, type ClockAnchor } from '../utils/formatters';
import { UI_TEXT } from '../utils/i18n';
import { TeamColorBadge } from './TeamColorBadge';

interface MatchRowProps {
  match: MatchSummaryCard;
  nowMs: number;
  clockAnchor?: ClockAnchor;
  lang: Lang;
  isFavorite: boolean;
  showDangerAlerts: boolean;
  showBettingBulletin?: boolean;
  onToggleFavorite: (matchId: string) => void;
  onSelectMatch: (match: MatchSummaryCard) => void;
}

export function MatchRow({
  match,
  nowMs,
  clockAnchor,
  lang,
  isFavorite,
  showDangerAlerts,
  showBettingBulletin = true,
  onToggleFavorite,
  onSelectMatch,
}: MatchRowProps) {
  const t = UI_TEXT[lang];
  const { clockText, periodLabel } = getLiveClockDisplay(match, nowMs, clockAnchor);
  const isLive = match.state === 'in';
  const isGoalFlashing = Boolean(isLive && match.goalFlashUntil && match.goalFlashUntil > nowMs);
  const isGoalPosition =
    showDangerAlerts &&
    isLive &&
    !match.isHalftime &&
    match.dangerLevel === 'goal_position' &&
    !isGoalFlashing;
  const isPressure =
    showDangerAlerts &&
    isLive &&
    !match.isHalftime &&
    match.dangerLevel === 'pressure' &&
    !isGoalPosition &&
    !isGoalFlashing;

  const odds = match.odds;
  const winProb = match.winProb;
  const qs = match.quickStats;
  const topTip = match.tips?.[0];
  const totalHomeCards = (qs?.homeYellow ?? 0) + (qs?.homeRed ?? 0);
  const totalAwayCards = (qs?.awayYellow ?? 0) + (qs?.awayRed ?? 0);
  const homeRedCount = Math.max(match.home.redCards ?? 0, qs?.homeRed ?? 0);
  const awayRedCount = Math.max(match.away.redCards ?? 0, qs?.awayRed ?? 0);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelectMatch(match)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectMatch(match);
        }
      }}
      className={`group relative transition-colors cursor-pointer border-b last:border-b-0 px-3 sm:px-4 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-500 ${
        isGoalFlashing
          ? 'animate-goal-scored'
          : isGoalPosition
            ? 'animate-goal-row'
            : ''
      }`}
      style={{
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Top inline flashing banner when GOL POZİSYONU ! or GOL ! */}
      {(isGoalPosition || isGoalFlashing) && (
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-3 h-3 rounded-full shrink-0 ${
                isGoalFlashing
                  ? 'bg-emerald-500 animate-live-pulse'
                  : 'bg-red-600 animate-goal-light'
              }`}
              aria-hidden="true"
            />
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-extrabold tracking-wide whitespace-nowrap ${
                isGoalFlashing ? 'bg-emerald-600 text-white' : 'animate-goal-flash'
              }`}
            >
              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
              {isGoalFlashing ? t.goal : t.goalPosition}
            </span>
            {match.dangerReason && (
              <span
                className="text-xs font-semibold truncate"
                style={{ color: isGoalFlashing ? 'var(--success-text)' : 'var(--live-text)' }}
              >
                {match.dangerReason}
              </span>
            )}
          </div>

          <span
            className="font-mono-tabular text-[11px] font-bold shrink-0"
            style={{ color: isGoalFlashing ? 'var(--success-text)' : 'var(--live-text)' }}
          >
            {clockText}
          </span>
        </div>
      )}

      {/* Main scoreboard row: stacked header on phone, horizontal on sm+ */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3.5">
        {/* Mobile top line: star + live clock + period */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(match.id);
              }}
              aria-label={isFavorite ? 'Favoriden çıkar' : 'Favoriye ekle'}
              className="p-1 -m-1 rounded-md shrink-0 cursor-pointer"
            >
              <Star
                className="w-4 h-4 transition-transform active:scale-90"
                style={{ color: isFavorite ? 'var(--fav-color)' : 'var(--text-muted)' }}
                fill={isFavorite ? 'var(--fav-color)' : 'none'}
              />
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              {isLive && !match.isHalftime && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0 animate-live-pulse"
                  style={{ backgroundColor: 'var(--accent-brand)' }}
                  aria-hidden="true"
                />
              )}
              <span
                className="font-mono-tabular text-[12.5px] font-bold whitespace-nowrap"
                style={{
                  color: isLive
                    ? 'var(--live-text)'
                    : match.state === 'post'
                      ? 'var(--text-muted)'
                      : 'var(--text-secondary)',
                }}
              >
                {clockText}
              </span>
              {periodLabel && (
                <span
                  className="text-[10.5px] font-medium truncate"
                  style={{ color: 'var(--text-muted)' }}
                >
                  · {periodLabel}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isPressure && (
              <span className="text-[10px] font-semibold truncate max-w-[120px]" style={{ color: 'var(--fav-color)' }}>
                {match.dangerReason ?? 'Baskı'}
              </span>
            )}
            <ChevronRight className="w-3.5 h-3.5 opacity-40" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
          </div>
        </div>

        {/* Desktop favorite star */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(match.id);
          }}
          aria-label={isFavorite ? 'Favoriden çıkar' : 'Favoriye ekle'}
          className="hidden sm:inline-flex p-1.5 -m-1 rounded-md shrink-0 cursor-pointer hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <Star
            className="w-4 h-4 transition-transform active:scale-90"
            style={{ color: isFavorite ? 'var(--fav-color)' : 'var(--text-muted)' }}
            fill={isFavorite ? 'var(--fav-color)' : 'none'}
          />
        </button>

        {/* Desktop Smooth Monotonic Live Clock with SECONDS */}
        <div className="hidden sm:flex w-[92px] shrink-0 flex-col justify-center">
          <div className="flex items-center gap-1.5">
            {isLive && !match.isHalftime && (
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0 animate-live-pulse"
                style={{ backgroundColor: 'var(--accent-brand)' }}
                aria-hidden="true"
              />
            )}
            <span
              className="font-mono-tabular text-[13px] font-bold leading-tight whitespace-nowrap"
              style={{
                color: isLive
                  ? 'var(--live-text)'
                  : match.state === 'post'
                    ? 'var(--text-muted)'
                    : 'var(--text-secondary)',
              }}
            >
              {clockText}
            </span>
          </div>
          {periodLabel && (
            <span
              className="text-[10px] font-medium leading-tight mt-0.5 truncate"
              style={{ color: 'var(--text-muted)' }}
            >
              {periodLabel}
            </span>
          )}
          {isPressure && (
            <span
              className="text-[10px] font-semibold leading-tight mt-0.5 truncate"
              style={{ color: 'var(--fav-color)' }}
            >
              {match.dangerReason ?? 'Baskı'}
            </span>
          )}
        </div>

        {/* Teams & Scores */}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <TeamColorBadge
                primaryColor={match.home.primaryColor}
                secondaryColor={match.home.secondaryColor}
                abbreviation={match.home.abbreviation}
                name={match.home.name}
                logo={match.home.logo}
                size="sm"
              />
              <span
                className={`text-[14px] truncate ${
                  match.home.winner || (isGoalFlashing && match.scoringSide === 'home')
                    ? 'font-bold'
                    : 'font-medium'
                }`}
                style={{
                  color:
                    isGoalFlashing && match.scoringSide === 'home'
                      ? 'var(--success-text)'
                      : 'var(--text-primary)',
                }}
              >
                {match.home.name}
              </span>
              {homeRedCount > 0 && (
                <span
                  className="inline-flex items-center justify-center min-w-[15px] h-[19px] px-0.5 rounded-[2px] bg-red-600 text-white text-[10px] font-mono-tabular font-extrabold leading-none shrink-0 shadow-xs"
                  title={`${homeRedCount} kırmızı kart`}
                  aria-label={`${homeRedCount} kırmızı kart`}
                >
                  {homeRedCount}
                </span>
              )}
            </div>

            <span
              className="font-display text-xl sm:text-[22px] font-extrabold tabular-nums w-8 text-right shrink-0 leading-none"
              style={{
                color: isLive
                  ? 'var(--live-text)'
                  : match.home.winner
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              {match.state === 'pre' ? '-' : match.home.score || '0'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <TeamColorBadge
                primaryColor={match.away.primaryColor}
                secondaryColor={match.away.secondaryColor}
                abbreviation={match.away.abbreviation}
                name={match.away.name}
                logo={match.away.logo}
                size="sm"
              />
              <span
                className={`text-[14px] truncate ${
                  match.away.winner || (isGoalFlashing && match.scoringSide === 'away')
                    ? 'font-bold'
                    : 'font-medium'
                }`}
                style={{
                  color:
                    isGoalFlashing && match.scoringSide === 'away'
                      ? 'var(--success-text)'
                      : 'var(--text-primary)',
                }}
              >
                {match.away.name}
              </span>
              {awayRedCount > 0 && (
                <span
                  className="inline-flex items-center justify-center min-w-[15px] h-[19px] px-0.5 rounded-[2px] bg-red-600 text-white text-[10px] font-mono-tabular font-extrabold leading-none shrink-0 shadow-xs"
                  title={`${awayRedCount} kırmızı kart`}
                  aria-label={`${awayRedCount} kırmızı kart`}
                >
                  {awayRedCount}
                </span>
              )}
            </div>

            <span
              className="font-display text-xl sm:text-[22px] font-extrabold tabular-nums w-8 text-right shrink-0 leading-none"
              style={{
                color: isLive
                  ? 'var(--live-text)'
                  : match.away.winner
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              {match.state === 'pre' ? '-' : match.away.score || '0'}
            </span>
          </div>
        </div>

        <ChevronRight
          className="w-4 h-4 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all hidden sm:block"
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        />
      </div>

      {/* Prominent Key Stats Strip with Icons: Corners, Cards, Shots on Target, Total Shots */}
      {qs && match.sport === 'soccer' && match.state !== 'pre' && (
        <div
          className="mt-2 pt-2 border-t grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-tabular"
          style={{ borderColor: 'color-mix(in srgb, var(--border-hairline) 75%, transparent)' }}
        >
          <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <span className="inline-flex items-center gap-1 font-sans font-semibold min-w-0 truncate" style={{ color: 'var(--text-muted)' }}>
              <Flag className="w-3 h-3 shrink-0" style={{ color: 'var(--accent-brand)' }} aria-hidden="true" />
              <span className="truncate">{t.corners}</span>
            </span>
            <span className="font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
              {qs.homeCorners} - {qs.awayCorners}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <span className="inline-flex items-center gap-1 font-sans font-semibold min-w-0 truncate" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center -space-x-1 shrink-0" aria-hidden="true">
                <span className="w-2 h-3 rounded-[1px] bg-yellow-400 border border-black/15" />
                <span className="w-2 h-3 rounded-[1px] bg-red-600 border border-black/15" />
              </span>
              <span className="truncate">{t.cards}</span>
            </span>
            <span className="font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
              {totalHomeCards} - {totalAwayCards}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <span className="inline-flex items-center gap-1 font-sans font-semibold min-w-0 truncate" style={{ color: 'var(--text-muted)' }}>
              <Target className="w-3 h-3 shrink-0" style={{ color: '#16A34A' }} aria-hidden="true" />
              <span className="truncate">{t.shotsOnTarget}</span>
            </span>
            <span className="font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
              {qs.homeShotsOnTarget} - {qs.awayShotsOnTarget}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <span className="inline-flex items-center gap-1 font-sans font-semibold min-w-0 truncate" style={{ color: 'var(--text-muted)' }}>
              <Crosshair className="w-3 h-3 shrink-0" style={{ color: '#2563EB' }} aria-hidden="true" />
              <span className="truncate">{t.shots}</span>
            </span>
            <span className="font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
              {qs.homeTotalShots} - {qs.awayTotalShots}
            </span>
          </div>
        </div>
      )}

      {/* Bottom strip: Basic Odds + Tip + Win Probabilities % (hidden when betting bulletin is OFF) */}
      {showBettingBulletin && (
      <div
        className="mt-2 pt-2 border-t flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px]"
        style={{ borderColor: 'color-mix(in srgb, var(--border-hairline) 75%, transparent)' }}
      >
        {odds && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tabular">
            <span className="font-sans font-semibold" style={{ color: 'var(--text-muted)' }}>
              MS:
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              1 <strong style={{ color: 'var(--text-primary)' }}>{formatOdd(odds.ms1)}</strong>
            </span>
            {match.sport === 'soccer' && (
              <span style={{ color: 'var(--text-secondary)' }}>
                X <strong style={{ color: 'var(--text-primary)' }}>{formatOdd(odds.msX)}</strong>
              </span>
            )}
            <span style={{ color: 'var(--text-secondary)' }}>
              2 <strong style={{ color: 'var(--text-primary)' }}>{formatOdd(odds.ms2)}</strong>
            </span>

            {odds.totalLine !== null && odds.over !== null && odds.under !== null && (
              <>
                <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {odds.totalLine}Ü{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{formatOdd(odds.over)}</strong>
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {odds.totalLine}A{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{formatOdd(odds.under)}</strong>
                </span>
              </>
            )}

            {odds.bttsYes !== null && odds.bttsNo !== null && (
              <>
                <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  KG{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{formatOdd(odds.bttsYes)}</strong>
                  /{formatOdd(odds.bttsNo)}
                </span>
              </>
            )}

            {topTip && (
              <>
                <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                <span className="font-sans font-semibold" style={{ color: 'var(--success-text)' }}>
                  {t.tipPrefix}: {topTip.pick} (%{topTip.confidence})
                </span>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <div className="flex items-center gap-1.5 font-mono-tabular text-[10.5px]">
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              %{winProb.homePct}
            </span>
            {winProb.drawPct > 0 && (
              <span style={{ color: 'var(--text-muted)' }}>%{winProb.drawPct}</span>
            )}
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              %{winProb.awayPct}
            </span>
          </div>
          <div
            className="w-20 h-1.5 rounded-full overflow-hidden flex"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          >
            <div
              className="h-full"
              style={{
                width: `${winProb.homePct}%`,
                backgroundColor: match.home.primaryColor,
              }}
            />
            {winProb.drawPct > 0 && (
              <div
                className="h-full opacity-55"
                style={{
                  width: `${winProb.drawPct}%`,
                  backgroundColor: 'var(--text-muted)',
                }}
              />
            )}
            <div
              className="h-full"
              style={{
                width: `${winProb.awayPct}%`,
                backgroundColor: match.away.primaryColor,
              }}
            />
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
