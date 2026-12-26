export interface LocalWritingFeedback {
  grammar: string[];
  spelling: string[];
  style: string[];
  source: 'local_basic_check';
}

const COMMON_SPELLING_MAP: Record<string, string> = {
  teh: 'the',
  recieve: 'receive',
  seperate: 'separate',
  definately: 'definitely',
  greatful: 'grateful',
  occured: 'occurred',
  becuase: 'because',
  untill: 'until',
  tommorow: 'tomorrow',
  englsih: 'English',
  english: 'English',
  grammer: 'grammar',
  wich: 'which',
};

/**
 * Transparent local rule-based writing helper (runs offline with zero AI API calls).
 * Clearly separates grammar, spelling, and style suggestions while preserving user text.
 */
export function runBasicWritingCheck(text: string): LocalWritingFeedback {
  const grammar: string[] = [];
  const spelling: string[] = [];
  const style: string[] = [];

  const trimmed = text.trim();
  if (!trimmed) {
    return { grammar, spelling, style, source: 'local_basic_check' };
  }

  // Grammar checks
  if (/^[a-z]/.test(trimmed)) {
    grammar.push('Start your first sentence with a capital letter.');
  }
  if (!/[.!?]$/.test(trimmed)) {
    grammar.push('End your final sentence with punctuation (., !, or ?).');
  }
  if (/\bi\b/.test(trimmed)) {
    grammar.push('Always capitalize the standalone pronoun "I".');
  }
  if (/\ba\s+[aeiou][a-z]+/i.test(trimmed)) {
    grammar.push('Check "a" vs "an" before vowel sounds (e.g., "an apple", "an honest person").');
  }
  if (/\bdid\s+\w+ed\b/i.test(trimmed)) {
    grammar.push('After "did", use the base verb form (e.g., "Did you complete?" not "Did you completed?").');
  }

  // Spelling checks
  const words = trimmed.split(/\s+/);
  const flagged = new Set<string>();
  for (const raw of words) {
    const clean = raw.replace(/[^A-Za-z]/g, '');
    const lower = clean.toLowerCase();
    const fix = COMMON_SPELLING_MAP[lower];
    if (fix && clean !== fix && !flagged.has(lower)) {
      flagged.add(lower);
      spelling.push(`"${clean}" → "${fix}"`);
    }
  }

  // Style checks
  if (/\s{2,}/.test(text)) {
    style.push('Remove extra consecutive spaces for cleaner formatting.');
  }
  if (/\bvery very\b/i.test(trimmed)) {
    style.push('Avoid repeating "very very" — consider a stronger adjective (e.g., "excellent", "exhausted").');
  }
  if (words.length > 0 && words.length < 8) {
    style.push('Short draft — try adding a second sentence with a reason or example.');
  }
  if (/\brevert back\b/i.test(trimmed)) {
    style.push('Replace redundant "revert back" with "reply" or "respond".');
  }

  return { grammar, spelling, style, source: 'local_basic_check' };
}

