// 100% Turkish localization helpers for ESPN match events, commentary,
// statuses, injuries, positions, and stats inside MatchDetailModal.

const EXACT_PHRASE_TR: Record<string, string> = {
  ft: 'MS',
  'full time': 'Maç Sona Erdi',
  'final': 'MS',
  ht: 'İY',
  halftime: 'Devre Arası',
  'half time': 'Devre Arası',
  scheduled: 'Planlandı',
  postponed: 'Ertelendi',
  canceled: 'İptal Edildi',
  cancelled: 'İptal Edildi',
  suspended: 'Durduruldu',
  delayed: 'Gecikti',
  abandoned: 'Yarıda Kaldı',
  aet: 'UZT',
  'after extra time': 'Uzatmalar Sonunda',
  penalties: 'Penaltılar',
  pens: 'Penaltılar',
  'penalty shootout': 'Penaltı Atışları',
  kickoff: 'Santra',
  'kick off': 'Santra',
  'start 2nd half': 'İkinci yarı başladı.',
  'start 1st half': 'İlk yarı başladı.',
  'first half': '1. Yarı',
  'second half': '2. Yarı',
  '1st half': '1. Yarı',
  '2nd half': '2. Yarı',
  '1h': '1.Y',
  '2h': '2.Y',
  'extra time': 'Uzatma',
  'start delay': 'Oyun durdu.',
  'end delay': 'Oyun yeniden başladı.',
  'delay over. they are ready to continue.': 'Oyun yeniden başladı.',
  'first half begins.': 'İlk yarı başladı.',
  'second half begins.': 'İkinci yarı başladı.',
  'first half ends.': 'İlk yarı sona erdi.',
  'second half ends.': 'İkinci yarı sona erdi.',
  'match ends.': 'Maç sona erdi.',
  'end of regulation': 'Normal süre sona erdi.',
  'out': 'Sakat / Kadro Dışı',
  'day-to-day': 'Şüpheli',
  'questionable': 'Durumu Belirsiz',
  'doubtful': 'Oynaması Zor',
  'probable': 'Muhtemel',
  'injured reserve': 'Sakatlar Listesinde',
  'yellow card': 'Sarı kart',
  'red card': 'Kırmızı kart',
  'second yellow card': 'İkinci sarı karttan kırmızı kart',
  'substitution': 'Oyuncu değişikliği',
  'goal': 'Gol',
  'own goal': 'Kendi kalesine gol',
  'penalty': 'Penaltı',
  'corner': 'Korner',
  'offside': 'Ofsayt',
  'foul': 'Faul',
  'var decision': 'VAR kararı',
  'olay': 'Maç gelişmesi',
};

const LEAGUE_SLUG_TR: Record<string, string> = {
  'tur.1': 'Süper Lig',
  'tur.2': '1. Lig',
  'tur.cup': 'Türkiye Kupası',
  'eng.1': 'Premier League',
  'eng.2': 'Championship',
  'eng.3': 'League One',
  'eng.4': 'League Two',
  'eng.5': 'Ulusal Lig',
  'eng.fa': 'FA Cup',
  'eng.league_cup': 'EFL Kupası',
  'esp.1': 'LaLiga',
  'esp.2': 'LaLiga 2',
  'esp.copa_del_rey': 'İspanya Kral Kupası',
  'ita.1': 'Serie A',
  'ita.2': 'Serie B',
  'ita.coppa_italia': 'İtalya Kupası',
  'ger.1': 'Bundesliga',
  'ger.2': '2. Bundesliga',
  'ger.dfb_pokal': 'Almanya Kupası',
  'fra.1': 'Ligue 1',
  'fra.2': 'Ligue 2',
  'ned.1': 'Eredivisie',
  'por.1': 'Primeira Liga',
  'bel.1': 'Pro League',
  'sco.1': 'İskoçya Premiership',
  'usa.1': 'MLS',
  'mex.1': 'Liga MX',
  'bra.1': 'Serie A Brezilya',
  'arg.1': 'Arjantin Ligi',
  'ksa.1': 'Suudi Pro Lig',
  'uefa.champions': 'Şampiyonlar Ligi',
  'uefa.europa': 'Avrupa Ligi',
  'uefa.europa.conf': 'Konferans Ligi',
  'fifa.world': 'Dünya Kupası',
  'fifa.friendly': 'Hazırlık Maçı',
};

const INJURY_WORD_MAP: Array<[RegExp, string]> = [
  [/\bhamstring\b/gi, 'arka adale'],
  [/\bknee\b/gi, 'diz'],
  [/\bankle\b/gi, 'ayak bileği'],
  [/\bgroin\b/gi, 'kasık'],
  [/\bcalf\b/gi, 'baldır'],
  [/\bthigh\b/gi, 'uyluk'],
  [/\bshoulder\b/gi, 'omuz'],
  [/\bhip\b/gi, 'kalça'],
  [/\bback\b/gi, 'sırt'],
  [/\bfoot\b/gi, 'ayak'],
  [/\bhead\b/gi, 'baş'],
  [/\bconcussion\b/gi, 'beyin sarsıntısı'],
  [/\billness\b/gi, 'hastalık'],
  [/\bmuscle\b/gi, 'kas'],
  [/\bachilles\b/gi, 'aşil tendonu'],
  [/\bacl\b/gi, 'ön çapraz bağ'],
  [/\bmcl\b/gi, 'iç yan bağ'],
  [/\bsuspended\b/gi, 'cezalı'],
  [/\bstrain\b/gi, 'zorlanma'],
  [/\bsprain\b/gi, 'burkulma'],
  [/\binjury\b/gi, 'sakatlık'],
  [/\bknock\b/gi, 'darbe'],
  [/\bunknown\b/gi, 'belirtilmedi'],
];

export function translatePeriodTextTr(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const low = trimmed.toLowerCase();
  if (EXACT_PHRASE_TR[low]) return EXACT_PHRASE_TR[low];
  if (LEAGUE_SLUG_TR[low]) return LEAGUE_SLUG_TR[low];

  return trimmed
    .replace(/\bFull[- ]?Time\b/gi, 'MS')
    .replace(/\bHalf[- ]?Time\b/gi, 'İY')
    .replace(/\bHalftime\b/gi, 'İY')
    .replace(/\bScheduled\b/gi, 'Planlandı')
    .replace(/\bPostponed\b/gi, 'Ertelendi')
    .replace(/\bCanceled\b/gi, 'İptal')
    .replace(/\bCancelled\b/gi, 'İptal')
    .replace(/\bSuspended\b/gi, 'Durduruldu')
    .replace(/\bDelayed\b/gi, 'Gecikti')
    .replace(/\bIn Play\b/gi, 'Canlı')
    .replace(/\bAwaiting Kick-?off\b/gi, 'Santra Bekleniyor')
    .replace(/\bFirst Half\b/gi, '1. Yarı')
    .replace(/\bSecond Half\b/gi, '2. Yarı')
    .replace(/\bExtra Time\b/gi, 'Uzatma')
    .replace(/\bPenalties\b/gi, 'Penaltılar')
    .replace(/\bFinal\b/gi, 'MS')
    .replace(/\bOT\b/g, 'UZT');
}

export function translateInjuryTextTr(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const low = trimmed.toLowerCase();
  if (EXACT_PHRASE_TR[low]) return EXACT_PHRASE_TR[low];
  let out = trimmed;
  for (const [re, rep] of INJURY_WORD_MAP) {
    out = out.replace(re, rep);
  }
  return out;
}

export function translateCommentaryTextTr(raw?: string | null): string {
  if (!raw) return '';
  let text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const low = text.toLowerCase();
  if (EXACT_PHRASE_TR[low]) return EXACT_PHRASE_TR[low];
  if (LEAGUE_SLUG_TR[low]) return LEAGUE_SLUG_TR[low];

  // Match / half boundaries with scores
  let m = text.match(/^(First|Second) Half ends,\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+)\.?$/i);
  if (m) {
    const half = m[1].toLowerCase() === 'first' ? 'İlk yarı' : 'İkinci yarı';
    return `${half} sona erdi: ${m[2]} ${m[3]} - ${m[5]} ${m[4]}.`;
  }
  m = text.match(/^Match ends,\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+)\.?$/i);
  if (m) {
    return `Maç sona erdi: ${m[1]} ${m[2]} - ${m[4]} ${m[3]}.`;
  }
  m = text.match(/^(First|Second) Half begins,\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+)\.?$/i);
  if (m) {
    const half = m[1].toLowerCase() === 'first' ? 'İlk yarı' : 'İkinci yarı';
    return `${half} başladı: ${m[2]} ${m[3]} - ${m[5]} ${m[4]}.`;
  }
  m = text.match(/^Extra Time (First|Second) Half (begins|ends)(?:,\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+))?\.?$/i);
  if (m) {
    const half = m[1].toLowerCase() === 'first' ? 'Uzatma 1. yarı' : 'Uzatma 2. yarı';
    const act = m[2].toLowerCase() === 'begins' ? 'başladı' : 'sona erdi';
    if (m[3]) return `${half} ${act}: ${m[3]} ${m[4]} - ${m[6]} ${m[5]}.`;
    return `${half} ${act}.`;
  }
  if (/^First Half begins\.?$/i.test(text)) return 'İlk yarı başladı.';
  if (/^Second Half begins\.?$/i.test(text)) return 'İkinci yarı başladı.';
  if (/^First Half ends\.?$/i.test(text)) return 'İlk yarı sona erdi.';
  if (/^Second Half ends\.?$/i.test(text)) return 'İkinci yarı sona erdi.';
  if (/^Match ends\.?$/i.test(text)) return 'Maç sona erdi.';

  // Delays
  m = text.match(/^Delay in match because of an injury\s+(.+?)\.?$/i);
  if (m) return `Sakatlık nedeniyle oyun durdu: ${m[1]}.`;
  m = text.match(/^Delay in match\s+(.+?)\.?$/i);
  if (m) return `Oyun durdu: ${m[1]}.`;
  if (/^Delay over\./i.test(text)) return 'Oyun yeniden başladı.';

  // Goals with ESPN detailed phrasing
  m = text.match(/^Goal!\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+)\.\s*(.+)$/i);
  if (m) {
    const detail = translateEventBodyTr(m[5]);
    return `GOL! ${m[1]} ${m[2]} - ${m[4]} ${m[3]}. ${detail}`;
  }
  m = text.match(/^Own Goal by\s+(.+?),\s*(.+?)\.\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+)\.?$/i);
  if (m) {
    return `Kendi kalesine gol! ${m[1]} (${m[2]}). Skor: ${m[3]} ${m[4]} - ${m[6]} ${m[5]}.`;
  }

  // Short keyEvent formats: "Player Name Yellow Card", "Player Name Goal - Header", "Player Name Substitution"
  m = text.match(/^(.+?)\s+Second Yellow Card$/i);
  if (m) return `${m[1]} ikinci sarı karttan kırmızı kart gördü.`;
  m = text.match(/^(.+?)\s+Yellow Card$/i);
  if (m) return `${m[1]} sarı kart gördü.`;
  m = text.match(/^(.+?)\s+Red Card$/i);
  if (m) return `${m[1]} kırmızı kart gördü.`;
  m = text.match(/^(.+?)\s+Substitution$/i);
  if (m) return `Oyuncu değişikliği: ${m[1]}.`;
  m = text.match(/^(.+?)\s+Own Goal$/i);
  if (m) return `Kendi kalesine gol: ${m[1]}.`;
  m = text.match(/^(.+?)\s+Penalty\s*-\s*Scored$/i);
  if (m) return `Penaltı golü! ${m[1]}.`;
  m = text.match(/^(.+?)\s+Penalty\s*-\s*Missed$/i);
  if (m) return `Penaltı kaçtı: ${m[1]}.`;
  m = text.match(/^(.+?)\s+Penalty\s*-\s*Saved$/i);
  if (m) return `Penaltı kurtarıldı: ${m[1]}.`;
  m = text.match(/^(.+?)\s+Goal(?:\s*-\s*(.+))?$/i);
  if (m) {
    const how = m[2] ? translateGoalKindTr(m[2]) : '';
    return how ? `GOL! ${m[1]} (${how}).` : `GOL! ${m[1]}.`;
  }

  // Substitutions: "Substitution, Team. PlayerA replaces PlayerB."
  m = text.match(/^Substitution,\s*(.+?)\.\s*(.+?)\s+replaces\s+(.+?)(?:\s+because of an injury)?\.?$/i);
  if (m) {
    const injuryNote = /because of an injury/i.test(text) ? ' (sakatlık)' : '';
    return `Oyuncu değişikliği (${m[1]}): ${m[2]} oyuna girdi, ${m[3]} çıktı${injuryNote}.`;
  }

  // Cards: "Player (Team) is shown the yellow card for a bad foul."
  m = text.match(/^(.+?)\s+is shown the (yellow|red) card(?:\s+for\s+(.+?))?\.?$/i);
  if (m) {
    const card = m[2].toLowerCase() === 'red' ? 'kırmızı kart' : 'sarı kart';
    const reason = m[3] ? ` (${translateReasonTr(m[3])})` : '';
    return `${m[1]} ${card} gördü${reason}.`;
  }

  // Foul / Corner / Offside / Free kick
  m = text.match(/^Foul by\s+(.+?)\.?$/i);
  if (m) return `Faul: ${m[1]}.`;
  m = text.match(/^Corner,\s*(.+?)\.\s*Conceded by\s+(.+?)\.?$/i);
  if (m) return `Korner (${m[1]}). Topu kornere gönderen: ${m[2]}.`;
  m = text.match(/^Corner,\s*(.+?)\.?$/i);
  if (m) return `Korner: ${m[1]}.`;
  m = text.match(/^Offside,\s*(.+?)\.?$/i);
  if (m) return `Ofsayt: ${m[1]}.`;
  m = text.match(/^(.+?)\s+wins a free kick\s*(.+?)?\.?$/i);
  if (m) return `Serbest vuruş kazandı: ${m[1]}.`;

  return translateEventBodyTr(text);
}

function translateGoalKindTr(raw: string): string {
  const low = raw.trim().toLowerCase();
  if (low.startsWith('head')) return 'kafa vuruşu';
  if (low.includes('free')) return 'serbest vuruş';
  if (low.includes('volley')) return 'vole';
  if (low.includes('pen')) return 'penaltı';
  if (low.includes('own')) return 'kendi kalesine';
  return raw.trim();
}

function translateReasonTr(raw: string): string {
  const low = raw.trim().toLowerCase();
  if (low.includes('bad foul')) return 'sert faul';
  if (low.includes('handball')) return 'elle oynama';
  if (low.includes('violent conduct')) return 'şiddetli hareket';
  if (low.includes('time wasting')) return 'zaman geçirme';
  if (low.includes('dissent')) return 'itiraz';
  if (low.includes('dangerous play')) return 'tehlikeli hareket';
  if (low.includes('excessive celebration')) return 'aşırı sevinç';
  return raw.trim();
}

function translateEventBodyTr(input: string): string {
  return input
    .replace(/\bAttempt missed\.?/gi, 'Şut auta gitti.')
    .replace(/\bAttempt saved\.?/gi, 'Şut kurtarıldı.')
    .replace(/\bAttempt blocked\.?/gi, 'Şut savunmadan döndü.')
    .replace(/\bright footed shot\b/gi, 'sağ ayakla şut')
    .replace(/\bleft footed shot\b/gi, 'sol ayakla şut')
    .replace(/\bheader\b/gi, 'kafa vuruşu')
    .replace(/\bfrom the centre of the box\b/gi, 'ceza sahası ortasından')
    .replace(/\bfrom the center of the box\b/gi, 'ceza sahası ortasından')
    .replace(/\bfrom outside the box\b/gi, 'ceza sahası dışından')
    .replace(/\bfrom the left side of the box\b/gi, 'ceza sahasının solundan')
    .replace(/\bfrom the right side of the box\b/gi, 'ceza sahasının sağından')
    .replace(/\bfrom very close range\b/gi, 'çok yakın mesafeden')
    .replace(/\bfrom a direct free kick\b/gi, 'direkt serbest vuruştan')
    .replace(/\bto the bottom left corner\b/gi, 'sol alt köşeye')
    .replace(/\bto the bottom right corner\b/gi, 'sağ alt köşeye')
    .replace(/\bto the top left corner\b/gi, 'sol üst köşeye')
    .replace(/\bto the top right corner\b/gi, 'sağ üst köşeye')
    .replace(/\bto the high centre of the goal\b/gi, 'kalenin üst ortasına')
    .replace(/\bto the centre of the goal\b/gi, 'kalenin ortasına')
    .replace(/\bto the center of the goal\b/gi, 'kalenin ortasına')
    .replace(/\bAssisted by\b/gi, 'Asist:')
    .replace(/\bwith a cross\b/gi, '(orta)')
    .replace(/\bwith a through ball\b/gi, '(ara pas)')
    .replace(/\bwith a headed pass\b/gi, '(kafa pası)')
    .replace(/\bfollowing a corner\b/gi, 'korner sonrasında')
    .replace(/\bfollowing a set piece situation\b/gi, 'duran top sonrasında')
    .replace(/\bfollowing a fast break\b/gi, 'hızlı hücumda')
    .replace(/\bconverts the penalty\b/gi, 'penaltıyı gole çevirdi')
    .replace(/\bYellow Card\b/gi, 'Sarı Kart')
    .replace(/\bRed Card\b/gi, 'Kırmızı Kart')
    .replace(/\bSubstitution\b/gi, 'Oyuncu Değişikliği')
    .replace(/\bOwn Goal\b/gi, 'Kendi Kalesine Gol')
    .replace(/\bGoal\s*-\s*Heade\w*/gi, 'Gol (kafa)')
    .replace(/\bGoal\b/gi, 'Gol')
    .replace(/\bStart Delay\b/gi, 'Oyun durdu')
    .replace(/\bEnd Delay\b/gi, 'Oyun devam ediyor')
    .replace(/\bOffside\b/gi, 'Ofsayt')
    .replace(/\bCorner\b/gi, 'Korner')
    .replace(/\bPenalty\b/gi, 'Penaltı')
    .replace(/\bFull Time\b/gi, 'Maç Sona Erdi')
    .replace(/\bHalftime\b/gi, 'Devre Arası');
}
