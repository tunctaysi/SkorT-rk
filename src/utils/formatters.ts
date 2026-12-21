import type { MatchSummaryCard, SportKey, ThemeId } from '../types/match';

export interface ClockAnchor {
  baseSec: number;
  anchorMs: number;
  period: number;
  isHalftime: boolean;
  isStoppage: boolean;
  regMin?: number;
  addedBaseSec?: number;
}

export const SPORT_OPTIONS: Array<{ key: SportKey; label: string }> = [
  { key: 'soccer', label: 'Futbol' },
  { key: 'basketball', label: 'Basketbol' },
  { key: 'football', label: 'NFL' },
  { key: 'hockey', label: 'Hokey' },
  { key: 'baseball', label: 'Beyzbol' },
];

export const THEME_OPTIONS: Array<{
  id: ThemeId;
  label: string;
  swatchBg: string;
  swatchSurface: string;
  swatchAccent: string;
}> = [
  { id: 'light', label: 'Aydınlık', swatchBg: '#F3F4F6', swatchSurface: '#FFFFFF', swatchAccent: '#DC2626' },
  { id: 'dark', label: 'Koyu', swatchBg: '#0D1117', swatchSurface: '#161B22', swatchAccent: '#EF4444' },
  { id: 'oled', label: 'OLED Siyah', swatchBg: '#000000', swatchSurface: '#0B0B0D', swatchAccent: '#FF3B3B' },
  { id: 'ocean', label: 'Gece Mavisi', swatchBg: '#0A1426', swatchSurface: '#111F38', swatchAccent: '#F43F5E' },
];

export function formatOdd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '-';
  return val.toFixed(2);
}

export function getContrastText(hexColor: string): string {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.45 ? '#0F172A' : '#FFFFFF';
}

export function formatDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function shiftDate(dateStr: string, deltaDays: number): string {
  const y = parseInt(dateStr.slice(0, 4), 10);
  const m = parseInt(dateStr.slice(4, 6), 10) - 1;
  const d = parseInt(dateStr.slice(6, 8), 10);
  const dt = new Date(y, m, d);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateParam(dt);
}

export function formatDateLabel(dateStr: string): string {
  const today = formatDateParam(new Date());
  const yesterday = shiftDate(today, -1);
  const tomorrow = shiftDate(today, 1);

  if (dateStr === today) return 'Bugün';
  if (dateStr === yesterday) return 'Dün';
  if (dateStr === tomorrow) return 'Yarın';

  const y = parseInt(dateStr.slice(0, 4), 10);
  const m = parseInt(dateStr.slice(4, 6), 10) - 1;
  const d = parseInt(dateStr.slice(6, 8), 10);
  const dt = new Date(y, m, d);
  return dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });
}

export function formatKickoffTime(isoDate: string): string {
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '--:--';
  return dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateInputValue(dateStr: string): string {
  return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
}

export function parseDateInputValue(inputVal: string): string {
  return inputVal.replaceAll('-', '');
}

/**
 * Updates persistent monotonic clock anchors so live seconds NEVER rewind or jump back
 * when background auto-refresh returns the same minute mark (e.g. "21'").
 */
export function updateClockAnchor(
  anchors: Map<string, ClockAnchor>,
  match: MatchSummaryCard,
  nowMs: number
): ClockAnchor {
  const existing = anchors.get(match.id);
  const isSoccer = match.sport === 'soccer';

  // Parse stoppage format like "90+2'"
  let regMin: number | undefined;
  let addedBaseSec: number | undefined;
  if (match.displayClock.includes('+')) {
    const plusMatch = match.displayClock.match(/(\d+)\+(\d+)/);
    if (plusMatch) {
      regMin = parseInt(plusMatch[1], 10);
      addedBaseSec = parseInt(plusMatch[2], 10) * 60;
    }
  }

  if (!existing || match.isHalftime || match.state !== 'in' || existing.period !== match.period) {
    const fresh: ClockAnchor = {
      baseSec: Math.max(0, match.rawClockSeconds),
      anchorMs: nowMs,
      period: match.period,
      isHalftime: match.isHalftime,
      isStoppage: match.isStoppage,
      regMin,
      addedBaseSec,
    };
    anchors.set(match.id, fresh);
    return fresh;
  }

  const elapsed = Math.max(0, Math.floor((nowMs - existing.anchorMs) / 1000));
  const currentPredicted = isSoccer
    ? existing.baseSec + elapsed
    : Math.max(0, existing.baseSec - elapsed);

  // Stoppage transition
  if (regMin !== undefined && !existing.isStoppage) {
    const fresh: ClockAnchor = {
      baseSec: Math.max(0, match.rawClockSeconds),
      anchorMs: nowMs,
      period: match.period,
      isHalftime: false,
      isStoppage: true,
      regMin,
      addedBaseSec,
    };
    anchors.set(match.id, fresh);
    return fresh;
  }

  if (isSoccer) {
    // Only snap anchor forward if upstream minute is ahead of our ticking clock
    // Never rewind seconds back to :00 when upstream still reports the same minute!
    const upstreamMin = Math.floor(match.rawClockSeconds / 60);
    const predictedMin = Math.floor(currentPredicted / 60);
    if (upstreamMin > predictedMin + 1 || (upstreamMin > predictedMin && match.rawClockSeconds > currentPredicted + 8)) {
      const updated: ClockAnchor = {
        ...existing,
        baseSec: match.rawClockSeconds,
        anchorMs: nowMs,
        regMin,
        addedBaseSec: addedBaseSec ?? existing.addedBaseSec,
      };
      anchors.set(match.id, updated);
      return updated;
    }
    return existing;
  }

  // Countdown sports (basketball, NFL, hockey): trust upstream only when drift > 12s
  if (Math.abs(match.rawClockSeconds - currentPredicted) > 12) {
    const updated: ClockAnchor = {
      ...existing,
      baseSec: Math.max(0, match.rawClockSeconds),
      anchorMs: nowMs,
    };
    anchors.set(match.id, updated);
    return updated;
  }

  return existing;
}

/**
 * Returns a smooth, monotonic ticking clock string with SECONDS for every live match.
 */
export function getLiveClockDisplay(
  match: MatchSummaryCard,
  nowMs: number,
  anchor?: ClockAnchor
): {
  clockText: string;
  periodLabel: string;
} {
  if (match.state === 'pre') {
    return {
      clockText: formatKickoffTime(match.startTime),
      periodLabel: '',
    };
  }

  if (match.state === 'post') {
    const low = match.shortDetail.toLowerCase();
    if (low.includes('pen')) return { clockText: 'PEN', periodLabel: 'MS' };
    if (low.includes('aet') || low.includes('ot')) return { clockText: 'UZT', periodLabel: 'MS' };
    return { clockText: 'MS', periodLabel: '' };
  }

  if (match.isHalftime) {
    return { clockText: 'İY', periodLabel: 'Devre Arası' };
  }

  const baseSec = anchor ? anchor.baseSec : Math.max(0, match.rawClockSeconds);
  const anchorMs = anchor ? anchor.anchorMs : match.clockFetchedAt;
  const elapsed = Math.max(0, Math.floor((nowMs - anchorMs) / 1000));

  if (match.sport === 'soccer') {
    if (anchor?.isStoppage && anchor.regMin !== undefined) {
      const addedTotal = (anchor.addedBaseSec ?? 0) + elapsed;
      const addedMin = Math.floor(addedTotal / 60);
      const addedSec = addedTotal % 60;
      return {
        clockText: `${anchor.regMin}+${addedMin}:${String(addedSec).padStart(2, '0')}`,
        periodLabel: match.period === 1 ? '1. Yarı' : '2. Yarı',
      };
    }

    const totalSec = baseSec + elapsed;
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const periodLabel =
      match.period === 1 ? '1. Yarı' : match.period === 2 ? '2. Yarı' : match.period >= 3 ? 'Uzatma' : '';
    return {
      clockText: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
      periodLabel,
    };
  }

  if (match.sport === 'baseball') {
    return {
      clockText: match.displayClock || `${match.period}. İnning`,
      periodLabel: match.period > 0 ? `${match.period}. Devre` : '',
    };
  }

  const remain = Math.max(0, baseSec - elapsed);
  const mins = Math.floor(remain / 60);
  const secs = remain % 60;
  const pPrefix = match.sport === 'hockey' ? 'P' : 'Ç';
  return {
    clockText: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    periodLabel: match.period > 0 ? `${match.period}. ${pPrefix}` : '',
  };
}

export function getCountryBadge(countryCode: string): string {
  const map: Record<string, string> = {
    TR: 'TR',
    EU: 'UEFA',
    WW: 'FIFA',
    GB: 'ENG',
    ES: 'ESP',
    IT: 'ITA',
    DE: 'GER',
    FR: 'FRA',
    NL: 'NED',
    PT: 'POR',
    BE: 'BEL',
    SC: 'SCO',
    AT: 'AUT',
    CH: 'SUI',
    GR: 'GRE',
    RU: 'RUS',
    DK: 'DEN',
    NO: 'NOR',
    SE: 'SWE',
    CZ: 'CZE',
    RO: 'ROU',
    SA: 'KSA',
    NA: 'CON',
    BR: 'BRA',
    AR: 'ARG',
    MX: 'MEX',
    US: 'USA',
    CO: 'COL',
    CL: 'CHI',
    UY: 'URU',
    JP: 'JPN',
    AU: 'AUS',
    CN: 'CHN',
    AF: 'CAF',
    CA: 'NHL',
  };
  return map[countryCode] ?? countryCode;
}
