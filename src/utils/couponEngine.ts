import type { Lang, MatchSummaryCard } from '../types/match';

export type CouponRiskMode = 'banko' | 'riskli' | 'surpriz' | 'bonus';

export interface CouponPickCandidate {
  id: string;
  matchId: string;
  match: MatchSummaryCard;
  market: string;
  pick: string;
  odds: number;
  oddsEstimated: boolean;
  confidence: number; // 0..95 realistic statistical probability %
  scoreValue: number; // ranking score based on risk mode
  reasonTr: string;
  reasonEn: string;
}

export interface MatchCouponAnalysis {
  match: MatchSummaryCard;
  candidates: CouponPickCandidate[];
  bestByMode: Record<CouponRiskMode, CouponPickCandidate | null>;
}

export interface SavedCoupon {
  id: string;
  createdAt: string;
  dateStr: string;
  riskMode: CouponRiskMode;
  stake: number;
  totalOdds: number;
  avgConfidence: number;
  items: Array<{
    matchId: string;
    homeName: string;
    awayName: string;
    leagueName: string;
    market: string;
    pick: string;
    odds: number;
    confidence: number;
  }>;
}

export const COUPON_MODE_META: Record<
  CouponRiskMode,
  {
    labelTr: string;
    labelEn: string;
    shortTr: string;
    shortEn: string;
    descTr: string;
    descEn: string;
    defaultCount: number;
    targetMinOdds: number | null;
    accentColor: string;
    softBg: string;
  }
> = {
  banko: {
    labelTr: 'Banko Kupon',
    labelEn: 'Banker Coupon',
    shortTr: 'Banko',
    shortEn: 'Banker',
    descTr: 'Yüksek ihtimalli, 1.50 – 2.00 oran bandına yakın ideal kazanç kuponu',
    descEn: 'High-probability picks targeting 1.50 – 2.00 combined multiplier odds',
    defaultCount: 2,
    targetMinOdds: 1.5,
    accentColor: '#16A34A',
    softBg: 'rgba(22, 163, 74, 0.12)',
  },
  riskli: {
    labelTr: 'Riskli Kupon',
    labelEn: 'Risky Coupon',
    shortTr: 'Riskli',
    shortEn: 'Risky',
    descTr: 'Gelmesi olası ama orta riskli, tatmin edici oranlı seçimler',
    descEn: 'Plausible medium-risk picks with solid odds',
    defaultCount: 4,
    targetMinOdds: null,
    accentColor: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
  },
  surpriz: {
    labelTr: 'Sürpriz Kupon',
    labelEn: 'Surprise Coupon',
    shortTr: 'Sürpriz',
    shortEn: 'Surprise',
    descTr: 'Gelmesi olası ama zor · 75+ oran hedefli sürpriz kombine',
    descEn: 'Possible yet tough upsets · 75+ total odds target',
    defaultCount: 5,
    targetMinOdds: 75,
    accentColor: '#DC2626',
    softBg: 'rgba(220, 38, 38, 0.12)',
  },
  bonus: {
    labelTr: 'Bonus Kupon',
    labelEn: 'Bonus Mega Coupon',
    shortTr: 'Bonus',
    shortEn: 'Bonus',
    descTr: 'Çok büyük oranlı sürpriz kombine · Ultra yüksek kazanç senaryosu',
    descEn: 'Mega-odds longshot combo for huge potential returns',
    defaultCount: 6,
    targetMinOdds: 300,
    accentColor: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.12)',
  },
};

const SAVED_COUPONS_KEY = 'golebak_saved_coupons_v1';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function roundOdd(v: number): number {
  return Math.round(clamp(v, 1.05, 25.0) * 100) / 100;
}

function fairOddFromProb(probPct: number, margin = 0.93): number {
  const p = clamp(probPct / 100, 0.04, 0.94);
  return roundOdd(margin / p);
}

function cleanName(raw: string): string {
  return raw.replace(/^[@\s]+/, '').trim();
}

function seededOffset(str: string, seed: number): number {
  if (seed === 0) return 0;
  let h = seed * 2654435761;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 1597334677);
  }
  const norm = ((h >>> 0) % 1000) / 1000;
  return (norm - 0.5) * 14;
}

export function analyzeMatchForCoupon(match: MatchSummaryCard): MatchCouponAnalysis {
  const candidates: CouponPickCandidate[] = [];
  const odds = match.odds;
  const isSoccer = match.sport === 'soccer';
  const home = cleanName(match.home.name);
  const away = cleanName(match.away.name);
  const totalGoals = (match.home.scoreNum ?? 0) + (match.away.scoreNum ?? 0);
  const isLive = match.state === 'in';
  const goalDiff = (match.home.scoreNum ?? 0) - (match.away.scoreNum ?? 0);

  let p1 = match.winProb.homePct;
  let pX = isSoccer ? match.winProb.drawPct : 0;
  let p2 = match.winProb.awayPct;

  if (odds && odds.ms1 && odds.ms2 && odds.ms1 > 1 && odds.ms2 > 1) {
    const inv1 = 1 / odds.ms1;
    const inv2 = 1 / odds.ms2;
    const invX = isSoccer && odds.msX && odds.msX > 1 ? 1 / odds.msX : 0;
    const sum = inv1 + invX + inv2;
    if (sum > 0) {
      const o1 = (inv1 / sum) * 100;
      const oX = (invX / sum) * 100;
      const o2 = (inv2 / sum) * 100;
      p1 = o1 * 0.65 + match.winProb.homePct * 0.35;
      pX = isSoccer ? oX * 0.65 + match.winProb.drawPct * 0.35 : 0;
      p2 = o2 * 0.65 + match.winProb.awayPct * 0.35;
    }
  }

  if (isLive) {
    if (goalDiff >= 2) {
      p1 = clamp(p1 + 14, 6, 93);
      p2 = clamp(p2 - 12, 3, 80);
    } else if (goalDiff <= -2) {
      p2 = clamp(p2 + 14, 6, 93);
      p1 = clamp(p1 - 12, 3, 80);
    } else if (goalDiff === 1) {
      p1 = clamp(p1 + 7, 8, 90);
      p2 = clamp(p2 - 6, 4, 80);
    } else if (goalDiff === -1) {
      p2 = clamp(p2 + 7, 8, 90);
      p1 = clamp(p1 - 6, 4, 80);
    }
  }

  const pTotal = p1 + pX + p2 || 100;
  p1 = (p1 / pTotal) * 100;
  pX = (pX / pTotal) * 100;
  p2 = (p2 / pTotal) * 100;

  const pushCandidate = (c: Omit<CouponPickCandidate, 'scoreValue' | 'id' | 'matchId' | 'match'>) => {
    candidates.push({
      ...c,
      id: `${match.id}:${c.market}:${c.pick}`,
      matchId: match.id,
      match,
      confidence: Math.round(clamp(c.confidence, 8, 93)),
      odds: roundOdd(c.odds),
      scoreValue: 0,
    });
  };

  // Standard MS 1 / MS 2 (include even lower-prob sides for Sürpriz / Bonus!)
  const odd1 = odds?.ms1 && odds.ms1 > 1.04 ? odds.ms1 : fairOddFromProb(p1);
  const odd2 = odds?.ms2 && odds.ms2 > 1.04 ? odds.ms2 : fairOddFromProb(p2);
  pushCandidate({
    market: 'MS',
    pick: 'MS 1',
    odds: odd1,
    oddsEstimated: !(odds?.ms1 && odds.ms1 > 1.04),
    confidence: p1,
    reasonTr:
      p1 >= 52
        ? `${home} saha ve oran avantajıyla öne çıkıyor (%${Math.round(p1)}).`
        : `${home} sürpriz galibiyet ihtimali taşıyor (%${Math.round(p1)}).`,
    reasonEn:
      p1 >= 52
        ? `${home} leads in win probability (${Math.round(p1)}%).`
        : `${home} offers upset home win potential (${Math.round(p1)}%).`,
  });

  pushCandidate({
    market: 'MS',
    pick: 'MS 2',
    odds: odd2,
    oddsEstimated: !(odds?.ms2 && odds.ms2 > 1.04),
    confidence: p2,
    reasonTr:
      p2 >= 52
        ? `${away} deplasmanda güçlü favori konumunda (%${Math.round(p2)}).`
        : `${away} deplasmanda sürpriz yapabilecek potansiyelde (%${Math.round(p2)}).`,
    reasonEn:
      p2 >= 52
        ? `${away} is favored away (${Math.round(p2)}%).`
        : `${away} carries away upset potential (${Math.round(p2)}%).`,
  });

  // Soccer Draw (MS X) — goldmine for Sürpriz / Bonus!
  if (isSoccer && pX >= 14) {
    const oddX = odds?.msX && odds.msX > 1.04 ? odds.msX : fairOddFromProb(pX);
    pushCandidate({
      market: 'MS',
      pick: 'MS X (Beraberlik)',
      odds: oddX,
      oddsEstimated: !(odds?.msX && odds.msX > 1.04),
      confidence: pX,
      reasonTr: `Dengeli veya sürprize açık maçta beraberlik (%${Math.round(pX)}).`,
      reasonEn: `Tight or upset-prone matchup favors the draw (${Math.round(pX)}%).`,
    });
  }

  // Double Chance (1X / X2) for Banko low-risk picks
  if (isSoccer) {
    const p1X = p1 + pX;
    const pX2 = pX + p2;
    if (p1X >= 66 && p1 >= p2 - 4) {
      pushCandidate({
        market: 'ÇŞ',
        pick: '1X Çifte Şans',
        odds: fairOddFromProb(p1X, 0.94),
        oddsEstimated: true,
        confidence: p1X,
        reasonTr: `${home} yenilmezlik olasılığı çok yüksek (%${Math.round(p1X)}); riski en aza indirir.`,
        reasonEn: `${home} win-or-draw chance is very strong (${Math.round(p1X)}%).`,
      });
    }
    if (pX2 >= 66 && p2 > p1) {
      pushCandidate({
        market: 'ÇŞ',
        pick: 'X2 Çifte Şans',
        odds: fairOddFromProb(pX2, 0.94),
        oddsEstimated: true,
        confidence: pX2,
        reasonTr: `${away} kaybetmeme eğiliminde (%${Math.round(pX2)}); banko odaklı tercih.`,
        reasonEn: `${away} draw-or-win probability is high (${Math.round(pX2)}%).`,
      });
    }
  }

  // Over / Under totals
  if (odds && odds.totalLine !== null && odds.over && odds.under && odds.over > 1.04 && odds.under > 1.04) {
    const line = odds.totalLine;
    const invO = 1 / odds.over;
    const invU = 1 / odds.under;
    const pOver = (invO / (invO + invU)) * 100;
    const pUnder = 100 - pOver;

    if (!(isLive && totalGoals > line)) {
      pushCandidate({
        market: 'A/Ü',
        pick: `${line} Üst`,
        odds: odds.over,
        oddsEstimated: false,
        confidence: isLive && totalGoals >= line - 0.5 ? clamp(pOver + 10, 40, 92) : pOver,
        reasonTr: `Maç temposu ${line} gol üzerini destekliyor (%${Math.round(pOver)}).`,
        reasonEn: `Scoring pace supports over ${line} (${Math.round(pOver)}%).`,
      });
    }
    if (!(isLive && totalGoals >= line)) {
      pushCandidate({
        market: 'A/Ü',
        pick: `${line} Alt`,
        odds: odds.under,
        oddsEstimated: false,
        confidence: pUnder,
        reasonTr: `Düşük skor beklentisi ${line} Alt seçeneğini öne çıkarıyor (%${Math.round(pUnder)}).`,
        reasonEn: `Tight pace supports under ${line} (${Math.round(pUnder)}%).`,
      });
    }
  }

  // BTTS (KG Var / Yok)
  if (isSoccer && odds && odds.bttsYes && odds.bttsNo && odds.bttsYes > 1.04 && odds.bttsNo > 1.04) {
    const invY = 1 / odds.bttsYes;
    const invN = 1 / odds.bttsNo;
    const pYes = (invY / (invY + invN)) * 100;
    const pNo = 100 - pYes;
    const bothScored = (match.home.scoreNum ?? 0) > 0 && (match.away.scoreNum ?? 0) > 0;

    if (!bothScored) {
      pushCandidate({
        market: 'KG',
        pick: 'KG Var',
        odds: odds.bttsYes,
        oddsEstimated: false,
        confidence: pYes,
        reasonTr: `Karşılıklı gol ihtimali istatistiksel olarak güçlü (%${Math.round(pYes)}).`,
        reasonEn: `Both teams show scoring probability (${Math.round(pYes)}%).`,
      });
      pushCandidate({
        market: 'KG',
        pick: 'KG Yok',
        odds: odds.bttsNo,
        oddsEstimated: false,
        confidence: pNo,
        reasonTr: `En az bir takımın gol bulamama olasılığı (%${Math.round(pNo)}).`,
        reasonEn: `Chance one team stays scoreless (${Math.round(pNo)}%).`,
      });
    }
  }

  // Derived HT/FT (İY/MS) high-odds options for Sürpriz & Bonus coupons (pre-match soccer only)
  if (isSoccer && match.state === 'pre') {
    const pX1 = clamp(p1 * 0.42 + pX * 0.12, 10, 34);
    const pX2 = clamp(p2 * 0.42 + pX * 0.12, 9, 32);
    const p12 = clamp(p2 * 0.22 + (p1 >= 45 ? 4 : 2), 6, 16);
    const p21 = clamp(p1 * 0.22 + (p2 >= 40 ? 4 : 2), 6, 16);

    pushCandidate({
      market: 'İY/MS',
      pick: 'İY/MS X/1',
      odds: fairOddFromProb(pX1, 0.88),
      oddsEstimated: true,
      confidence: pX1,
      reasonTr: `İlk yarı dengeli geçip ikinci yarıda ${home} üstünlüğü senaryosu.`,
      reasonEn: `Level first half followed by second-half ${home} push.`,
    });
    pushCandidate({
      market: 'İY/MS',
      pick: 'İY/MS X/2',
      odds: fairOddFromProb(pX2, 0.88),
      oddsEstimated: true,
      confidence: pX2,
      reasonTr: `İlk yarı beraberlik, maç sonu ${away} galibiyeti yüksek oranlı senaryo.`,
      reasonEn: `Level at the break, ${away} wins full time.`,
    });

    // Bold comeback combos strictly for Bonus mega-odds coupons
    if (p1 >= 34 && p2 >= 24) {
      pushCandidate({
        market: 'İY/MS',
        pick: 'İY/MS 2/1',
        odds: clamp(fairOddFromProb(p21, 0.85), 9.5, 24.0),
        oddsEstimated: true,
        confidence: p21,
        reasonTr: `${away} önde kapatsa da ${home} geri dönüşü — dev oranlı bonus senaryo.`,
        reasonEn: `${home} comeback win from behind — mega-odds bonus scenario.`,
      });
    } else if (p2 >= 34 && p1 >= 24) {
      pushCandidate({
        market: 'İY/MS',
        pick: 'İY/MS 1/2',
        odds: clamp(fairOddFromProb(p12, 0.85), 9.5, 24.0),
        oddsEstimated: true,
        confidence: p12,
        reasonTr: `${home} önde kapatsa da ${away} geri dönüşü — dev oranlı bonus senaryo.`,
        reasonEn: `${away} comeback win from behind — mega-odds bonus scenario.`,
      });
    }
  }

  const pickBest = (mode: CouponRiskMode): CouponPickCandidate | null => {
    if (candidates.length === 0) return null;
    const scored = candidates.map((c) => {
      let s = 0;
      if (mode === 'banko') {
        // High probability + realistic multiplier odds (target individual legs ~1.25-1.55 so 2-3 legs hit 1.50-2.00)
        const htftPenalty = c.market === 'İY/MS' ? -100 : 0;
        const drawPenalty = c.pick.includes('MS X') ? -30 : 0;
        const idealRangeBonus = c.odds >= 1.25 && c.odds <= 1.65 ? 18 : c.odds < 1.15 ? -10 : -4;
        s =
          c.confidence * 1.45 +
          idealRangeBonus -
          Math.abs(c.odds - 1.42) * 20 +
          (c.oddsEstimated ? -2 : 6) +
          htftPenalty +
          drawPenalty;
      } else if (mode === 'riskli') {
        // Gelmesi olası ama orta riskli: sweet spot odds 1.65 - 2.65 with decent probability
        const htftPenalty = c.market === 'İY/MS' ? -35 : 0;
        const sweetOddsBonus =
          c.odds >= 1.65 && c.odds <= 2.65
            ? 24
            : c.odds > 2.65 && c.odds <= 3.3
              ? 10
              : -12;
        s =
          c.confidence * 1.05 +
          sweetOddsBonus +
          (c.oddsEstimated ? -3 : 6) +
          htftPenalty;
      } else if (mode === 'surpriz') {
        // Gelmesi olası ama zor · 75+ total odds target (odds ~2.40 - 4.80 per leg)
        const sweetOddsBonus =
          c.odds >= 2.35 && c.odds <= 4.9
            ? 34
            : c.odds > 4.9 && c.odds <= 7.5
              ? 16
              : -18;
        s =
          c.confidence * 0.88 +
          sweetOddsBonus +
          (c.pick.includes('MS X') ? 10 : 0) +
          (c.market === 'İY/MS' && (c.pick.includes('X/') ) ? 12 : 0) -
          (c.odds < 2.0 ? 25 : 0);
      } else {
        // Bonus: çok büyük oranlı sürpriz kombine (odds 3.00 - 20.00!)
        const megaOddsBonus =
          c.odds >= 3.2 && c.odds <= 16.0
            ? 42
            : c.odds > 16.0
              ? 28
              : c.odds >= 2.4
                ? 10
                : -35;
        s =
          c.confidence * 0.55 +
          megaOddsBonus +
          (c.market === 'İY/MS' ? 18 : 0) +
          (c.pick.includes('MS X') ? 8 : 0);
      }
      return { c, s };
    });
    scored.sort((a, b) => b.s - a.s);
    return { ...scored[0].c, scoreValue: scored[0].s };
  };

  return {
    match,
    candidates: [...candidates].sort((a, b) => b.confidence - a.confidence),
    bestByMode: {
      banko: pickBest('banko'),
      riskli: pickBest('riskli'),
      surpriz: pickBest('surpriz'),
      bonus: pickBest('bonus'),
    },
  };
}

export function buildDailyCoupon(params: {
  matches: MatchSummaryCard[];
  riskMode: CouponRiskMode;
  targetCount: number;
  onlyUpcomingOrLive: boolean;
  shuffleSeed: number;
}): {
  selected: CouponPickCandidate[];
  analyses: MatchCouponAnalysis[];
  fallbackUsedAllMatches: boolean;
  targetMet: boolean;
} {
  const { matches, riskMode, targetCount, onlyUpcomingOrLive, shuffleSeed } = params;
  const meta = COUPON_MODE_META[riskMode];

  const activePool = onlyUpcomingOrLive
    ? matches.filter((m) => m.state === 'pre' || m.state === 'in')
    : matches;

  const fallbackUsedAllMatches = onlyUpcomingOrLive && activePool.length < Math.min(2, targetCount);
  const pool = fallbackUsedAllMatches ? matches : activePool;

  const analyses = pool
    .map((m) => analyzeMatchForCoupon(m))
    .filter((a) => a.candidates.length > 0);

  const scoredPool = analyses
    .map((a) => {
      const base = a.bestByMode[riskMode];
      if (!base) return null;
      const hasOddsBonus = a.match.odds && (a.match.odds.ms1 || a.match.odds.ms2) ? 8 : 0;
      const soccerBonus = a.match.sport === 'soccer' ? 3 : 0;
      const jitter = seededOffset(base.id, shuffleSeed);
      return {
        ...base,
        scoreValue: base.scoreValue + hasOddsBonus + soccerBonus + jitter,
      };
    })
    .filter((x): x is CouponPickCandidate => x !== null)
    .sort((a, b) => b.scoreValue - a.scoreValue);

  const selected = scoredPool.slice(0, clamp(targetCount, 1, 10));

  // For Sürpriz (75+ odds) and Bonus (300+ odds), auto-upgrade legs or append matches
  // if needed so the coupon genuinely reaches the promised high-odds range!
  if (meta.targetMinOdds !== null && selected.length > 0) {
    const calcTotal = (arr: CouponPickCandidate[]) =>
      arr.reduce((acc, item) => acc * item.odds, 1);

    let total = calcTotal(selected);

    // Step 1: Try upgrading existing legs to slightly higher-odds candidates on the same match
    if (total < meta.targetMinOdds) {
      const maxLegOdd = riskMode === 'banko' ? 2.0 : riskMode === 'bonus' ? 22 : 9;
      for (let i = 0; i < selected.length && total < meta.targetMinOdds; i += 1) {
        const cur = selected[i];
        const analysis = analyses.find((a) => a.match.id === cur.matchId);
        if (!analysis) continue;
        const higherOptions = analysis.candidates
          .filter((c) => c.odds > cur.odds && c.odds <= maxLegOdd && (riskMode !== 'banko' || c.confidence >= 52))
          .sort((a, b) => (riskMode === 'banko' ? b.confidence - a.confidence : b.odds - a.odds));
        if (higherOptions.length > 0) {
          const picked =
            riskMode === 'banko'
              ? higherOptions.find((o) => o.odds >= 1.35 && o.odds <= 1.85) ?? higherOptions[0]
              : riskMode === 'bonus'
                ? higherOptions[0]
                : higherOptions.find((o) => o.odds >= 2.6 && o.odds <= 5.5) ?? higherOptions[0];
          selected[i] = picked;
          total = calcTotal(selected);
        }
      }
    }

    // Step 2: If still under target, pull additional matches from scoredPool up to 10
    if (total < meta.targetMinOdds) {
      const usedIds = new Set(selected.map((s) => s.matchId));
      for (const extra of scoredPool) {
        if (selected.length >= 10 || total >= meta.targetMinOdds) break;
        if (usedIds.has(extra.matchId)) continue;
        selected.push(extra);
        usedIds.add(extra.matchId);
        total = calcTotal(selected);
      }
    }
  }

  const finalTotal = selected.reduce((acc, item) => acc * item.odds, 1);
  const targetMet =
    meta.targetMinOdds === null || (selected.length > 0 && finalTotal >= meta.targetMinOdds);

  analyses.sort((a, b) => {
    const ap = a.bestByMode[riskMode]?.confidence ?? a.candidates[0]?.confidence ?? 0;
    const bp = b.bestByMode[riskMode]?.confidence ?? b.candidates[0]?.confidence ?? 0;
    return bp - ap;
  });

  return { selected, analyses, fallbackUsedAllMatches, targetMet };
}

export function loadSavedCoupons(): SavedCoupon[] {
  try {
    const raw = window.localStorage.getItem(SAVED_COUPONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCouponList(list: SavedCoupon[]): void {
  try {
    window.localStorage.setItem(SAVED_COUPONS_KEY, JSON.stringify(list.slice(0, 15)));
  } catch {
    // ignore storage quota errors
  }
}

export function formatCouponShareText(params: {
  lang: Lang;
  riskMode: CouponRiskMode;
  items: CouponPickCandidate[];
  stake: number;
  totalOdds: number;
}): string {
  const { lang, riskMode, items, stake, totalOdds } = params;
  const meta = COUPON_MODE_META[riskMode];
  const modeLabel = lang === 'en' ? meta.labelEn : meta.labelTr;

  const header =
    lang === 'en'
      ? `GoleBak · ${modeLabel}`
      : `GoleBak · ${modeLabel}`;

  const lines = items.map(
    (it, i) =>
      `${i + 1}. ${cleanName(it.match.home.name)} - ${cleanName(it.match.away.name)} | ${it.pick} · Oran ${it.odds.toFixed(2)} (%${it.confidence})`
  );

  const estWin = (stake * totalOdds).toFixed(2);
  const footer =
    lang === 'en'
      ? `\nTotal Odds: ${totalOdds.toFixed(2)} | Stake: ${stake} TL | Est. Return: ${estWin} TL\n*Not investment advice. Statistically estimated picks only. 18+.`
      : `\nToplam Oran: ${totalOdds.toFixed(2)} | Misli: ${stake} TL | Tahmini Kazanç: ${estWin} TL\n*Yatırım tavsiyesi değildir. İstatistiksel olarak hazırlanmış tahmini maçlardan oluşturulmuştur. 18+.`;

  return [header, ...lines, footer].join('\n');
}
