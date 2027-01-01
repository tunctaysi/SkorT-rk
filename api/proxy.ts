type SportKey = 'soccer' | 'basketball' | 'football' | 'hockey' | 'baseball';

interface LeagueConfig {
  sport: SportKey;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  region: string;
  isCup?: boolean;
  priority: number;
}

const LEAGUES: Record<SportKey, LeagueConfig[]> = {
  soccer: [
    { sport: 'soccer', slug: 'tur.1', name: 'Süper Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 1 },
    { sport: 'soccer', slug: 'tur.2', name: 'TFF 1. Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 2 },
    { sport: 'soccer', slug: 'tur.cup', name: 'Ziraat Türkiye Kupası', country: 'Türkiye', countryCode: 'TR', region: 'Kupalar', isCup: true, priority: 1.5 },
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
    { sport: 'soccer', slug: 'ger.1', name: 'Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 21 },
    { sport: 'soccer', slug: 'ger.2', name: '2. Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 22 },
    { sport: 'soccer', slug: 'ger.dfb_pokal', name: 'DFB-Pokal', country: 'Almanya', countryCode: 'DE', region: 'Kupalar', isCup: true, priority: 23 },
    { sport: 'soccer', slug: 'usa.1', name: 'MLS', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 25 },
    { sport: 'soccer', slug: 'arg.1', name: 'Liga Profesional', country: 'Arjantin', countryCode: 'AR', region: 'Amerika', priority: 31 },
    { sport: 'soccer', slug: 'aus.1', name: 'A-League', country: 'Avustralya', countryCode: 'AU', region: 'Dünya', priority: 37 },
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
    { sport: 'soccer', slug: 'eng.5', name: 'Ulusal Lig', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 73 },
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

const VALID_SPORTS = new Set<string>(Object.keys(LEAGUES));
const LEAGUE_LOOKUP = new Map<string, LeagueConfig>();
for (const sp of Object.keys(LEAGUES) as SportKey[]) {
  for (const cfg of LEAGUES[sp]) {
    LEAGUE_LOOKUP.set(`${sp}:${cfg.slug}`, cfg);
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

function normalizeDateParam(raw: unknown): string {
  const s = String(raw ?? '').replace(/[^0-9]/g, '');
  if (/^\d{8}$/.test(s)) return s;
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

const ALLOWED_UPSTREAM_HOSTS = new Set([
  'site.api.espn.com',
  'site.web.api.espn.com',
  'sports.core.api.espn.com',
]);

function isAllowedUpstreamUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function fetchJson(url: string, timeoutMs = 8000): Promise<Record<string, unknown>> {
  if (!isAllowedUpstreamUrl(url)) {
    throw new Error('Blocked upstream URL');
  }
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; GoleBak/1.0)',
      Accept: 'application/json',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.url && !isAllowedUpstreamUrl(res.url)) {
    throw new Error('Blocked upstream redirect');
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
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

function extractBettingOdds(compOddsArr: unknown, sport: SportKey) {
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

function computeWinProbabilities(
  sport: SportKey,
  state: 'pre' | 'in' | 'post',
  homeScore: number | null,
  awayScore: number | null,
  rawClockSeconds: number,
  odds: { ms1: number | null; msX: number | null; ms2: number | null } | null,
  homeRecord?: string,
  awayRecord?: string
) {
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

function estimateFallbackOdds(
  winProb: { homePct: number; drawPct: number; awayPct: number },
  sport: SportKey
) {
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

function translateLeagueName(raw: string, slug: string): string {
  const s = slug.toLowerCase();
  for (const sp of Object.keys(LEAGUES) as SportKey[]) {
    const found = LEAGUE_LOOKUP.get(`${sp}:${s}`);
    if (found) return found.name;
  }
  const low = raw.toLowerCase();
  if (low.includes('english premier')) return 'Premier League';
  if (low.includes('turkish super')) return 'Süper Lig';
  if (low.includes('spanish laliga') || low.includes('la liga')) return 'LaLiga';
  if (low.includes('italian serie a')) return 'Serie A';
  if (low.includes('german bundesliga')) return 'Bundesliga';
  if (low.includes('french ligue 1')) return 'Ligue 1';
  if (low.includes('dutch eredivisie')) return 'Eredivisie';
  if (low.includes('portuguese')) return 'Primeira Liga';
  if (low.includes('champions league')) return 'Şampiyonlar Ligi';
  if (low.includes('europa league')) return 'Avrupa Ligi';
  if (low.includes('conference league')) return 'Konferans Ligi';
  return raw || slug.toUpperCase();
}

function translateStandingNote(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const s = raw.toLowerCase();
  if (s.includes('champions league') && s.includes('qual')) return 'Şampiyonlar Ligi Elemeleri';
  if (s.includes('champions league')) return 'Şampiyonlar Ligi';
  if (s.includes('europa league') && s.includes('qual')) return 'Avrupa Ligi Elemeleri';
  if (s.includes('europa league')) return 'Avrupa Ligi';
  if (s.includes('conference league') && s.includes('qual')) return 'Konferans Ligi Elemeleri';
  if (s.includes('conference league')) return 'Konferans Ligi';
  if (s.includes('relegation') && s.includes('playoff')) return 'Küme Düşme Play-Off';
  if (s.includes('relegation')) return 'Küme Düşme';
  if (s.includes('promotion') && s.includes('playoff')) return 'Yükselme Play-Off';
  if (s.includes('promotion')) return 'Üst Lige Yükselme';
  if (s.includes('playoff') || s.includes('play-off')) return 'Play-Off';
  return undefined;
}

function translatePositionLong(p: string): string {
  const low = p.toLowerCase();
  if (low.includes('goalkeeper') || low === 'gk' || low === 'g') return 'Kaleci';
  if (low.includes('defender') || low === 'df' || low === 'd') return 'Defans';
  if (low.includes('midfield') || low === 'mf' || low === 'm') return 'Orta Saha';
  if (low.includes('forward') || low.includes('striker') || low === 'fw' || low === 'f') return 'Forvet';
  if (low.includes('guard')) return 'Guard';
  if (low.includes('center')) return 'Pivot';
  return p || 'Oyuncu';
}

function translatePositionShort(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes('goalkeeper') || low.includes('goalie') || low === 'g' || low === 'gk') return 'KL';
  if (low.includes('defender') || low === 'd' || low.includes('back') || low.includes('cb') || low.includes('lb') || low.includes('rb')) return 'DF';
  if (low.includes('midfield') || low === 'm' || low.includes('cm') || low.includes('dm') || low.includes('am')) return 'OS';
  if (low.includes('forward') || low.includes('striker') || low.includes('winger') || low === 'f' || low === 'st' || low === 'lw' || low === 'rw') return 'FV';
  if (low.includes('guard')) return 'GRD';
  if (low.includes('center')) return 'PVT';
  return raw ? raw.slice(0, 3).toUpperCase() : '-';
}

const STAT_LABELS_TR: Record<string, string> = {
  possessionPct: 'Topla Oynama (%)',
  totalShots: 'Toplam Şut',
  shotsOnTarget: 'İsabetli Şut',
  wonCorners: 'Korner',
  foulsCommitted: 'Faul',
  yellowCards: 'Sarı Kart',
  redCards: 'Kırmızı Kart',
  offsides: 'Ofsayt',
  saves: 'Kurtarış',
  totalPasses: 'Toplam Pas',
  accuratePasses: 'İsabetli Pas',
  passPct: 'Pas İsabeti (%)',
  tackles: 'Top Çalma',
  interceptions: 'Pas Arası',
  clearances: 'Uzaklaştırma',
  shots: 'Şut',
  rebounds: 'Ribaund',
  assists: 'Asist',
  turnovers: 'Top Kaybı',
  steals: 'Top Çalma',
  blocks: 'Blok',
};

const FOOTBALL_NEWS_ARTICLES = [
  {
    id: 'news-saot-2026',
    title: 'Yarı Otomatik Ofsayt ve Yapay Zeka Destekli VAR Dönemi Hızlanıyor',
    summary:
      "Avrupa'nın önde gelen liglerinde kameralar ve top içi sensörlerle çalışan yeni nesil yarı otomatik ofsayt sistemi, karar sürelerini ortalama 30 saniyenin altına indirerek maç temposunu koruyor.",
    category: 'Teknoloji',
    dateLabel: '22 Ara 2026',
    source: 'GoleBak Haber Merkezi',
    imageKey: 'var_tech',
    highlights: [
      'Saniyede 500 veri noktası işleyen top içi hareket sensörleri yaygınlaşıyor',
      '3 boyutlu ofsayt animasyonları stat ekranlarına ve canlı yayınlara anında düşüyor',
      'Kale çizgisi teknolojisi ile hakem iletişimi tek merkezde birleşiyor',
    ],
  },
  {
    id: 'news-uefa-league-phase',
    title: 'Şampiyonlar Ligi ve Avrupa Kupalarında Yeni Lig Formatı Değerlendirmesi',
    summary:
      '36 takımlı tek lig aşamasıyla oynanan Avrupa geceleri, son haftaya kadar süren ilk 8 ve play-off heyecanıyla izlenme ve gol ortalamalarında tarihi seviyelere ulaştı.',
    category: 'Avrupa',
    dateLabel: '21 Ara 2026',
    source: 'GoleBak Avrupa Masası',
    imageKey: 'champions_night',
    highlights: [
      'Büyük kulüpler lig aşamasında birbirleriyle daha sık karşılaşıyor',
      'Son maç haftasında eş zamanlı oynanan karşılaşmalar sıralamayı saniye saniye değiştiriyor',
      "Avrupa Ligi ve Konferans Ligi'nde de aynı dinamik yapı rekabeti artırdı",
    ],
  },
  {
    id: 'news-winter-transfer-2026',
    title: "Kış Transfer Dönemi Öncesi Avrupa ve Süper Lig'de Veri Odaklı Scout Hamleleri",
    summary:
      'Kulüpler artık yalnızca gol sayısına değil; xG, pres şiddeti, koşu mesafesi ve sakatlık geçmişi metriklerine göre kiralama ve bonservis stratejileri oluşturuyor.',
    category: 'Transfer',
    dateLabel: '20 Ara 2026',
    source: 'GoleBak Transfer Analiz',
    imageKey: 'transfer_stadium',
    highlights: [
      '23 yaş altı yüksek potansiyelli orta saha ve bek transferlerine ilgi zirvede',
      'Satın alma opsiyonlu kiralama modelleri finansal sürdürülebilirlikte öne çıkıyor',
      'Süper Lig kulüpleri kış penceresinde savunma hattı ve kanat takviyesine odaklanıyor',
    ],
  },
  {
    id: 'news-rules-2026',
    title: 'IFAB Oyun Kurallarında Top Oyunda Kalma Süresini Artıran Yeni Uygulamalar',
    summary:
      'Kaleci geri sayımı, sakatlık sonrası hızlı kenara alma ve yalnızca kaptanların hakemle konuşabilmesi uygulamaları maçların aktif oyun süresini yukarı çekti.',
    category: 'Kurallar',
    dateLabel: '19 Ara 2026',
    source: 'GoleBak Editör Masası',
    imageKey: 'var_tech',
    highlights: [
      'Kalecinin topu elinde tutma sınırını aşması durumunda korner yaptırımı test ediliyor',
      'Uzatma dakikaları maç içi duraklamalara göre hassas şekilde hesaplanıyor',
      'Kaptan dışında hakemin etrafını saran oyunculara sarı kart standardı sürüyor',
    ],
  },
  {
    id: 'news-tactics-2026',
    title: 'Modern Futbolda Hibrit Dizilişler ve Çok Yönlü Oyuncuların Yükselişi',
    summary:
      'Teknik direktörler topa sahipken 3-2-5, savunmada ise 4-4-2 bloklarına dönen esnek yapılarla geçiş oyunlarını ve ön alan baskısını dengeliyor.',
    category: 'Taktik',
    dateLabel: '18 Ara 2026',
    source: 'GoleBak Taktik Laboratuvarı',
    imageKey: 'champions_night',
    highlights: [
      'Merkezden içeri kat eden ters ayaklı bekler pas istasyonu sayısını artırıyor',
      'Duran top antrenörleri maçların kritik kırılma anlarında belirleyici oluyor',
      'Rotasyon derinliği yoğun fikstürde sakatlık riskini azaltan en önemli unsur haline geldi',
    ],
  },
  {
    id: 'news-superlig-2026',
    title: "Süper Lig'de Yoğun Fikstür Öncesi Genç Yeteneklere Daha Fazla Süre",
    summary:
      'Hem lig yarışı hem de Avrupa kupaları temposunda mücadele eden temsilcilerde, altyapıdan çıkan futbolcular kritik dakikalarda sorumluluk almaya başladı.',
    category: 'Süper Lig',
    dateLabel: '17 Ara 2026',
    source: 'GoleBak Türkiye Masası',
    imageKey: 'transfer_stadium',
    highlights: [
      'Genç oyuncuların ortalama süreleri geçen sezona kıyasla belirgin şekilde yükseldi',
      'Fiziksel yük takibi ve GPS yelek verileri ilk 11 tercihlerini doğrudan etkiliyor',
      'Devre arası kampında taktik uyum ve duran top organizasyonları öne çıkacak',
    ],
  },
];

function extractTeamLogo(
  teamObj: Record<string, unknown>,
  sport: SportKey,
  fallbackId?: string
): string | undefined {
  const direct = typeof teamObj.logo === 'string' ? teamObj.logo : '';
  if (direct.startsWith('http')) return direct.replace(/^http:\/\//i, 'https://');
  const logos = Array.isArray(teamObj.logos) ? (teamObj.logos as Record<string, unknown>[]) : [];
  const href = typeof logos[0]?.href === 'string' ? logos[0].href : '';
  if (href.startsWith('http')) return href.replace(/^http:\/\//i, 'https://');
  const id = String(teamObj.id ?? fallbackId ?? '').trim();
  if (/^[a-z0-9_-]{1,12}$/i.test(id)) {
    return `https://a.espncdn.com/i/teamlogos/${sport}/500/${id}.png`;
  }
  return undefined;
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

function mapCompetitor(comp: Record<string, unknown> | undefined, sport: SportKey) {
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

function extractQuickStats(homeStats: Record<string, unknown>[], awayStats: Record<string, unknown>[]) {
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

function mapEvent(event: Record<string, unknown>, leagueCfg: LeagueConfig, fetchedAt: number) {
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
  const recentEvents = details.slice(-6).map((d, idx) => {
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
    let type = 'info';
    let label = String(typeObj.text ?? 'Olay');
    if (rawType.includes('own goal')) { type = 'own_goal'; label = 'Kendi Kalesine Gol'; }
    else if (rawType.includes('penalty') && rawType.includes('goal')) { type = 'penalty'; label = 'Penaltı Golü'; }
    else if (rawType.includes('goal')) { type = 'goal'; label = 'Gol'; }
    else if (rawType.includes('red card')) {
      type = 'red_card';
      label = 'Kırmızı Kart';
      if (teamSide === 'home') home.redCards += 1;
      if (teamSide === 'away') away.redCards += 1;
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
  const winProb = computeWinProbabilities(
    leagueCfg.sport,
    state,
    home.scoreNum,
    away.scoreNum,
    rawClockSeconds,
    realOdds,
    home.record,
    away.record
  );
  const odds = realOdds ?? estimateFallbackOdds(winProb, leagueCfg.sport);
  const tips =
    odds.ms1 && odds.ms2
      ? [
          {
            id: `tip-${String(event.id ?? '')}-ms`,
            market: 'Maç Sonucu',
            pick: winProb.homePct >= winProb.awayPct ? 'MS 1' : 'MS 2',
            confidence: Math.min(88, Math.max(45, Math.max(winProb.homePct, winProb.awayPct))),
            reasonTr: `${winProb.homePct >= winProb.awayPct ? home.shortName : away.shortName} kazanma ihtimali öne çıkıyor.`,
            reasonEn: `${winProb.homePct >= winProb.awayPct ? home.shortName : away.shortName} holds the higher probability.`,
          },
        ]
      : [];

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
    dangerLevel: 'none',
    recentEvents,
    odds,
    winProb,
    quickStats,
    tips,
    simulation: {
      zone: state === 'in' ? 'attack' : 'midfield',
      attackingSide:
        state === 'in'
          ? quickStats && quickStats.awayPossession > quickStats.homePossession
            ? 'away'
            : 'home'
          : 'neutral',
      ballX: 50,
      ballY: 50,
      labelTr: state === 'in' ? 'Oyun Sürüyor' : state === 'post' ? 'Maç Bitti' : 'Maç Bekleniyor',
      labelEn: state === 'in' ? 'In Play' : state === 'post' ? 'Full Time' : 'Awaiting Kickoff',
      detailTr: leagueCfg.name,
      detailEn: leagueCfg.name,
      possessionHome: quickStats?.homePossession ?? 50,
    },
  };
}

function getQueryParam(req: any, key: string): string {
  const val = req?.query?.[key];
  if (Array.isArray(val)) return String(val[0] ?? '');
  if (val !== undefined) return String(val);
  try {
    const u = new URL(req.url || '/', 'https://golebak.com');
    return u.searchParams.get(key) ?? '';
  } catch {
    return '';
  }
}

function isAllowedCorsOrigin(origin: string): boolean {
  if (!origin) return false;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && (u.hostname === 'golebak.com' || u.hostname === 'www.golebak.com')) {
      return true;
    }
    if (u.protocol === 'https:' && u.hostname.endsWith('.run.app')) {
      return true;
    }
    if (
      (u.protocol === 'http:' || u.protocol === 'https:') &&
      (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  const origin = String(req?.headers?.origin ?? '');
  if (origin && isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const method = String(req?.method ?? 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.status(origin && isAllowedCorsOrigin(origin) ? 204 : 403).end();
    return;
  }
  if (method !== 'GET' && method !== 'HEAD') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const route = getQueryParam(req, 'route').toLowerCase();

  try {
    if (route === 'health') {
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({ ok: true, runtime: 'vercel', time: Date.now() });
      return;
    }

    if (route === 'leagues') {
      res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
      res.status(200).json({ leagues: LEAGUES });
      return;
    }

    if (route === 'team-logo') {
      const rawUrl = getQueryParam(req, 'url').trim().replace(/^http:\/\//i, 'https://');
      const wantDark = getQueryParam(req, 'theme').toLowerCase() === 'dark';
      let parsed: URL | null = null;
      try {
        const u = new URL(rawUrl);
        if (
          u.protocol === 'https:' &&
          /^([a-z0-9-]+\.)*espncdn\.com$/i.test(u.hostname) &&
          /\/teamlogos\//i.test(u.pathname) &&
          !u.pathname.includes('..')
        ) {
          parsed = u;
        }
      } catch {
        parsed = null;
      }
      if (!parsed) {
        res.status(400).end();
        return;
      }
      const candidates: string[] = [];
      const href = parsed.toString();
      if (wantDark && /\/500\//.test(href)) candidates.push(href.replace('/500/', '/500-dark/'));
      candidates.push(href);
      for (const target of candidates) {
        try {
          const upstream = await fetch(target, {
            redirect: 'follow',
            signal: AbortSignal.timeout(6000),
          });
          if (upstream.url) {
            const finalHost = new URL(upstream.url).hostname;
            if (!/^([a-z0-9-]+\.)*espncdn\.com$/i.test(finalHost)) continue;
          }
          if (upstream.ok) {
            const ct = String(upstream.headers.get('content-type') || 'image/png')
              .split(';')[0]
              .trim()
              .toLowerCase();
            if (ct.startsWith('image/')) {
              const arr = await upstream.arrayBuffer();
              if (arr.byteLength === 0 || arr.byteLength > 2 * 1024 * 1024) continue;
              const buf = Buffer.from(arr);
              res.setHeader('Content-Type', ct);
              res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
              res.setHeader('X-Content-Type-Options', 'nosniff');
              res.setHeader('Cache-Control', 'public, s-maxage=86400, max-age=86400');
              res.status(200).send(buf);
              return;
            }
          }
        } catch {
          // try next candidate
        }
      }
      res.status(404).end();
      return;
    }

    if (route === 'live') {
      const now = Date.now();
      const byId = new Map<string, ReturnType<typeof mapEvent>>();
      const tasks: Promise<void>[] = [
        fetchJson('https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard', 7500)
          .then((json) => {
            const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
            for (const ev of events) {
              const mapped = mapEvent(ev, resolveLeagueConfigFromEvent(ev, 'soccer'), now);
              if (mapped.id && mapped.state === 'in') byId.set(mapped.id, mapped);
            }
          })
          .catch(() => {}),
      ];
      const others = [
        ...LEAGUES.basketball,
        ...LEAGUES.football,
        ...LEAGUES.hockey,
        ...LEAGUES.baseball,
      ];
      for (const cfg of others) {
        tasks.push(
          fetchJson(`https://site.api.espn.com/apis/site/v2/sports/${cfg.sport}/${cfg.slug}/scoreboard`, 6500)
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
      res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=30');
      res.status(200).json({
        fetchedAt: now,
        totalLive: matches.length,
        soccerLive: matches.filter((m) => m.sport === 'soccer').length,
        matches,
      });
      return;
    }

    if (route === 'scoreboard') {
      const sportRaw = getQueryParam(req, 'sport') || 'soccer';
      if (!VALID_SPORTS.has(sportRaw)) {
        res.status(400).json({ error: 'Geçersiz spor türü.' });
        return;
      }
      const sport = sportRaw as SportKey;
      const date = normalizeDateParam(getQueryParam(req, 'date'));
      const now = Date.now();
      const leagues = LEAGUES[sport];
      const byId = new Map<string, ReturnType<typeof mapEvent>>();
      const failedLeagues: string[] = [];
      const leaguesToFetch =
        sport === 'soccer'
          ? leagues.filter((l) => FLAGSHIP_SOCCER_SLUGS.has(l.slug))
          : leagues;

      const tasks: Promise<void>[] = [];
      if (sport === 'soccer') {
        tasks.push(
          fetchJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${date}`, 8000)
            .then((json) => {
              const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
              for (const ev of events) {
                const mapped = mapEvent(ev, resolveLeagueConfigFromEvent(ev, 'soccer'), now);
                if (mapped.id) byId.set(mapped.id, mapped);
              }
            })
            .catch(() => {
              failedLeagues.push('soccer.all');
            })
        );
      }
      for (const cfg of leaguesToFetch) {
        tasks.push(
          fetchJson(`https://site.api.espn.com/apis/site/v2/sports/${cfg.sport}/${cfg.slug}/scoreboard?dates=${date}`, 7000)
            .then((json) => {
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

      res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=60');
      res.status(200).json({ sport, date, fetchedAt: now, leagues, matches, failedLeagues });
      return;
    }

    if (route === 'standings') {
      const sportRaw = getQueryParam(req, 'sport').toLowerCase();
      const league = getQueryParam(req, 'league').toLowerCase();
      if (!VALID_SPORTS.has(sportRaw) || !/^[a-z0-9._-]{2,45}$/i.test(league) || league.includes('..')) {
        res.status(400).json({ error: 'Geçersiz lig veya branş parametresi.' });
        return;
      }
      const sport = sportRaw as SportKey;
      const cfg = LEAGUE_LOOKUP.get(`${sport}:${league}`) ?? {
        sport,
        slug: league,
        name: league.toUpperCase(),
        country: 'Dünya',
        countryCode: 'WW',
        region: 'Dünya',
        priority: 99,
      };
      const json = await fetchJson(`https://site.api.espn.com/apis/v2/sports/${sport}/${league}/standings`, 8000);
      const children = Array.isArray(json.children) ? (json.children as Record<string, unknown>[]) : [];
      const rawGroups = children.length > 0 ? children : [json];
      const groups = rawGroups
        .map((g, gi) => {
          const stObj = (g.standings ?? {}) as Record<string, unknown>;
          const entriesRaw = Array.isArray(stObj.entries) ? (stObj.entries as Record<string, unknown>[]) : [];
          const entries = entriesRaw.map((entry, idx) => {
            const team = (entry.team ?? {}) as Record<string, unknown>;
            const teamName = String(team.displayName ?? team.name ?? `Takım ${idx + 1}`);
            const statsArr = Array.isArray(entry.stats) ? (entry.stats as Record<string, unknown>[]) : [];
            const getNum = (statName: string, def = 0): number => {
              const found = statsArr.find((st) => String(st.name ?? '').toLowerCase() === statName.toLowerCase());
              if (!found) return def;
              const v = typeof found.value === 'number' ? found.value : parseFloat(String(found.value ?? def));
              return Number.isFinite(v) ? v : def;
            };
            const wins = Math.round(getNum('wins'));
            const draws = Math.round(getNum('ties'));
            const losses = Math.round(getNum('losses'));
            const played = Math.round(getNum('gamesPlayed', wins + draws + losses));
            const goalsFor = Math.round(getNum('pointsFor'));
            const goalsAgainst = Math.round(getNum('pointsAgainst'));
            const goalDiff = Math.round(getNum('pointDifferential', goalsFor - goalsAgainst));
            const points = Math.round(getNum('points', wins * 3 + draws));
            const rawRank = getNum('rank', getNum('playoffSeed', idx + 1));
            const winPctRaw = getNum('winPercent', -1);
            return {
              rank: rawRank > 0 ? Math.round(rawRank) : idx + 1,
              teamId: String(team.id ?? teamName),
              teamName,
              abbreviation: String(team.abbreviation ?? teamName.slice(0, 3)).toUpperCase(),
              primaryColor: sanitizeHex(team.color, '#1E293B'),
              secondaryColor: sanitizeHex(team.alternateColor, '#F8FAFC'),
              logo: extractTeamLogo(team, sport),
              played,
              wins,
              draws,
              losses,
              goalsFor,
              goalsAgainst,
              goalDiff,
              points,
              winPct: winPctRaw >= 0 ? Math.round(winPctRaw * 1000) / 10 : undefined,
            };
          });
          entries.sort((a, b) => a.rank - b.rank || b.points - a.points || b.goalDiff - a.goalDiff);
          return {
            name: String(g.name ?? stObj.name ?? (rawGroups.length > 1 ? `Grup ${gi + 1}` : cfg.name)),
            entries,
          };
        })
        .filter((g) => g.entries.length > 0);
      res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
      res.status(200).json({
        sport,
        leagueSlug: cfg.slug,
        leagueName: cfg.name,
        country: cfg.country,
        countryCode: cfg.countryCode,
        seasonLabel: String((json.season as Record<string, unknown> | undefined)?.displayName ?? ''),
        groups,
        fetchedAt: Date.now(),
      });
      return;
    }

    if (route === 'players') {
      const q = getQueryParam(req, 'q').trim();
      if (q.length < 2 || q.length > 60) {
        res.status(200).json({ players: [] });
        return;
      }
      const json = await fetchJson(
        `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(q)}&limit=24&type=player`,
        7500
      );
      const items = Array.isArray(json.items) ? (json.items as Record<string, unknown>[]) : [];
      const players = items.map((it) => {
        const teamRels = Array.isArray(it.teamRelationships) ? (it.teamRelationships as Record<string, unknown>[]) : [];
        const coreTeam = (teamRels[0]?.core ?? {}) as Record<string, unknown>;
        const clubName = String(coreTeam.displayName ?? coreTeam.name ?? 'Kulüp Yok');
        const sportRaw = String(it.sport ?? 'soccer').toLowerCase();
        const sport: SportKey = VALID_SPORTS.has(sportRaw) ? (sportRaw as SportKey) : 'soccer';
        const pos = (it.position ?? {}) as Record<string, unknown>;
        const cit = (it.citizenshipCountry ?? {}) as Record<string, unknown>;
        return {
          id: String(it.id ?? ''),
          name: String(it.displayName ?? 'Oyuncu'),
          shortName: String(it.shortName ?? it.displayName ?? 'Oyuncu'),
          sport,
          league: String(it.league ?? ''),
          leagueName: String(it.league ?? ''),
          position: String(pos.abbreviation ?? pos.displayName ?? '-'),
          jersey: String(it.jersey ?? '-'),
          clubName,
          clubAbbr: String(coreTeam.abbreviation ?? clubName.slice(0, 3)).toUpperCase(),
          clubPrimaryColor: sanitizeHex(coreTeam.color, '#1E293B'),
          clubSecondaryColor: sanitizeHex(coreTeam.alternateColor, '#F8FAFC'),
          clubLogo: extractTeamLogo(coreTeam, sport),
          country: String(cit.alternateName ?? cit.country ?? ''),
          active: it.isActive !== false && it.isRetired !== true,
        };
      });
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=180');
      res.status(200).json({ players });
      return;
    }

    if (route === 'news') {
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      res.status(200).json({ articles: FOOTBALL_NEWS_ARTICLES });
      return;
    }

    if (route === 'teams-search') {
      const q = getQueryParam(req, 'q').trim();
      if (q.length < 2 || q.length > 60) {
        res.status(200).json({ teams: [] });
        return;
      }
      const json = await fetchJson(
        `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(q)}&limit=15&type=team`,
        7500
      );
      const items = Array.isArray(json.items) ? (json.items as Record<string, unknown>[]) : [];
      const teams = items.map((it) => {
        const sportRaw = String(it.sport ?? 'soccer').toLowerCase();
        const sport: SportKey = VALID_SPORTS.has(sportRaw) ? (sportRaw as SportKey) : 'soccer';
        const name = String(it.displayName ?? it.name ?? 'Takım');
        const leagueSlug = String(it.league ?? '');
        const leagueRels = Array.isArray(it.leagueRelationships)
          ? (it.leagueRelationships as Record<string, unknown>[])
          : [];
        const rawLeagueName = String(leagueRels[0]?.displayName ?? leagueSlug);
        return {
          id: String(it.id ?? ''),
          name,
          shortName: String(it.shortDisplayName ?? name),
          abbreviation: String(it.abbreviation ?? name.slice(0, 3)).toUpperCase(),
          sport,
          league: leagueSlug,
          leagueName: translateLeagueName(rawLeagueName, leagueSlug),
          primaryColor: sanitizeHex(it.color, '#1E293B'),
          secondaryColor: sanitizeHex(it.alternateColor, '#F8FAFC'),
          logo: extractTeamLogo(it, sport),
        };
      });
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      res.status(200).json({ teams });
      return;
    }

    if (route === 'team-schedule') {
      const sportRaw = getQueryParam(req, 'sport').toLowerCase() || 'soccer';
      const league = getQueryParam(req, 'league').toLowerCase();
      const teamId = getQueryParam(req, 'teamId').replace(/[^a-zA-Z0-9._-]/g, '');
      if (
        !VALID_SPORTS.has(sportRaw) ||
        !/^[a-z0-9._-]{2,45}$/i.test(league) ||
        league.includes('..') ||
        !/^[0-9a-z_-]{1,24}$/i.test(teamId)
      ) {
        res.status(400).json({ error: 'Geçersiz takım parametresi.' });
        return;
      }
      const sport = sportRaw as SportKey;
      const scheduleUrl = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/teams/${teamId}/schedule`;
      const fixturesUrl = `${scheduleUrl}?fixture=true`;
      const rosterUrl = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/teams/${teamId}/roster`;
      const standingsUrl = `https://site.api.espn.com/apis/v2/sports/${sport}/${league}/standings`;
      const newsUrl = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/news?team=${encodeURIComponent(teamId)}&limit=8`;

      const [scheduleRes, fixturesRes, rosterRes, standingsRes, newsRes] = await Promise.allSettled([
        fetchJson(scheduleUrl, 8500),
        fetchJson(fixturesUrl, 8500),
        fetchJson(rosterUrl, 6500),
        fetchJson(standingsUrl, 7000),
        fetchJson(newsUrl, 6000),
      ]);

      if (scheduleRes.status !== 'fulfilled' && fixturesRes.status !== 'fulfilled') {
        res.status(502).json({ error: 'Takım bilgileri şu anda alınamadı.' });
        return;
      }

      const json = scheduleRes.status === 'fulfilled' ? scheduleRes.value : (fixturesRes as PromiseFulfilledResult<Record<string, unknown>>).value;
      const teamObj = (json.team ?? {}) as Record<string, unknown>;
      const tName = String(teamObj.displayName ?? teamObj.name ?? 'Takım');
      const primaryColor = sanitizeHex(teamObj.color, '#1E293B');
      let secondaryColor = sanitizeHex(teamObj.alternateColor, '#F8FAFC');
      if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) secondaryColor = '#F8FAFC';
      const leagueCfg = LEAGUE_LOOKUP.get(`${sport}:${league}`);
      const leagueName =
        leagueCfg?.name ??
        translateLeagueName(String(((json.season ?? {}) as Record<string, unknown>).displayName ?? league), league);

      const seenEventIds = new Set<string>();
      const eventsRaw: Record<string, unknown>[] = [];
      for (const sourceEvents of [
        scheduleRes.status === 'fulfilled' && Array.isArray(scheduleRes.value.events)
          ? (scheduleRes.value.events as Record<string, unknown>[])
          : [],
        fixturesRes.status === 'fulfilled' && Array.isArray(fixturesRes.value.events)
          ? (fixturesRes.value.events as Record<string, unknown>[])
          : [],
      ]) {
        for (const ev of sourceEvents) {
          const evId = String(ev.id ?? '');
          if (evId && seenEventIds.has(evId)) continue;
          if (evId) seenEventIds.add(evId);
          eventsRaw.push(ev);
        }
      }
      const previousMatches: Array<Record<string, unknown>> = [];
      const upcomingMatches: Array<Record<string, unknown>> = [];

      const parseScoreVal = (val: unknown): string | null => {
        if (val === undefined || val === null) return null;
        if (typeof val === 'object') {
          const obj = val as Record<string, unknown>;
          const s = obj.displayValue ?? obj.value;
          return s !== undefined && s !== null ? String(s) : null;
        }
        return String(val);
      };

      for (const ev of eventsRaw) {
        const comps = Array.isArray(ev.competitions) ? (ev.competitions as Record<string, unknown>[]) : [];
        const comp = comps[0] ?? {};
        const competitors = Array.isArray(comp.competitors) ? (comp.competitors as Record<string, unknown>[]) : [];
        const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
        const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
        if (!home || !away) continue;
        const homeTeam = (home.team ?? {}) as Record<string, unknown>;
        const awayTeam = (away.team ?? {}) as Record<string, unknown>;
        const hName = String(homeTeam.displayName ?? homeTeam.name ?? 'Ev Sahibi');
        const aName = String(awayTeam.displayName ?? awayTeam.name ?? 'Deplasman');
        const statusObj = (comp.status ?? {}) as Record<string, unknown>;
        const statusType = (statusObj.type ?? {}) as Record<string, unknown>;
        const stateRaw = String(statusType.state ?? 'pre');
        const state: 'pre' | 'in' | 'post' = stateRaw === 'in' || stateRaw === 'post' ? stateRaw : 'pre';
        const hScore = parseScoreVal(home.score);
        const aScore = parseScoreVal(away.score);
        const isHome = String(homeTeam.id ?? '') === teamId;
        let result: 'W' | 'D' | 'L' | undefined;
        if (state === 'post' && hScore !== null && aScore !== null) {
          const hn = parseFloat(hScore);
          const an = parseFloat(aScore);
          if (Number.isFinite(hn) && Number.isFinite(an)) {
            if (hn === an) result = 'D';
            else if ((isHome && hn > an) || (!isHome && an > hn)) result = 'W';
            else result = 'L';
          }
        }
        const evLeague = (ev.league ?? {}) as Record<string, unknown>;
        const row = {
          id: String(ev.id ?? ''),
          date: String(ev.date ?? ''),
          leagueName: translateLeagueName(String(evLeague.name ?? leagueName), String(evLeague.slug ?? league)),
          homeName: hName,
          awayName: aName,
          homeAbbr: String(homeTeam.abbreviation ?? hName.slice(0, 3)).toUpperCase(),
          awayAbbr: String(awayTeam.abbreviation ?? aName.slice(0, 3)).toUpperCase(),
          homeColor: sanitizeHex(homeTeam.color, '#1E293B'),
          awayColor: sanitizeHex(awayTeam.color, '#1E293B'),
          homeLogo: extractTeamLogo(homeTeam, sport),
          awayLogo: extractTeamLogo(awayTeam, sport),
          homeScore: state === 'pre' ? null : hScore,
          awayScore: state === 'pre' ? null : aScore,
          state,
          statusText: state === 'post' ? 'MS' : state === 'in' ? 'Canlı' : 'Planlı',
          isHome,
          result,
        };
        if (state === 'post') previousMatches.push(row);
        else upcomingMatches.push(row);
      }

      previousMatches.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      upcomingMatches.sort((a, b) => String(a.date).localeCompare(String(b.date)));

      let coachName: string | undefined;
      let formation: string | undefined;
      const squad: Array<{ id: string; name: string; jersey: string; position: string; age?: number }> = [];

      if (rosterRes.status === 'fulfilled') {
        const rJson = rosterRes.value;
        const coaches = Array.isArray(rJson.coach) ? (rJson.coach as Record<string, unknown>[]) : [];
        if (coaches.length > 0) {
          const c = coaches[0];
          const cName = String(c.displayName ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`).trim();
          if (cName) coachName = cName;
        }
        const rTeam = (rJson.team ?? {}) as Record<string, unknown>;
        if (typeof rTeam.formation === 'string' && rTeam.formation.trim()) {
          formation = rTeam.formation.trim();
        }
        const athletesRaw = Array.isArray(rJson.athletes) ? (rJson.athletes as Record<string, unknown>[]) : [];
        for (const item of athletesRaw) {
          const nested = Array.isArray(item.items) ? (item.items as Record<string, unknown>[]) : null;
          const groupPos = String(item.position ?? '');
          const list = nested ?? [item];
          for (const a of list) {
            const pName = String(a.displayName ?? a.fullName ?? a.shortName ?? '').trim();
            if (!pName) continue;
            const posObj = (a.position ?? {}) as Record<string, unknown>;
            const rawPos = String(posObj.displayName ?? posObj.name ?? posObj.abbreviation ?? groupPos);
            const ageVal = typeof a.age === 'number' && Number.isFinite(a.age) ? Math.round(a.age) : undefined;
            squad.push({
              id: String(a.id ?? pName),
              name: pName,
              jersey: a.jersey !== undefined ? String(a.jersey) : '-',
              position: translatePositionLong(rawPos),
              age: ageVal,
            });
          }
        }
      }

      if (!coachName && Array.isArray(teamObj.coaches) && teamObj.coaches.length > 0) {
        const c = teamObj.coaches[0] as Record<string, unknown>;
        const cName = String(c.displayName ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`).trim();
        if (cName) coachName = cName;
      }

      let standings: Array<Record<string, unknown>> = [];
      let leagueRank: number | undefined;
      let pointsPerGame: number | undefined;
      if (standingsRes.status === 'fulfilled') {
        const sJson = standingsRes.value;
        const children = Array.isArray(sJson.children) ? (sJson.children as Record<string, unknown>[]) : [];
        const rawGroups = children.length > 0 ? children : [sJson];
        for (const g of rawGroups) {
          const stObj = (g.standings ?? {}) as Record<string, unknown>;
          const entriesRaw = Array.isArray(stObj.entries) ? (stObj.entries as Record<string, unknown>[]) : [];
          const mapped = entriesRaw.map((entry, idx) => {
            const tm = (entry.team ?? {}) as Record<string, unknown>;
            const tmName = String(tm.displayName ?? tm.name ?? `Takım ${idx + 1}`);
            const statsArr = Array.isArray(entry.stats) ? (entry.stats as Record<string, unknown>[]) : [];
            const getNum = (statName: string, def = 0): number => {
              const found = statsArr.find((st) => String(st.name ?? '').toLowerCase() === statName.toLowerCase());
              if (!found) return def;
              const v = typeof found.value === 'number' ? found.value : parseFloat(String(found.value ?? def));
              return Number.isFinite(v) ? v : def;
            };
            const wins = Math.round(getNum('wins'));
            const draws = Math.round(getNum('ties'));
            const losses = Math.round(getNum('losses'));
            const played = Math.round(getNum('gamesPlayed', wins + draws + losses));
            const goalsFor = Math.round(getNum('pointsFor'));
            const goalsAgainst = Math.round(getNum('pointsAgainst'));
            const goalDiff = Math.round(getNum('pointDifferential', goalsFor - goalsAgainst));
            const points = Math.round(getNum('points', wins * 3 + draws));
            const rawRank = getNum('rank', getNum('playoffSeed', idx + 1));
            const note = (entry.note ?? {}) as Record<string, unknown>;
            return {
              rank: rawRank > 0 ? Math.round(rawRank) : idx + 1,
              teamId: String(tm.id ?? tmName),
              teamName: tmName,
              abbreviation: String(tm.abbreviation ?? tmName.slice(0, 3)).toUpperCase(),
              primaryColor: sanitizeHex(tm.color, '#1E293B'),
              secondaryColor: sanitizeHex(tm.alternateColor, '#F8FAFC'),
              logo: extractTeamLogo(tm, sport),
              played,
              wins,
              draws,
              losses,
              goalsFor,
              goalsAgainst,
              goalDiff,
              points,
              noteColor: note.color ? sanitizeHex(note.color, '#64748B') : undefined,
              noteLabel: note.description ? translateStandingNote(String(note.description)) : undefined,
            };
          });
          mapped.sort((a, b) => a.rank - b.rank || b.points - a.points);
          const foundTeam = mapped.find(
            (e) => e.teamId === teamId || e.teamName.toLowerCase() === tName.toLowerCase()
          );
          if (foundTeam) {
            standings = mapped;
            leagueRank = foundTeam.rank;
            if (foundTeam.played > 0) {
              pointsPerGame = Math.round((foundTeam.points / foundTeam.played) * 100) / 100;
            }
            break;
          }
          if (standings.length === 0 && mapped.length > 0) standings = mapped;
        }
      }

      if (pointsPerGame === undefined && previousMatches.length > 0) {
        let pts = 0;
        for (const m of previousMatches) {
          if (m.result === 'W') pts += 3;
          else if (m.result === 'D') pts += 1;
        }
        pointsPerGame = Math.round((pts / previousMatches.length) * 100) / 100;
      }

      if (!formation && sport === 'soccer') {
        const defs = squad.filter((p) => p.position === 'Defans').length;
        const mids = squad.filter((p) => p.position === 'Orta Saha').length;
        const fwds = squad.filter((p) => p.position === 'Forvet').length;
        if (defs >= 3 && mids >= 3 && fwds >= 1) {
          formation = fwds >= 3 ? '4-3-3' : defs >= 5 ? '3-4-2-1' : '4-2-3-1';
        }
      }

      const news: Array<{ id: string; title: string; summary: string; dateLabel: string; source: string }> = [];
      if (newsRes.status === 'fulfilled') {
        const articles = Array.isArray(newsRes.value.articles)
          ? (newsRes.value.articles as Record<string, unknown>[])
          : [];
        for (const a of articles.slice(0, 6)) {
          const title = String(a.headline ?? a.title ?? '').trim();
          const summary = String(a.description ?? '').trim();
          if (!title) continue;
          const pub = a.published ? String(a.published) : '';
          let dateLabel = 'Güncel';
          if (pub) {
            try {
              dateLabel = new Date(pub).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
            } catch {
              dateLabel = 'Güncel';
            }
          }
          news.push({
            id: String(a.dataSourceIdentifier ?? a.id ?? title).slice(0, 48),
            title,
            summary: summary || 'Takım gündeminden güncel gelişme.',
            dateLabel,
            source: 'Spor Basını',
          });
        }
      }

      res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
      res.status(200).json({
        team: {
          id: teamId,
          name: tName,
          shortName: String(teamObj.shortDisplayName ?? tName),
          abbreviation: String(teamObj.abbreviation ?? tName.slice(0, 3)).toUpperCase(),
          sport,
          league,
          leagueName,
          primaryColor,
          secondaryColor,
          logo: extractTeamLogo(teamObj, sport, teamId),
        },
        recordSummary: teamObj.recordSummary ? String(teamObj.recordSummary) : undefined,
        standingSummary: teamObj.standingSummary ? String(teamObj.standingSummary) : undefined,
        coachName,
        formation,
        pointsPerGame,
        leagueRank,
        standings: standings.slice(0, 24),
        squad: squad.slice(0, 40),
        news,
        previousMatches: previousMatches.slice(0, 12),
        upcomingMatches: upcomingMatches.slice(0, 12),
      });
      return;
    }

    if (route === 'match') {
      const sportRaw = getQueryParam(req, 'sport').toLowerCase();
      const league = getQueryParam(req, 'league').toLowerCase();
      const eventId = getQueryParam(req, 'eventId').trim();
      if (
        !VALID_SPORTS.has(sportRaw) ||
        !/^[a-z0-9._-]{2,45}$/i.test(league) ||
        league.includes('..') ||
        !/^\d{1,15}$/.test(eventId)
      ) {
        res.status(400).json({ error: 'Geçersiz maç parametresi.' });
        return;
      }
      const sport = sportRaw as SportKey;
      const json = await fetchJson(
        `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/summary?event=${encodeURIComponent(eventId)}`,
        8500
      );
      const header = (json.header ?? {}) as Record<string, unknown>;
      const comps = Array.isArray(header.competitions) ? (header.competitions as Record<string, unknown>[]) : [];
      const hComp = comps[0] ?? {};
      const headerCompetitors = Array.isArray(hComp.competitors)
        ? (hComp.competitors as Record<string, unknown>[])
        : [];
      const homeHeader = headerCompetitors.find((c) => c.homeAway === 'home') ?? headerCompetitors[0];
      const awayHeader = headerCompetitors.find((c) => c.homeAway === 'away') ?? headerCompetitors[1];
      const homeId = String(homeHeader?.id ?? '');
      const awayId = String(awayHeader?.id ?? '');
      const status = (hComp.status ?? {}) as Record<string, unknown>;
      const stateRaw = String(((status.type ?? {}) as Record<string, unknown>).state ?? 'pre');
      const state: 'pre' | 'in' | 'post' = stateRaw === 'in' || stateRaw === 'post' ? stateRaw : 'pre';
      const gameInfo = (json.gameInfo ?? {}) as Record<string, unknown>;
      const venueObj = (gameInfo.venue ?? {}) as Record<string, unknown>;
      const venueAddr = (venueObj.address ?? {}) as Record<string, unknown>;
      const rawOfficials = Array.isArray(gameInfo.officials)
        ? (gameInfo.officials as Record<string, unknown>[])
        : [];
      const officials = rawOfficials.map((o) => String(o.displayName ?? '')).filter(Boolean).slice(0, 6);

      const rawKeyEvents = Array.isArray(json.keyEvents)
        ? (json.keyEvents as Record<string, unknown>[])
        : Array.isArray(json.plays)
          ? (json.plays as Record<string, unknown>[]).slice(-30)
          : [];
      const seenEventKeys = new Set<string>();
      const events = rawKeyEvents
        .map((ke, idx) => {
          const typeObj = (ke.type ?? {}) as Record<string, unknown>;
          const clockObj = (ke.clock ?? {}) as Record<string, unknown>;
          const teamObj = (ke.team ?? {}) as Record<string, unknown>;
          const participants = Array.isArray(ke.participants)
            ? (ke.participants as Record<string, unknown>[])
            : [];
          const athlete = (participants[0]?.athlete ?? {}) as Record<string, unknown>;
          const playerName = athlete.displayName ? String(athlete.displayName) : undefined;
          const tId = String(teamObj.id ?? '');
          const teamSide: 'home' | 'away' | 'neutral' =
            tId && tId === homeId ? 'home' : tId && tId === awayId ? 'away' : 'neutral';
          const rawType = String(typeObj.text ?? '').toLowerCase();
          const fullText = typeof ke.text === 'string' ? ke.text.trim() : '';
          const shortText = typeof ke.shortText === 'string' ? ke.shortText.trim() : '';
          // Prefer full text because ESPN truncates shortText at ~32 chars
          const rawMessage = fullText || shortText || String(typeObj.text ?? (playerName || ''));
          if (!rawMessage) return null;
          // Skip redundant generic delay entries that carry no player/detail
          if (!fullText && !shortText && (rawType === 'start delay' || rawType === 'end delay')) {
            return null;
          }
          const minute = String(clockObj.displayValue ?? '');
          const dedupeKey = `${minute}|${rawMessage.toLowerCase()}`;
          if (seenEventKeys.has(dedupeKey)) return null;
          seenEventKeys.add(dedupeKey);

          let type = 'info';
          if (rawType.includes('own goal')) type = 'own_goal';
          else if (rawType.includes('penalty') && rawType.includes('goal')) type = 'penalty';
          else if (rawType.includes('goal')) type = 'goal';
          else if (rawType.includes('red card')) type = 'red_card';
          else if (rawType.includes('yellow card')) type = 'yellow_card';
          else if (rawType.includes('substitution')) type = 'substitution';
          else if (rawType.includes('corner')) type = 'corner';
          else if (rawType.includes('shot') || rawType.includes('attempt')) type = 'shot';
          return {
            id: `${eventId}-ev-${idx}`,
            minute,
            text: rawMessage,
            type,
            teamSide,
            player: playerName,
          };
        })
        .filter((ev): ev is NonNullable<typeof ev> => ev !== null)
        .reverse()
        .slice(0, 30);

      const boxscore = (json.boxscore ?? {}) as Record<string, unknown>;
      const teamsStats = Array.isArray(boxscore.teams) ? (boxscore.teams as Record<string, unknown>[]) : [];
      const homeStatsEntry =
        teamsStats.find((t) => String(((t.team ?? {}) as Record<string, unknown>).id ?? '') === homeId) ??
        teamsStats[0];
      const awayStatsEntry =
        teamsStats.find((t) => String(((t.team ?? {}) as Record<string, unknown>).id ?? '') === awayId) ??
        teamsStats[1];
      const homeStatList = Array.isArray(homeStatsEntry?.statistics)
        ? (homeStatsEntry.statistics as Record<string, unknown>[])
        : [];
      const awayStatList = Array.isArray(awayStatsEntry?.statistics)
        ? (awayStatsEntry.statistics as Record<string, unknown>[])
        : [];
      const awayByName = new Map<string, string>();
      for (const s of awayStatList) awayByName.set(String(s.name ?? s.label ?? ''), String(s.displayValue ?? '0'));
      const stats = homeStatList
        .map((s) => {
          const key = String(s.name ?? s.label ?? '');
          const label = STAT_LABELS_TR[key];
          if (!label) return null;
          const hv = String(s.displayValue ?? '0');
          const av = awayByName.get(key) ?? '0';
          const hn = parseFloat(hv.replace(/[^0-9.]/g, '')) || 0;
          const an = parseFloat(av.replace(/[^0-9.]/g, '')) || 0;
          const total = hn + an;
          return {
            label,
            homeValue: hv,
            awayValue: av,
            homePercent: total > 0 ? Math.round((hn / total) * 100) : 50,
            awayPercent: total > 0 ? Math.round((an / total) * 100) : 50,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
        .slice(0, 16);

      const quickStats = extractQuickStats(homeStatList, awayStatList);

      const parseRoster = (rosterEntry: Record<string, unknown> | undefined) => {
        const rawList = Array.isArray(rosterEntry?.roster)
          ? (rosterEntry.roster as Record<string, unknown>[])
          : [];
        return rawList.map((p, idx) => {
          const athlete = (p.athlete ?? {}) as Record<string, unknown>;
          const pos = (p.position ?? {}) as Record<string, unknown>;
          const pStats = Array.isArray(p.stats) ? (p.stats as Record<string, unknown>[]) : [];
          const getStat = (n: string) => {
            const s = pStats.find((x) => String(x.name ?? '') === n);
            return typeof s?.value === 'number' ? s.value : 0;
          };
          return {
            id: String(athlete.id ?? idx),
            name: String(athlete.displayName ?? athlete.fullName ?? 'Oyuncu'),
            shortName: String(athlete.shortName ?? athlete.displayName ?? 'Oyuncu'),
            jersey: String(p.jersey ?? '-'),
            position: translatePositionShort(String(pos.displayName ?? pos.name ?? pos.abbreviation ?? '')),
            starter: p.starter === true,
            subbedIn: p.subbedIn === true,
            subbedOut: p.subbedOut === true,
            goals: getStat('totalGoals') + getStat('points'),
            assists: getStat('goalAssists') + getStat('assists'),
            yellowCards: getStat('yellowCards'),
            redCards: getStat('redCards'),
          };
        });
      };

      const rostersRaw = Array.isArray(json.rosters) ? (json.rosters as Record<string, unknown>[]) : [];
      const homeRosterEntry =
        rostersRaw.find(
          (r) => r.homeAway === 'home' || String(((r.team ?? {}) as Record<string, unknown>).id ?? '') === homeId
        ) ?? rostersRaw[0];
      const awayRosterEntry =
        rostersRaw.find(
          (r) => r.homeAway === 'away' || String(((r.team ?? {}) as Record<string, unknown>).id ?? '') === awayId
        ) ?? rostersRaw[1];

      const extractStanding = (stObj: Record<string, unknown> | undefined, teamId: string) => {
        const groups = Array.isArray(stObj?.groups) ? (stObj.groups as Record<string, unknown>[]) : [];
        for (const g of groups) {
          const st = (g.standings ?? {}) as Record<string, unknown>;
          const entries = Array.isArray(st.entries) ? (st.entries as Record<string, unknown>[]) : [];
          const found = entries.find((e) => String(e.id ?? '') === teamId);
          if (found) {
            const stArr = Array.isArray(found.stats) ? (found.stats as Record<string, unknown>[]) : [];
            const getS = (n: string) => {
              const item = stArr.find((x) => String(x.name ?? '') === n);
              return typeof item?.value === 'number'
                ? item.value
                : parseInt(String(item?.displayValue ?? '0'), 10) || 0;
            };
            return {
              teamId,
              teamName: String(found.team ?? ''),
              rank: getS('rank') || null,
              played: getS('gamesPlayed'),
              wins: getS('wins'),
              draws: getS('ties'),
              losses: getS('losses'),
              goalDiff: getS('pointDifferential'),
              points: getS('points'),
            };
          }
        }
        return null;
      };

      const extractLastFive = (arr: unknown, teamId: string) => {
        if (!Array.isArray(arr)) return [];
        const entry = (arr as Record<string, unknown>[]).find(
          (x) => String(((x.team ?? {}) as Record<string, unknown>).id ?? '') === teamId
        );
        const evs = Array.isArray(entry?.events) ? (entry.events as Record<string, unknown>[]) : [];
        return evs.slice(0, 5).map((ev, idx) => {
          const opp = (ev.opponent ?? {}) as Record<string, unknown>;
          const resRaw = String(ev.gameResult ?? 'D').toUpperCase();
          return {
            id: String(ev.id ?? `l5-${idx}`),
            date: String(ev.gameDate ?? ''),
            opponent: String(opp.displayName ?? opp.name ?? 'Rakip'),
            score: String(ev.score ?? '-'),
            result: resRaw === 'W' || resRaw === 'L' ? resRaw : 'D',
            homeAway: ev.atVs === '@' ? 'A' : 'H',
            league: String(ev.leagueAbbreviation ?? ev.leagueName ?? ''),
          };
        });
      };

      const standingsObj = json.standings as Record<string, unknown> | undefined;
      const realOdds = extractBettingOdds(json.odds ?? json.pickcenter, sport);
      const winProb = computeWinProbabilities(sport, state, null, null, 0, realOdds);
      const odds = realOdds ?? estimateFallbackOdds(winProb, sport);
      const now = Date.now();

      res.setHeader('Cache-Control', 's-maxage=18, stale-while-revalidate=45');
      res.status(200).json({
        id: eventId,
        sport,
        leagueSlug: league,
        venue: venueObj.fullName ? String(venueObj.fullName) : undefined,
        city: venueAddr.city ? String(venueAddr.city) : undefined,
        attendance: typeof gameInfo.attendance === 'number' ? gameInfo.attendance : undefined,
        officials,
        events,
        commentary: events.slice(0, 20).map((e, i) => ({
          id: `c-${i}`,
          minute: e.minute,
          text: e.text,
          type:
            e.type === 'goal' || e.type === 'penalty' || e.type === 'own_goal'
              ? 'goal'
              : e.type === 'yellow_card' || e.type === 'red_card'
                ? 'card'
                : e.type === 'substitution'
                  ? 'sub'
                  : e.type === 'corner'
                    ? 'corner'
                    : e.type === 'shot'
                      ? 'shot'
                      : 'info',
          teamSide: e.teamSide,
        })),
        stats,
        quickStats,
        xg: null,
        homeRoster: parseRoster(homeRosterEntry),
        awayRoster: parseRoster(awayRosterEntry),
        homeStanding: extractStanding(standingsObj, homeId),
        awayStanding: extractStanding(standingsObj, awayId),
        homeLastFive: extractLastFive(json.lastFiveGames, homeId),
        awayLastFive: extractLastFive(json.lastFiveGames, awayId),
        odds,
        winProb,
        tips: [],
        simulation: {
          zone: state === 'in' ? 'attack' : 'midfield',
          attackingSide: 'neutral',
          ballX: 50,
          ballY: 50,
          labelTr: state === 'in' ? 'Oyun Sürüyor' : state === 'post' ? 'Maç Sona Erdi' : 'Santra Bekleniyor',
          labelEn: state === 'in' ? 'In Play' : state === 'post' ? 'Full Time' : 'Awaiting Kickoff',
          detailTr:
            state === 'post'
              ? 'Karşılaşma tamamlandı.'
              : state === 'in'
                ? `${translateLeagueName(league, league)} canlı karşılaşma sürüyor.`
                : 'Maç başlamadan önce top orta noktada.',
          detailEn:
            state === 'post'
              ? 'The match has concluded.'
              : state === 'in'
                ? `${translateLeagueName(league, league)} live match in progress.`
                : 'Ball is on the center spot before kick-off.',
          possessionHome: quickStats?.homePossession ?? 50,
        },
        dangerLevel: 'none',
        fetchedAt: now,
      });
      return;
    }

    res.status(404).json({ error: 'Bulunamadı.' });
  } catch {
    res.status(502).json({ error: 'Canlı spor verisi şu anda alınamadı.' });
  }
}
