import type { BallSimulationState, Lang, TeamInfo } from '../types/match';

interface MatchSimulationProps {
  sim: BallSimulationState;
  home: TeamInfo;
  away: TeamInfo;
  lang: Lang;
  isLive: boolean;
}

export function MatchSimulation({ sim, home, away, lang, isLive }: MatchSimulationProps) {
  const label = lang === 'en' ? sim.labelEn : sim.labelTr;
  const detail = lang === 'en' ? sim.detailEn : sim.detailTr;

  const isDanger = sim.zone === 'goal_position' || sim.zone === 'dangerous';
  const isGoal = sim.zone === 'goal';
  const isAttack = sim.zone === 'attack';

  const activeColor =
    sim.attackingSide === 'home'
      ? home.primaryColor
      : sim.attackingSide === 'away'
        ? away.primaryColor
        : '#16A34A';

  const badgeBg = isGoal
    ? '#16A34A'
    : sim.zone === 'goal_position'
      ? '#DC2626'
      : isDanger
        ? '#EA580C'
        : isAttack
          ? activeColor
          : '#334155';

  // Convert 0..100 coordinates to SVG 600x320 pitch coords
  const cx = 24 + (sim.ballX / 100) * 552;
  const cy = 20 + (sim.ballY / 100) * 280;

  // Determine zone highlight x & width
  let zoneX = 24;
  let zoneW = 0;
  let zoneFill = 'rgba(22,163,74,0.18)';

  if (sim.zone === 'safe') {
    zoneX = sim.attackingSide === 'away' ? 410 : 24;
    zoneW = 166;
    zoneFill = 'rgba(34,197,94,0.20)';
  } else if (sim.zone === 'midfield') {
    zoneX = 210;
    zoneW = 180;
    zoneFill = 'rgba(148,163,184,0.20)';
  } else if (sim.zone === 'attack') {
    zoneX = sim.attackingSide === 'home' ? 300 : 24;
    zoneW = 276;
    zoneFill = `${activeColor}33`;
  } else if (sim.zone === 'dangerous' || sim.zone === 'goal_position' || sim.zone === 'goal') {
    zoneX = sim.attackingSide === 'home' ? 430 : 24;
    zoneW = 146;
    zoneFill = isGoal ? 'rgba(34,197,94,0.42)' : 'rgba(239,68,68,0.34)';
  }

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: sim.zone === 'goal_position' ? 'rgba(239,68,68,0.85)' : 'var(--border-hairline)',
      }}
    >
      {/* Top Status Banner */}
      <div
        className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs ${
          sim.zone === 'goal_position' ? 'animate-goal-flash' : ''
        }`}
        style={
          sim.zone === 'goal_position'
            ? undefined
            : {
                backgroundColor: badgeBg,
                color: '#FFFFFF',
              }
        }
      >
        <div className="flex items-center gap-2 min-w-0">
          {isLive && (
            <span
              className={`w-2.5 h-2.5 rounded-full bg-white shrink-0 ${
                sim.zone === 'goal_position' ? 'animate-goal-light' : 'animate-live-pulse'
              }`}
              aria-hidden="true"
            />
          )}
          <span className="font-extrabold tracking-wide whitespace-nowrap">{label}</span>
          <span className="opacity-90 truncate hidden sm:inline">· {detail}</span>
        </div>

        <span className="font-mono-tabular font-bold shrink-0 opacity-95">
          {sim.attackingSide === 'home'
            ? home.abbreviation
            : sim.attackingSide === 'away'
              ? away.abbreviation
              : '—'}
        </span>
      </div>

      {/* 2D SVG Pitch */}
      <div className="p-2.5 sm:p-3">
        <div className="relative w-full aspect-[15/8] rounded-lg overflow-hidden border border-emerald-950/50 bg-[#14532d]">
          <svg
            viewBox="0 0 600 320"
            className="w-full h-full block"
            role="img"
            aria-label={`${label}: ${detail}`}
          >
            {/* Alternating grass stripes */}
            <rect x="0" y="0" width="600" height="320" fill="#156035" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) =>
              i % 2 === 0 ? (
                <rect
                  key={i}
                  x={i * 60}
                  y="0"
                  width="60"
                  height="320"
                  fill="rgba(255,255,255,0.035)"
                />
              ) : null
            )}

            {/* Highlighted active zone */}
            {zoneW > 0 && (
              <rect
                x={zoneX}
                y="20"
                width={zoneW}
                height="280"
                fill={zoneFill}
                className="transition-all duration-700"
              />
            )}

            {/* Pitch boundary & markings */}
            <g fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="2">
              <rect x="24" y="20" width="552" height="280" rx="2" />
              {/* Halfway line */}
              <line x1="300" y1="20" x2="300" y2="300" />
              {/* Center circle */}
              <circle cx="300" cy="160" r="44" />
              <circle cx="300" cy="160" r="3" fill="rgba(255,255,255,0.8)" />

              {/* Left penalty box */}
              <rect x="24" y="76" width="88" height="168" />
              <rect x="24" y="114" width="32" height="92" />
              <circle cx="84" cy="160" r="2.5" fill="rgba(255,255,255,0.8)" />
              <path d="M 112 126 A 40 40 0 0 1 112 194" />
              {/* Left goal */}
              <rect x="14" y="136" width="10" height="48" strokeWidth="2.5" />

              {/* Right penalty box */}
              <rect x="488" y="76" width="88" height="168" />
              <rect x="544" y="114" width="32" height="92" />
              <circle cx="516" cy="160" r="2.5" fill="rgba(255,255,255,0.8)" />
              <path d="M 488 126 A 40 40 0 0 0 488 194" />
              {/* Right goal */}
              <rect x="576" y="136" width="10" height="48" strokeWidth="2.5" />
            </g>

            {/* Zone labels subtly along bottom inside pitch */}
            <g
              fill="rgba(255,255,255,0.62)"
              fontSize="11"
              fontWeight="700"
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              <text x="108" y="290">
                {lang === 'en' ? 'HOME BOX' : 'EV BÖLGESİ'}
              </text>
              <text x="300" y="290">
                {lang === 'en' ? 'MIDFIELD' : 'ORTA SAHA'}
              </text>
              <text x="492" y="290">
                {lang === 'en' ? 'AWAY BOX' : 'DEP BÖLGESİ'}
              </text>
            </g>

            {/* Attacking direction arrow */}
            {sim.attackingSide !== 'neutral' && isLive && (
              <g
                opacity="0.88"
                className="transition-all duration-700"
                transform={
                  sim.attackingSide === 'home'
                    ? `translate(${Math.min(520, cx + 18)}, ${cy})`
                    : `translate(${Math.max(80, cx - 18)}, ${cy}) rotate(180)`
                }
              >
                <path
                  d="M 0 -10 L 16 0 L 0 10 L 4 0 Z"
                  fill={activeColor}
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
              </g>
            )}

            {/* Animated Ball + Outer Pulse Ring */}
            <g
              style={{
                transform: `translate(${cx}px, ${cy}px)`,
                transition: 'transform 750ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {isLive && (
                <circle
                  cx="0"
                  cy="0"
                  r={isDanger ? '20' : '15'}
                  fill="none"
                  stroke={isDanger ? '#EF4444' : '#FFFFFF'}
                  strokeWidth="2.5"
                  opacity="0.8"
                  className={sim.zone === 'goal_position' ? 'animate-goal-light' : 'animate-live-pulse'}
                />
              )}
              <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
              <circle cx="0" cy="0" r="3" fill="#0F172A" />
            </g>
          </svg>
        </div>

        {/* Mobile detail caption + Possession Split */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold sm:hidden" style={{ color: 'var(--text-primary)' }}>
            {detail}
          </span>
          <div className="flex items-center gap-2 ml-auto font-mono-tabular">
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
              {home.abbreviation} %{sim.possessionHome}
            </span>
            <div className="w-24 h-1.5 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              <div style={{ width: `${sim.possessionHome}%`, backgroundColor: home.primaryColor }} />
              <div style={{ width: `${100 - sim.possessionHome}%`, backgroundColor: away.primaryColor }} />
            </div>
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
              %{100 - sim.possessionHome} {away.abbreviation}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
