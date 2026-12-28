// Shared Turkish & English profanity filter helper for live chat and pre-match forum
const BLOCKED_TERMS = [
  'amk',
  'aq',
  'oç',
  'oc',
  'orospu',
  'piç',
  'pic',
  'siktir',
  'sikim',
  'sikik',
  'sikeyim',
  'yarrak',
  'yarak',
  'götveren',
  'gotveren',
  'göt',
  'pezevenk',
  'kahpe',
  'ibne',
  'şerefsiz',
  'serefsiz',
  'puşt',
  'pust',
  'bok',
  'mal',
  'salak',
  'gerizekalı',
  'gerizekali',
  'aptal',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function filterProfanity(raw: string): { cleanText: string; wasFiltered: boolean } {
  let cleanText = raw;
  let wasFiltered = false;

  for (const term of BLOCKED_TERMS) {
    const pattern = new RegExp(`(^|[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9])${escapeRegex(term)}(?=$|[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9])`, 'gi');
    cleanText = cleanText.replace(pattern, (match, prefix: string) => {
      wasFiltered = true;
      return `${prefix}${'*'.repeat(Math.max(3, term.length))}`;
    });
  }

  return { cleanText, wasFiltered };
}
