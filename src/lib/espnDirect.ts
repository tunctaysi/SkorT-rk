import type {
  BallSimulationState,
  BettingOdds,
  BettingTip,
  DangerLevel,
  LeagueConfig,
  MatchEventItem,
  MatchSummaryCard,
  QuickStats,
  ScoreboardResponse,
  SportKey,
  TeamInfo,
  WinProbabilities,
} from '../types/match';

let apiBackendUnavailable = false;

export function isApiBackendUnavailable(): boolean {
  return apiBackendUnavailable;
}

export function markApiBackendUnavailable(): void {
  apiBackendUnavailable = true;
}

export function resetApiBackendUnavailable(): void {
  apiBackendUnavailable = false;
}

export function isJsonApiResponse(res: Response): boolean {
  if (!res.ok) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('application/json');
}

export const LEAGUES: Record<SportKey, LeagueConfig[]> = {
  soccer: [
    // Türkiye
    { sport: 'soccer', slug: 'tur.1', name: 'Süper Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 1 },
    { sport: 'soccer', slug: 'tur.2', name: 'TFF 1. Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 2 },
    { sport: 'soccer', slug: 'tur.cup', name: 'Ziraat Türkiye Kupası', country: 'Türkiye', countryCode: 'TR', region: 'Kupalar', isCup: true, priority: 1.5 },
    // Avrupa & Uluslararası Kupalar
    { sport: 'soccer', slug: 'uefa.champions', name: 'Şampiyonlar Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 3 },
    { sport: 'soccer', slug: 'uefa.europa', name: 'Avrupa Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 4 },
    { sport: 'soccer', slug: 'uefa.europa.conf', name: 'Konferans Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 5 },
    { sport: 'soccer', slug: 'uefa.super_cup', name: 'UEFA Süper Kupa', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 6 },
    { sport: 'soccer', slug: 'uefa.nations', name: 'Uluslar Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 7 },
    { sport: 'soccer', slug: 'uefa.euro', name: 'Avrupa Şampiyonası', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 8 },
    { sport: 'soccer', slug: 'fifa.world', name: 'Dünya Kupası', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 11 },
    { sport: 'soccer', slug: 'fifa.cwc', name: 'Kulüpler Dünya Kupası', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 13 },
    { sport: 'soccer', slug: 'fifa.friendly', name: 'Milli Hazırlık', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 14 },
    { sport: 'soccer', slug: 'club.friendly', name: 'Kulüp Hazırlık', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 15 },
    // Major Leagues
    { sport: 'soccer', slug: 'ger.1', name: 'Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 21 },
    { sport: 'soccer', slug: 'ger.2', name: '2. Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 22 },
    { sport: 'soccer', slug: 'ger.dfb_pokal', name: 'DFB-Pokal', country: 'Almanya', countryCode: 'DE', region: 'Kupalar', isCup: true, priority: 23 },
    { sport: 'soccer', slug: 'usa.1', name: 'MLS', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 25 },
    { sport: 'soccer', slug: 'arg.1', name: 'Liga Profesional', country: 'Arjantin', countryCode: 'AR', region: 'Amerika', priority: 31 },
    { sport: 'soccer', slug: 'aut.1', name: 'Bundesliga', country: 'Avusturya', countryCode: 'AT', region: 'Avrupa', priority: 38 },
    { sport: 'soccer', slug: 'bel.1', name: 'Pro League', country: 'Belçika', countryCode: 'BE', region: 'Avrupa', priority: 40 },
    { sport: 'soccer', slug: 'bra.1', name: 'Serie A', country: 'Brezilya', countryCode: 'BR', region: 'Amerika', priority: 42 },
    { sport: 'soccer', slug: 'den.1', name: 'Superliga', country: 'Danimarka', countryCode: 'DK', region: 'Avrupa', priority: 46 },
    { sport: 'soccer', slug: 'fra.1', name: 'Ligue 1', country: 'Fransa', countryCode: 'FR', region: 'Avrupa', priority: 52 },
    { sport: 'soccer', slug: 'fra.2', name: 'Ligue 2', country: 'Fransa', countryCode: 'FR', region: 'Avrupa', priority: 53 },
    { sport: 'soccer', slug: 'fra.coupe_de_france', name: 'Fransa Kupası', country: 'Fransa', countryCode: 'FR', region: 'Kupalar', isCup: true, priority: 55 },
    { sport: 'soccer', slug: 'ned.1', name: 'Eredivisie', country: 'Hollanda', countryCode: 'NL', region: 'Avrupa', priority: 65 },
    { sport: 'soccer', slug: 'ned.2', name: 'Eerste Divisie', country: 'Hollanda', countryCode: 'NL', region: 'Avrupa', priority: 66 },
    { sport: 'soccer', slug: 'eng.1', name: 'Premier League', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 69 },
    { sport: 'soccer', slug: 'eng.2', name: 'Championship', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 70 },
    { sport: 'soccer', slug: 'eng.3', name: 'League One', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 71 },
    { sport: 'soccer', slug: 'eng.4', name: 'League Two', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 72 },
    { sport: 'soccer', slug: 'eng.fa', name: 'FA Kupası', country: 'İngiltere', countryCode: 'EN', region: 'Kupalar', isCup: true, priority: 75 },
    { sport: 'soccer', slug: 'eng.league_cup', name: 'EFL Lig Kupası', country: 'İngiltere', countryCode: 'EN', region: 'Kupalar', isCup: true, priority: 76 },
    { sport: 'soccer', slug: 'sco.1', name: 'Premiership', country: 'İskoçya', countryCode: 'SC', region: 'Avrupa', priority: 79 },
    { sport: 'soccer', slug: 'esp.1', name: 'LaLiga', country: 'İspanya', countryCode: 'ES', region: 'Avrupa', priority: 85 },
    { sport: 'soccer', slug: 'esp.2', name: 'LaLiga 2', country: 'İspanya', countryCode: 'ES', region: 'Avrupa', priority: 86 },
    { sport: 'soccer', slug: 'esp.copa_del_rey', name: 'Copa del Rey', country: 'İspanya', countryCode: 'ES', region: 'Kupalar', isCup: true, priority: 88 },
    { sport: 'soccer', slug: 'swe.1', name: 'Allsvenskan', country: 'İsveç', countryCode: 'SE', region: 'Avrupa', priority: 91 },
    { sport: 'soccer', slug: 'sui.1', name: 'Süper Lig', country: 'İsviçre', countryCode: 'CH', region: 'Avrupa', priority: 93 },
    { sport: 'soccer', slug: 'ita.1', name: 'Serie A', country: 'İtalya', countryCode: 'IT', region: 'Avrupa', priority: 95 },
    { sport: 'soccer', slug: 'ita.2', name: 'Serie B', country: 'İtalya', countryCode: 'IT', region: 'Avrupa', priority: 96 },
    { sport: 'soccer', slug: 'ita.coppa_italia', name: 'Coppa Italia', country: 'İtalya', countryCode: 'IT', region: 'Kupalar', isCup: true, priority: 97 },
    { sport: 'soccer', slug: 'jpn.1', name: 'J1 League', country: 'Japonya', countryCode: 'JP', region: 'Dünya', priority: 99 },
    { sport: 'soccer', slug: 'mex.1', name: 'Liga MX', country: 'Meksika', countryCode: 'MX', region: 'Amerika', priority: 107 },
    { sport: 'soccer', slug: 'nor.1', name: 'Eliteserien', country: 'Norveç', countryCode: 'NO', region: 'Avrupa', priority: 111 },
    { sport: 'soccer', slug: 'por.1', name: 'Primeira Liga', country: 'Portekiz', countryCode: 'PT', region: 'Avrupa', priority: 115 },
    { sport: 'soccer', slug: 'por.taca.portugal', name: 'Portekiz Kupası', country: 'Portekiz', countryCode: 'PT', region: 'Kupalar', isCup: true, priority: 116 },
    { sport: 'soccer', slug: 'rou.1', name: 'Liga I', country: 'Romanya', countryCode: 'RO', region: 'Avrupa', priority: 117 },
    { sport: 'soccer', slug: 'rus.1', name: 'Premier Lig', country: 'Rusya', countryCode: 'RU', region: 'Avrupa', priority: 118 },
    { sport: 'soccer', slug: 'ksa.1', name: 'Pro Lig', country: 'Suudi Arabistan', countryCode: 'SA', region: 'Dünya', priority: 120 },
    { sport: 'soccer', slug: 'gre.1', name: 'Süper Lig', country: 'Yunanistan', countryCode: 'GR', region: 'Avrupa', priority: 125 },
  ],
  basketball: [
    { sport: 'basketball', slug: 'nba', name: 'NBA', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
    { sport: 'basketball', slug: 'wnba', name: 'WNBA', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 2 },
    { sport: 'basketball', slug: 'mens-college-basketball', name: 'NCAA Basketbol', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 3 },
  ],
  football: [
    { sport: 'football', slug: 'nfl', name: 'NFL', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
    { sport: 'football', slug: 'college-football', name: 'NCAA Futbol', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 2 },
  ],
  hockey: [
    { sport: 'hockey', slug: 'nhl', name: 'NHL', country: 'Kuzey Amerika', countryCode: 'CA', region: 'Amerika', priority: 1 },
  ],
  baseball: [
    { sport: 'baseball', slug: 'mlb', name: 'MLB', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
  ],
};

export const DEFAULT_LEAGUES: LeagueConfig[] = LEAGUES.soccer.slice(0, 18);

const LEAGUE_LOOKUP = new Map<string, LeagueConfig>();
for (const sp of Object.keys(LEAGUES) as SportKey[]) {
  for (const l of LEAGUES[sp]) {
    LEAGUE_LOOKUP.set(`${sp}:${l.slug}`, l);
  }
}

const FLAGSHIP_SOCCER_SLUGS = new Set([
  'tur.1',
  'tur.2',
  'tur.cup',
  'uefa.champions',
  'uefa.europa',
  'uefa.europa.conf',
  'eng.1',
  'esp.1',
  'ita.1',
  'ger.1',
  'fra.1',
]);

async function fetchJson(url: string, timeoutMs = 10000): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function fetchJsonWithRetry(url: string, timeoutMs = 10000): Promise<Record<string, unknown>> {
  try {
    return await fetchJson(url, timeoutMs);
  } catch {
    return await fetchJson(url, timeoutMs);
  }
}

function getTodayCompact(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function sanitizeHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length === 6) return `#${cleaned.toUpperCase()}`;
  if (cleaned.length === 3) {
    return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`.toUpperCase();
  }
  return fallback;
}

function americanToDecimal(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(/[^0-9.\-+]/g, ''));
  if (!Number.isFinite(num) || num === 0) return null;
  if (Math.abs(num) < 100) {
    return num > 1.01 && num < 100 ? Math.round(num * 100) / 100 : null;
  }
  const dec = num > 0 ? 1 + num / 100 : 1 + 100 / Math.abs(num);
  return Math.round(dec * 100) / 100;
}

function extractBettingOdds(compOddsArr: unknown, sport: SportKey): BettingOdds | null {
  if (!Array.isArray(compOddsArr) || compOddsArr.length === 0) return null;
  const firstValid = compOddsArr.find((item) => item !== null && typeof item === 'object');
  if (!firstValid) return null;
  const o = firstValid as Record<string, unknown>;
  const ml = (o.moneyline && typeof o.moneyline === 'object' ? o.moneyline : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const homeTeamOdds = (o.homeTeamOdds && typeof o.homeTeamOdds === 'object' ? o.homeTeamOdds : {}) as Record<string, unknown>;
  const awayTeamOdds = (o.awayTeamOdds && typeof o.awayTeamOdds === 'object' ? o.awayTeamOdds : {}) as Record<string, unknown>;
  const drawOddsObj = (o.drawOdds && typeof o.drawOdds === 'object' ? o.drawOdds : {}) as Record<string, unknown>;

  const ms1 =
    americanToDecimal(ml.home?.current?.odds) ??
    americanToDecimal(ml.home?.close?.odds) ??
    americanToDecimal(homeTeamOdds.moneyLine);
  const ms2 =
    americanToDecimal(ml.away?.current?.odds) ??
    americanToDecimal(ml.away?.close?.odds) ??
    americanToDecimal(awayTeamOdds.moneyLine);
  const msX =
    sport === 'soccer'
      ? americanToDecimal(ml.draw?.current?.odds) ??
        americanToDecimal(ml.draw?.close?.odds) ??
        americanToDecimal(drawOddsObj.moneyLine)
      : null;

  const totalObj = (o.total && typeof o.total === 'object' ? o.total : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const overLineRaw = totalObj.over?.current?.line ?? totalObj.over?.close?.line ?? o.overUnder;
  const parsedLine =
    typeof overLineRaw === 'number'
      ? overLineRaw
      : typeof overLineRaw === 'string'
        ? parseFloat(overLineRaw.replace(/[^0-9.]/g, ''))
        : null;
  const totalLine = parsedLine && Number.isFinite(parsedLine) ? parsedLine : null;
  const over =
    americanToDecimal(totalObj.over?.current?.odds) ??
    americanToDecimal(totalObj.over?.close?.odds) ??
    americanToDecimal(o.overOdds);
  const under =
    americanToDecimal(totalObj.under?.current?.odds) ??
    americanToDecimal(totalObj.under?.close?.odds) ??
    americanToDecimal(o.underOdds);

  let bttsYes: number | null = null;
  let bttsNo: number | null = null;
  if (sport === 'soccer' && over !== null && under !== null && totalLine !== null) {
    const overImp = 1 / over / (1 / over + 1 / under);
    const lineShift = totalLine <= 1.5 ? -0.18 : totalLine >= 3.5 ? 0.12 : 0;
    const yesProb = Math.min(0.76, Math.max(0.28, overImp * 0.92 + lineShift));
    const margin = 1.07;
    bttsYes = Math.round((margin / yesProb) * 100) / 100;
    bttsNo = Math.round((margin / (1 - yesProb)) * 100) / 100;
  }

  if (ms1 === null && ms2 === null && over === null) return null;
  return { ms1, msX, ms2, totalLine, over, under, bttsYes, bttsNo, hasLiveMarket: true };
}

function parseRecordWinRate(recordStr: string | undefined): number {
  if (!recordStr) return 0.5;
  const parts = recordStr.split('-').map((p) => parseInt(p, 10));
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return 0.5;
  const wins = parts[0];
  const draws = parts.length === 3 ? parts[1] : 0;
  const losses = parts.length === 3 ? parts[2] : parts[1];
  const total = wins + draws + losses;
  if (total === 0) return 0.5;
  return (wins + draws * 0.45) / total;
}

function computeWinProbabilities(params: {
  sport: SportKey;
  state: 'pre' | 'in' | 'post';
  homeScore: number | null;
  awayScore: number | null;
  rawClockSeconds: number;
  odds: BettingOdds | null;
  homeRecord?: string;
  awayRecord?: string;
}): WinProbabilities {
  const { sport, state, homeScore, awayScore, rawClockSeconds, odds, homeRecord, awayRecord } = params;
  if (state === 'post' && homeScore !== null && awayScore !== null) {
    if (homeScore > awayScore) return { homePct: 100, drawPct: 0, awayPct: 0 };
    if (awayScore > homeScore) return { homePct: 0, drawPct: 0, awayPct: 100 };
    return { homePct: 0, drawPct: 100, awayPct: 0 };
  }
  if (odds && odds.ms1 && odds.ms2) {
    const i1 = 1 / odds.ms1;
    const iX = sport === 'soccer' && odds.msX ? 1 / odds.msX : 0;
    const i2 = 1 / odds.ms2;
    const sum = i1 + iX + i2;
    if (sum > 0) {
      const homePct = Math.round((i1 / sum) * 100);
      const drawPct = sport === 'soccer' && odds.msX ? Math.round((iX / sum) * 100) : 0;
      return { homePct, drawPct, awayPct: Math.max(0, 100 - homePct - drawPct) };
    }
  }
  let homeStrength = parseRecordWinRate(homeRecord) + 0.08;
  let awayStrength = parseRecordWinRate(awayRecord);
  if (state === 'in' && homeScore !== null && awayScore !== null) {
    const diff = homeScore - awayScore;
    const minElapsed = Math.min(90, rawClockSeconds / 60);
    const weight = sport === 'soccer' ? 0.25 + (minElapsed / 90) * 0.45 : 0.08;
    homeStrength += diff * weight;
    awayStrength -= diff * weight;
  }
  homeStrength = Math.max(0.1, homeStrength);
  awayStrength = Math.max(0.1, awayStrength);
  const totalS = homeStrength + awayStrength;
  if (sport === 'soccer') {
    const balance = 1 - Math.min(0.85, Math.abs(homeStrength - awayStrength) / totalS);
    const drawBase = state === 'in' && homeScore !== null && homeScore === awayScore ? 30 : 24;
    const drawPct = Math.round(drawBase * (0.65 + 0.35 * balance));
    const rem = 100 - drawPct;
    const homePct = Math.round((homeStrength / totalS) * rem);
    return { homePct, drawPct, awayPct: Math.max(0, 100 - drawPct - homePct) };
  }
  const homePct = Math.round((homeStrength / totalS) * 100);
  return { homePct, drawPct: 0, awayPct: 100 - homePct };
}

function estimateFallbackOdds(winProb: WinProbabilities, sport: SportKey): BettingOdds {
  const margin = 1.07;
  const toOdd = (pct: number) => (pct > 1 ? Math.round((margin / (pct / 100)) * 100) / 100 : null);
  return {
    ms1: toOdd(winProb.homePct),
    msX: sport === 'soccer' ? toOdd(winProb.drawPct) : null,
    ms2: toOdd(winProb.awayPct),
    totalLine: sport === 'soccer' ? 2.5 : null,
    over: sport === 'soccer' ? 1.88 : null,
    under: sport === 'soccer' ? 1.92 : null,
    bttsYes: sport === 'soccer' ? 1.84 : null,
    bttsNo: sport === 'soccer' ? 1.96 : null,
    hasLiveMarket: false,
  };
}

function parseClockSeconds(rawClock: unknown, displayClock: string): number {
  if (typeof rawClock === 'number' && Number.isFinite(rawClock) && rawClock >= 0) {
    return Math.floor(rawClock);
  }
  const m = displayClock.match(/(\d+)(?::(\d+))?/);
  if (!m) return 0;
  return parseInt(m[1], 10) * 60 + (m[2] ? parseInt(m[2], 10) : 0);
}

function translateStatusText(raw: string, state: 'pre' | 'in' | 'post'): string {
  const low = raw.trim().toLowerCase();
  if (!low) return state === 'post' ? 'MS' : 'Planlandı';
  if (low === 'ft' || low === 'final' || low === 'full time' || low === 'full-time') return 'MS';
  if (low.includes('final/ot') || low === 'aet') return 'UZT MS';
  if (low.includes('pen')) return 'PEN MS';
  if (low === 'ht' || low.includes('halftime') || low.includes('half-time') || low.includes('half time')) return 'İY';
  if (low.includes('postponed') || low === 'ppd') return 'Ertelendi';
  if (low.includes('canceled') || low.includes('cancelled')) return 'İptal';
  if (low.includes('delayed')) return 'Gecikti';
  if (low.includes('suspended')) return 'Askıda';
  if (low.includes('abandoned')) return 'Yarıda Kaldı';
  if (low.includes('scheduled') || low.includes('tbd')) return 'Planlandı';
  if (/\b(est|edt|cst|cdt|pst|pdt|utc|gmt|january|february|march|april|may|june|july|august|september|october|november|december|mon|tue|wed|thu|fri|sat|sun)\b/i.test(low)) {
    return state === 'post' ? 'MS' : 'Planlandı';
  }
  return raw;
}

function extractTeamLogo(teamObj: Record<string, unknown>, sport: SportKey): string | undefined {
  const direct = typeof teamObj.logo === 'string' ? teamObj.logo : '';
  if (direct.startsWith('http')) return direct.replace(/^http:\/\//i, 'https://');
  const logos = Array.isArray(teamObj.logos) ? (teamObj.logos as Record<string, unknown>[]) : [];
  const href = typeof logos[0]?.href === 'string' ? logos[0].href : '';
  if (href.startsWith('http')) return href.replace(/^http:\/\//i, 'https://');
  const id = String(teamObj.id ?? '').trim();
  if (/^[a-z0-9_-]{1,12}$/i.test(id)) {
    return `https://a.espncdn.com/i/teamlogos/${sport}/500/${id}.png`;
  }
  return undefined;
}

function mapCompetitor(comp: Record<string, unknown> | undefined, sport: SportKey): TeamInfo {
  const team = (comp?.team ?? {}) as Record<string, unknown>;
  const name = String(team.displayName ?? team.name ?? 'Takım');
  const shortName = String(team.shortDisplayName ?? team.name ?? name);
  const abbreviation = String(team.abbreviation ?? shortName.slice(0, 3)).toUpperCase();
  const rawScore = comp?.score !== undefined && comp?.score !== null ? String(comp.score) : '';
  const parsed = rawScore !== '' ? parseInt(rawScore, 10) : NaN;
  const records = Array.isArray(comp?.records) ? (comp.records as Record<string, unknown>[]) : [];
  const primaryColor = sanitizeHex(team.color, '#1E293B');
  let secondaryColor = sanitizeHex(team.alternateColor, '#F8FAFC');
  if (secondaryColor === primaryColor) secondaryColor = '#F8FAFC';
  return {
    id: String(team.id ?? name),
    name,
    shortName,
    abbreviation,
    primaryColor,
    secondaryColor,
    logo: extractTeamLogo(team, sport),
    score: rawScore === '' ? '-' : rawScore,
    scoreNum: Number.isFinite(parsed) ? parsed : null,
    winner: comp?.winner === true,
    record: records[0]?.summary ? String(records[0].summary) : undefined,
    redCards: 0,
  };
}

function extractLeagueSlugFromEvent(event: Record<string, unknown>): string | null {
  const links = Array.isArray(event.links) ? (event.links as Record<string, unknown>[]) : [];
  for (const link of links) {
    const href = String(link.href ?? '');
    const m = href.match(/\/league\/([a-z0-9._-]+)/i);
    if (m && m[1]) return m[1].toLowerCase();
  }
  const season = (event.season ?? {}) as Record<string, unknown>;
  const sSlug = String(season.slug ?? '').toLowerCase();
  if (sSlug.includes('turkish-super-lig')) return 'tur.1';
  if (sSlug.includes('english-premier-league')) return 'eng.1';
  if (sSlug.includes('laliga-2') || sSlug.includes('segunda')) return 'esp.2';
  if (sSlug.includes('laliga')) return 'esp.1';
  if (sSlug.includes('serie-a') && sSlug.includes('brazil')) return 'bra.1';
  if (sSlug.includes('serie-a')) return 'ita.1';
  if (sSlug.includes('bundesliga')) return 'ger.1';
  if (sSlug.includes('ligue-1')) return 'fra.1';
  if (sSlug.includes('eredivisie')) return 'ned.1';
  if (sSlug.includes('primeira-liga')) return 'por.1';
  if (sSlug.includes('champions-league')) return 'uefa.champions';
  if (sSlug.includes('europa-league')) return 'uefa.europa';
  if (sSlug.includes('conference-league')) return 'uefa.europa.conf';
  if (sSlug.includes('saudi-pro-league')) return 'ksa.1';
  if (sSlug.includes('mls')) return 'usa.1';
  if (sSlug.includes('liga-mx')) return 'mex.1';
  if (sSlug.includes('fa-cup')) return 'eng.fa';
  if (sSlug.includes('efl-cup') || sSlug.includes('carabao')) return 'eng.league_cup';
  if (sSlug.includes('copa-del-rey')) return 'esp.copa_del_rey';
  if (sSlug.includes('coppa-italia')) return 'ita.coppa_italia';
  if (sSlug.includes('dfb-pokal')) return 'ger.dfb_pokal';
  if (sSlug.includes('turkish-cup') || sSlug.includes('turkey-cup') || sSlug.includes('ziraat')) return 'tur.cup';
  return null;
}

function resolveLeagueConfigFromEvent(event: Record<string, unknown>, sport: SportKey): LeagueConfig {
  const rawSlug = extractLeagueSlugFromEvent(event) ?? `${sport}.all`;
  const exact = LEAGUE_LOOKUP.get(`${sport}:${rawSlug}`);
  if (exact) return exact;
  const parts = rawSlug.split('.');
  if (parts.length >= 2) {
    const base = LEAGUE_LOOKUP.get(`${sport}:${parts[0]}.${parts[1]}`);
    if (base) return { ...base, slug: rawSlug, priority: base.priority + 0.5 };
  }
  const season = (event.season ?? {}) as Record<string, unknown>;
  const friendlySlug = String(season.slug ?? rawSlug)
    .replace(/^\d{4}(-\d{2})?-/, '')
    .replace(/[-_.]+/g, ' ')
    .trim();
  const titleName = friendlySlug
    ? friendlySlug.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 32)
    : 'Dünya Futbolu';
  return {
    sport,
    slug: rawSlug,
    name: titleName,
    country: 'Dünya',
    countryCode: 'WW',
    region: 'Dünya',
    priority: 85,
  };
}

function extractQuickStats(homeStats: Record<string, unknown>[], awayStats: Record<string, unknown>[]): QuickStats | null {
  const readNum = (arr: Record<string, unknown>[], name: string): number => {
    const found = arr.find((s) => String(s.name ?? '') === name);
    const val = parseFloat(String(found?.displayValue ?? found?.value ?? '0'));
    return Number.isFinite(val) ? Math.round(val) : 0;
  };
  if (homeStats.length === 0 && awayStats.length === 0) return null;
  const hp = readNum(homeStats, 'possessionPct');
  const ap = readNum(awayStats, 'possessionPct');
  return {
    homeCorners: readNum(homeStats, 'wonCorners'),
    awayCorners: readNum(awayStats, 'wonCorners'),
    homeYellow: readNum(homeStats, 'yellowCards'),
    awayYellow: readNum(awayStats, 'yellowCards'),
    homeRed: readNum(homeStats, 'redCards'),
    awayRed: readNum(awayStats, 'redCards'),
    homeShotsOnTarget: readNum(homeStats, 'shotsOnTarget'),
    awayShotsOnTarget: readNum(awayStats, 'shotsOnTarget'),
    homeTotalShots: readNum(homeStats, 'totalShots'),
    awayTotalShots: readNum(awayStats, 'totalShots'),
    homePossession: hp || (ap ? Math.max(0, 100 - ap) : 50),
    awayPossession: ap || (hp ? Math.max(0, 100 - hp) : 50),
  };
}

function mapEvent(event: Record<string, unknown>, leagueCfg: LeagueConfig, fetchedAt: number): MatchSummaryCard {
  const competitions = Array.isArray(event.competitions) ? (event.competitions as Record<string, unknown>[]) : [];
  const comp = competitions[0] ?? {};
  const competitors = Array.isArray(comp.competitors) ? (comp.competitors as Record<string, unknown>[]) : [];
  const homeComp = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
  const awayComp = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
  const home = mapCompetitor(homeComp, leagueCfg.sport);
  const away = mapCompetitor(awayComp, leagueCfg.sport);

  const status = (event.status ?? comp.status ?? {}) as Record<string, unknown>;
  const statusType = (status.type ?? {}) as Record<string, unknown>;
  const rawState = String(statusType.state ?? 'pre');
  const state: 'pre' | 'in' | 'post' = rawState === 'in' || rawState === 'post' ? rawState : 'pre';
  const rawShortDetail = String(statusType.shortDetail ?? statusType.detail ?? '');
  const rawStatusDetail = String(statusType.detail ?? rawShortDetail);
  const rawDisplayClock = String(status.displayClock ?? rawShortDetail ?? '');
  const rawClockSeconds = parseClockSeconds(status.clock, rawDisplayClock);
  const period = typeof status.period === 'number' ? status.period : 0;
  const sLow = rawShortDetail.trim().toLowerCase();
  const dLow = rawStatusDetail.trim().toLowerCase();
  const isHalftime =
    sLow === 'ht' ||
    sLow === 'iy' ||
    dLow.includes('halftime') ||
    dLow.includes('half-time') ||
    dLow.includes('half time');

  const shortDetail = translateStatusText(rawShortDetail, state);
  const statusDetail = translateStatusText(rawStatusDetail, state);
  const displayClock = rawDisplayClock.match(/^\d/) ? rawDisplayClock : shortDetail;

  const details = Array.isArray(comp.details)
    ? (comp.details as Array<Record<string, unknown> | null>).filter((d): d is Record<string, unknown> => Boolean(d))
    : [];
  const recentEvents: MatchEventItem[] = details.slice(-6).map((d, idx) => {
    const typeObj = (d.type ?? {}) as Record<string, unknown>;
    const rawType = String(typeObj.text ?? '').toLowerCase();
    const athletes = Array.isArray(d.athletesInvolved) ? (d.athletesInvolved as Record<string, unknown>[]) : [];
    const player = athletes[0]?.displayName ? String(athletes[0].displayName) : undefined;
    const teamRef = (d.team ?? {}) as Record<string, unknown>;
    const teamId = String(teamRef.id ?? '');
    const teamSide: 'home' | 'away' | 'neutral' =
      teamId && teamId === home.id ? 'home' : teamId && teamId === away.id ? 'away' : 'neutral';
    const clockObj = (d.clock ?? {}) as Record<string, unknown>;
    const minute = String(clockObj.displayValue ?? '');
    let type: MatchEventItem['type'] = 'info';
    let label = String(typeObj.text ?? 'Olay');
    if (rawType.includes('own goal')) { type = 'own_goal'; label = 'Kendi Kalesine Gol'; }
    else if (rawType.includes('penalty') && rawType.includes('goal')) { type = 'penalty'; label = 'Penaltı Golü'; }
    else if (rawType.includes('goal')) { type = 'goal'; label = 'Gol'; }
    else if (rawType.includes('red card')) {
      type = 'red_card';
      label = 'Kırmızı Kart';
      if (teamSide === 'home') home.redCards = (home.redCards ?? 0) + 1;
      if (teamSide === 'away') away.redCards = (away.redCards ?? 0) + 1;
    } else if (rawType.includes('yellow card')) { type = 'yellow_card'; label = 'Sarı Kart'; }
    else if (rawType.includes('substitution')) { type = 'substitution'; label = 'Değişiklik'; }
    return {
      id: `${String(event.id ?? 'ev')}-d-${idx}`,
      minute,
      text: player ? `${label} — ${player}` : label,
      type,
      teamSide,
      player,
    };
  });

  const homeSbStats = Array.isArray(homeComp?.statistics) ? (homeComp.statistics as Record<string, unknown>[]) : [];
  const awaySbStats = Array.isArray(awayComp?.statistics) ? (awayComp.statistics as Record<string, unknown>[]) : [];
  const quickStats = extractQuickStats(homeSbStats, awaySbStats);

  const realOdds = extractBettingOdds(comp.odds, leagueCfg.sport);
  const winProb = computeWinProbabilities({
    sport: leagueCfg.sport,
    state,
    homeScore: home.scoreNum,
    awayScore: away.scoreNum,
    rawClockSeconds,
    odds: realOdds,
    homeRecord: home.record,
    awayRecord: away.record,
  });
  const odds = realOdds ?? estimateFallbackOdds(winProb, leagueCfg.sport);

  const tips: BettingTip[] = [];
  if (odds.ms1 && odds.ms2) {
    const favoriteSide = winProb.homePct >= winProb.awayPct ? 'MS 1' : 'MS 2';
    const conf = Math.min(88, Math.max(45, Math.max(winProb.homePct, winProb.awayPct)));
    tips.push({
      id: `tip-${String(event.id ?? '')}-ms`,
      market: 'Maç Sonucu',
      pick: favoriteSide,
      confidence: conf,
      reasonTr: `${favoriteSide === 'MS 1' ? home.shortName : away.shortName} kazanma ihtimali öne çıkıyor.`,
      reasonEn: `${favoriteSide === 'MS 1' ? home.shortName : away.shortName} holds the higher probability.`,
    });
  }

  const dangerLevel: DangerLevel = 'none';
  const simulation: BallSimulationState = {
    zone: state === 'in' ? 'attack' : 'midfield',
    attackingSide: state === 'in' ? (quickStats && quickStats.awayPossession > quickStats.homePossession ? 'away' : 'home') : 'neutral',
    ballX: 50,
    ballY: 50,
    labelTr: state === 'in' ? 'Oyun Sürüyor' : state === 'post' ? 'Maç Bitti' : 'Maç Bekleniyor',
    labelEn: state === 'in' ? 'In Play' : state === 'post' ? 'Full Time' : 'Awaiting Kickoff',
    detailTr: leagueCfg.name,
    detailEn: leagueCfg.name,
    possessionHome: quickStats?.homePossession ?? 50,
  };

  const venueObj = (comp.venue ?? {}) as Record<string, unknown>;
  const venueAddr = (venueObj.address ?? {}) as Record<string, unknown>;

  return {
    id: String(event.id ?? ''),
    sport: leagueCfg.sport,
    leagueSlug: leagueCfg.slug,
    leagueName: leagueCfg.name,
    country: leagueCfg.country,
    countryCode: leagueCfg.countryCode,
    isCup: leagueCfg.isCup === true,
    startTime: String(event.date ?? new Date().toISOString()),
    state,
    statusDetail,
    shortDetail,
    period,
    rawClockSeconds,
    displayClock,
    clockFetchedAt: fetchedAt,
    isHalftime,
    isStoppage:
      rawDisplayClock.includes('+') ||
      (leagueCfg.sport === 'soccer' &&
        ((period === 1 && rawClockSeconds >= 45 * 60) ||
          (period === 2 && rawClockSeconds >= 90 * 60))),
    venue: venueObj.fullName ? String(venueObj.fullName) : undefined,
    city: venueAddr.city ? String(venueAddr.city) : undefined,
    home,
    away,
    dangerLevel,
    recentEvents,
    odds,
    winProb,
    quickStats,
    tips,
    simulation,
  };
}

export async function fetchScoreboardDirect(
  sport: SportKey,
  date: string
): Promise<ScoreboardResponse> {
  const now = Date.now();
  const leagues = LEAGUES[sport];
  const byId = new Map<string, MatchSummaryCard>();
  const failedLeagues: string[] = [];
  const leaguesToFetch =
    sport === 'soccer'
      ? leagues.filter((l) => FLAGSHIP_SOCCER_SLUGS.has(l.slug))
      : leagues;

  let succeededCount = 0;
  const tasks: Promise<void>[] = [];

  if (sport === 'soccer') {
    tasks.push(
      fetchJsonWithRetry(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${encodeURIComponent(date)}`
      )
        .then(async (json) => {
          succeededCount += 1;
          const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
          for (const ev of events) {
            const cfg = resolveLeagueConfigFromEvent(ev, 'soccer');
            const mapped = mapEvent(ev, cfg, now);
            if (mapped.id) byId.set(mapped.id, mapped);
          }
          if (events.length === 0 && date === getTodayCompact()) {
            const todayJson = await fetchJson(
              'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard'
            ).catch(() => null);
            const todayEvents =
              todayJson && Array.isArray(todayJson.events)
                ? (todayJson.events as Record<string, unknown>[])
                : [];
            for (const ev of todayEvents) {
              const cfg = resolveLeagueConfigFromEvent(ev, 'soccer');
              const mapped = mapEvent(ev, cfg, now);
              if (mapped.id) byId.set(mapped.id, mapped);
            }
          }
        })
        .catch(() => {
          failedLeagues.push('soccer.all');
        })
    );
  }

  for (const cfg of leaguesToFetch) {
    tasks.push(
      fetchJson(
        `https://site.api.espn.com/apis/site/v2/sports/${cfg.sport}/${cfg.slug}/scoreboard?dates=${encodeURIComponent(date)}`,
        9000
      )
        .then((json) => {
          succeededCount += 1;
          const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
          for (const ev of events) {
            const mapped = mapEvent(ev, cfg, now);
            if (mapped.id) byId.set(mapped.id, mapped);
          }
        })
        .catch(() => {
          failedLeagues.push(cfg.slug);
        })
    );
  }

  await Promise.all(tasks);

  if (succeededCount === 0) {
    throw new Error('All upstream ESPN scoreboard requests failed');
  }

  const matches = Array.from(byId.values());
  const stateRank = { in: 0, pre: 1, post: 2 };
  const priorityMap = new Map(leagues.map((l) => [l.slug, l.priority]));
  matches.sort((a, b) => {
    if (stateRank[a.state] !== stateRank[b.state]) {
      return stateRank[a.state] - stateRank[b.state];
    }
    const pA = priorityMap.get(a.leagueSlug) ?? 999;
    const pB = priorityMap.get(b.leagueSlug) ?? 999;
    if (pA !== pB) return pA - pB;
    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
  });

  return {
    sport,
    date,
    fetchedAt: now,
    leagues,
    matches,
    failedLeagues,
  };
}

export async function fetchGlobalLiveDirect(): Promise<MatchSummaryCard[]> {
  const now = Date.now();
  const byId = new Map<string, MatchSummaryCard>();

  const tasks: Promise<void>[] = [
    fetchJson('https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard')
      .then((json) => {
        const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
        for (const ev of events) {
          const cfg = resolveLeagueConfigFromEvent(ev, 'soccer');
          const mapped = mapEvent(ev, cfg, now);
          if (mapped.id && mapped.state === 'in') byId.set(mapped.id, mapped);
        }
      })
      .catch(() => {}),
  ];

  const otherLeagues = [
    ...LEAGUES.basketball,
    ...LEAGUES.football,
    ...LEAGUES.hockey,
    ...LEAGUES.baseball,
  ];
  for (const cfg of otherLeagues) {
    tasks.push(
      fetchJson(`https://site.api.espn.com/apis/site/v2/sports/${cfg.sport}/${cfg.slug}/scoreboard`)
        .then((json) => {
          const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
          for (const ev of events) {
            const mapped = mapEvent(ev, cfg, now);
            if (mapped.id && mapped.state === 'in') byId.set(mapped.id, mapped);
          }
        })
        .catch(() => {})
    );
  }

  await Promise.all(tasks);

  const matches = Array.from(byId.values());
  const priorityMap = new Map<string, number>();
  for (const sp of Object.keys(LEAGUES) as SportKey[]) {
    for (const l of LEAGUES[sp]) priorityMap.set(`${sp}:${l.slug}`, l.priority);
  }
  matches.sort((a, b) => {
    if (a.sport === 'soccer' && b.sport !== 'soccer') return -1;
    if (b.sport === 'soccer' && a.sport !== 'soccer') return 1;
    const pA = priorityMap.get(`${a.sport}:${a.leagueSlug}`) ?? 90;
    const pB = priorityMap.get(`${b.sport}:${b.leagueSlug}`) ?? 90;
    if (pA !== pB) return pA - pB;
    return b.rawClockSeconds - a.rawClockSeconds;
  });

  return matches;
}
