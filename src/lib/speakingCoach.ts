import { runBasicWritingCheck } from '@/lib/writingCheck';

export interface TurnAnalysis {
  original: string;
  corrected?: string;
  issue?: string;
  why?: string;
  naturalAlternative?: string;
  tip?: string;
  hasError: boolean;
  topicTag?: 'verbs' | 'modals' | 'sentences';
}

const PAST_TIME_CUE = /\b(yesterday|last night|last week|last year|last sunday|last monday|ago)\b/i;

const V1_TO_V2: Record<string, string> = {
  go: 'went',
  come: 'came',
  eat: 'ate',
  drink: 'drank',
  see: 'saw',
  buy: 'bought',
  bring: 'brought',
  write: 'wrote',
  speak: 'spoke',
  take: 'took',
  give: 'gave',
  run: 'ran',
  sleep: 'slept',
  teach: 'taught',
  make: 'made',
  do: 'did',
  tell: 'told',
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'is', 'am', 'are',
  'was', 'were', 'be', 'it', 'i', 'you', 'he', 'she', 'we', 'they', 'my', 'your', 'this', 'that',
  'with', 'very', 'so', 'not', 'do', 'does', 'did',
]);

export function analyzeSpokenTurn(
  rawText: string,
  style: 'gentle' | 'detailed' | 'conversation_only',
): TurnAnalysis {
  const original = rawText.trim();
  if (!original || style === 'conversation_only') {
    return { original, hasError: false };
  }

  let corrected = original;
  let issue: string | undefined;
  let why: string | undefined;
  let naturalAlternative: string | undefined;
  let tip: string | undefined;
  let topicTag: TurnAnalysis['topicTag'];

  // Rule 1: Yesterday / last week + V1 (e.g., "Yesterday I go to college.")
  if (PAST_TIME_CUE.test(original)) {
    for (const [v1, v2] of Object.entries(V1_TO_V2)) {
      const re = new RegExp(`\\b(I|we|they|he|she|you)\\s+${v1}\\b`, 'i');
      if (re.test(corrected)) {
        corrected = corrected.replace(re, `$1 ${v2}`);
        issue = `Used V1 ("${v1}") with a completed past time expression.`;
        why = `Time words like "yesterday" or "last week" refer to a finished past action. Use V2 ("${v2}"), not V1 ("${v1}").`;
        tip = 'Review irregular V2 past forms in Learning Roadmap → Verb Forms.';
        topicTag = 'verbs';
        break;
      }
    }
  }

  // Rule 2: "did / didn't + V2" (e.g., "Did you went")
  if (!issue) {
    for (const [v1, v2] of Object.entries(V1_TO_V2)) {
      const re = new RegExp(`\\b(did|didn't|did not)\\s+(?:\\w+\\s+)?${v2}\\b`, 'i');
      if (re.test(corrected)) {
        corrected = corrected.replace(new RegExp(`\\b${v2}\\b`, 'i'), v1);
        issue = `Used V2 ("${v2}") after "did".`;
        why = `After "did" or "did not", always return the main verb to base form V1 ("${v1}").`;
        tip = 'Remember: "Did + Subject + V1" for questions and "did not + V1" for negatives.';
        topicTag = 'verbs';
        break;
      }
    }
  }

  // Rule 3: "I am go" / "going to home" / "he don't" / "I eated"
  if (!issue && /\bgoing to home\b/i.test(corrected)) {
    corrected = corrected.replace(/\bgoing to home\b/gi, 'going home');
    issue = 'Extra "to" before "home".';
    why = '"Home" acts as an adverb of place after verbs of movement, so English omits "to".';
    naturalAlternative = "I'm heading home.";
    topicTag = 'sentences';
  }
  if (!issue && /\b(he|she|it)\s+don'?t\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it)\s+don'?t\b/gi, "$1 doesn't");
    issue = 'Subject-verb agreement with third-person singular.';
    why = 'Use "does not / doesn’t" with he, she, or it — reserve "don’t" for I/you/we/they.';
    topicTag = 'verbs';
  }
  if (!issue && /\bi am go\b/i.test(corrected)) {
    corrected = corrected.replace(/\bi am go\b/gi, 'I am going');
    issue = 'Used V1 after "am" instead of V4 (-ing).';
    why = 'For an action happening right now, use "am/is/are + V4 (-ing)".';
    topicTag = 'verbs';
  }

  // Rule 4: Common regularizing errors ("eated", "buyed", "goed")
  const badPast: Record<string, string> = {
    eated: 'ate',
    buyed: 'bought',
    goed: 'went',
    drinked: 'drank',
    sleeped: 'slept',
    gived: 'gave',
    runned: 'ran',
  };
  if (!issue) {
    for (const [bad, good] of Object.entries(badPast)) {
      const re = new RegExp(`\\b${bad}\\b`, 'i');
      if (re.test(corrected)) {
        corrected = corrected.replace(re, good);
        issue = `"${bad}" is not a standard English past form.`;
        why = `This verb is irregular — its correct V2 past form is "${good}".`;
        topicTag = 'verbs';
        break;
      }
    }
  }

  // Fallback basic writing check (capitalization / punctuation / spelling)
  const basic = runBasicWritingCheck(corrected);
  if (/^[a-z]/.test(corrected)) corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  corrected = corrected.replace(/\bi\b/g, 'I');
  if (corrected && !/[.!?]$/.test(corrected)) corrected = `${corrected}.`;

  const hasGrammarIssue = Boolean(issue);
  if (!hasGrammarIssue && (basic.grammar.length > 0 || basic.spelling.length > 0)) {
    issue = basic.grammar[0] ?? basic.spelling[0];
    why = 'Clean capitalization, spelling, and punctuation make transcripts easier to read.';
  }

  const wordCount = original.split(/\s+/).filter(Boolean).length;
  if (!naturalAlternative && wordCount < 5 && style === 'detailed') {
    naturalAlternative = 'Try expanding your thought with a brief reason ("because...") or time detail.';
  }

  const hasChanged = corrected !== original;
  const hasError = hasGrammarIssue || (style === 'detailed' && hasChanged);

  return {
    original,
    corrected: hasChanged ? corrected : undefined,
    issue,
    why,
    naturalAlternative,
    tip: tip ?? (wordCount >= 8 ? 'Good sentence length — keep building multi-clause replies.' : 'Aim for one full sentence plus one supporting detail.'),
    hasError,
    topicTag,
  };
}

export interface SessionReportSummary {
  totalTurns: number;
  cleanTurns: number;
  totalWords: number;
  uniqueVocab: string[];
  avgWordsPerTurn: number;
  mistakes: { original: string; corrected: string; why: string }[];
  recommendedTopics: { label: string; to: string }[];
}

export function buildTransparentReport(
  userTexts: string[],
  analyses: TurnAnalysis[],
): SessionReportSummary {
  const totalTurns = userTexts.length;
  const allWords = userTexts
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const contentWords = Array.from(
    new Set(allWords.filter((w) => w.length >= 2 && !STOP_WORDS.has(w))),
  );
  const mistakes = analyses
    .filter((a) => a.hasError && a.corrected)
    .map((a) => ({
      original: a.original,
      corrected: a.corrected!,
      why: a.why ?? a.issue ?? 'Check grammar and punctuation.',
    }));
  const cleanTurns = Math.max(0, totalTurns - mistakes.length);

  const topicSet = new Set<string>(analyses.map((a) => a.topicTag).filter((t): t is NonNullable<typeof t> => Boolean(t)));
  const recommendedTopics: { label: string; to: string }[] = [];
  if (topicSet.has('verbs') || mistakes.length > 0) {
    recommendedTopics.push({ label: 'Verb Forms (V1–V5)', to: '/verbs' });
  }
  if (topicSet.has('sentences')) {
    recommendedTopics.push({ label: 'Sentence Builder', to: '/sentences' });
  }
  recommendedTopics.push({ label: 'Modal Verbs (Polite Speech)', to: '/roadmap/modals' });

  return {
    totalTurns,
    cleanTurns,
    totalWords: allWords.length,
    uniqueVocab: contentWords.slice(0, 12),
    avgWordsPerTurn: totalTurns > 0 ? Math.round((allWords.length / totalTurns) * 10) / 10 : 0,
    mistakes,
    recommendedTopics,
  };
}
