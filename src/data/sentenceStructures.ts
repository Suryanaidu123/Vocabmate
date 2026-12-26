export interface SentenceStructureItem {
  id: string;
  number: string;
  title: string;
  formula: string;
  example: string;
  parts: { label: string; text: string; role: 'subject' | 'verb' | 'object' | 'connector' }[];
  whenToUse: string;
  mistake: { wrong: string; correct: string };
}

export const SENTENCE_STRUCTURES: SentenceStructureItem[] = [
  {
    id: 'sv',
    number: '01',
    title: 'Subject + Verb',
    formula: 'S + V',
    example: 'Birds fly.',
    parts: [
      { label: 'Subject', text: 'Birds', role: 'subject' },
      { label: 'Verb', text: 'fly.', role: 'verb' },
    ],
    whenToUse: 'Complete thoughts where the action does not need an object (sleep, arrive, smile).',
    mistake: { wrong: 'He sleeping.', correct: 'He sleeps. / He is sleeping.' },
  },
  {
    id: 'svo',
    number: '02',
    title: 'Subject + Verb + Object',
    formula: 'S + V + O',
    example: 'I read a book.',
    parts: [
      { label: 'Subject', text: 'I', role: 'subject' },
      { label: 'Verb', text: 'read', role: 'verb' },
      { label: 'Object', text: 'a book.', role: 'object' },
    ],
    whenToUse: 'Most English sentences follow S-V-O (unlike Telugu/Hindi, which follow S-O-V).',
    mistake: { wrong: 'I a book read.', correct: 'I read a book.' },
  },
  {
    id: 'svc',
    number: '03',
    title: 'Subject + Be Verb + Complement',
    formula: 'S + am/is/are + Noun/Adjective',
    example: 'She is calm.',
    parts: [
      { label: 'Subject', text: 'She', role: 'subject' },
      { label: 'Be Verb', text: 'is', role: 'verb' },
      { label: 'Complement', text: 'calm.', role: 'object' },
    ],
    whenToUse: 'Describing identity, professions, feelings, ages, or places.',
    mistake: { wrong: 'She calm.', correct: 'She is calm.' },
  },
  {
    id: 'negative',
    number: '04',
    title: 'Negative Sentences',
    formula: 'S + do/does/did + not + V1',
    example: 'They do not rush.',
    parts: [
      { label: 'Subject', text: 'They', role: 'subject' },
      { label: 'Aux + Not + V1', text: 'do not rush.', role: 'verb' },
    ],
    whenToUse: 'Use "not" after the helping verb; always return the main verb to V1.',
    mistake: { wrong: 'He does not goes there.', correct: 'He does not go there.' },
  },
  {
    id: 'yn-question',
    number: '05',
    title: 'Yes / No Questions',
    formula: 'Do/Does/Did/Is/Are + S + V1?',
    example: 'Do you practice daily?',
    parts: [
      { label: 'Helping Verb', text: 'Do', role: 'verb' },
      { label: 'Subject', text: 'you', role: 'subject' },
      { label: 'Verb + Detail', text: 'practice daily?', role: 'object' },
    ],
    whenToUse: 'Place the helping verb before the subject to turn a statement into a question.',
    mistake: { wrong: 'You practice daily?', correct: 'Do you practice daily?' },
  },
  {
    id: 'wh-question',
    number: '06',
    title: 'WH Questions',
    formula: 'WH + Aux + S + V1?',
    example: 'Where do you study?',
    parts: [
      { label: 'WH + Aux', text: 'Where do', role: 'connector' },
      { label: 'Subject', text: 'you', role: 'subject' },
      { label: 'Verb', text: 'study?', role: 'verb' },
    ],
    whenToUse: 'Asking for specific details (Who, What, Where, When, Why, How).',
    mistake: { wrong: 'Where you study?', correct: 'Where do you study?' },
  },
  {
    id: 'simple',
    number: '07',
    title: 'Simple Sentence',
    formula: 'One independent clause',
    example: 'We finished the project early.',
    parts: [
      { label: 'Subject', text: 'We', role: 'subject' },
      { label: 'Verb', text: 'finished', role: 'verb' },
      { label: 'Object + Time', text: 'the project early.', role: 'object' },
    ],
    whenToUse: 'Clear, direct facts and everyday spoken statements.',
    mistake: { wrong: 'Finished the project early.', correct: 'We finished the project early.' },
  },
  {
    id: 'compound',
    number: '08',
    title: 'Compound Sentence',
    formula: 'Clause 1 + , and/but/so + Clause 2',
    example: 'It rained, so we stayed indoors.',
    parts: [
      { label: 'Clause 1', text: 'It rained,', role: 'subject' },
      { label: 'Connector', text: 'so', role: 'connector' },
      { label: 'Clause 2', text: 'we stayed indoors.', role: 'object' },
    ],
    whenToUse: 'Joining two equally important ideas with and, but, or, so, yet.',
    mistake: { wrong: 'It rained so stayed indoors.', correct: 'It rained, so we stayed indoors.' },
  },
  {
    id: 'complex',
    number: '09',
    title: 'Complex Sentence',
    formula: 'Main clause + because/when/although + Dependent clause',
    example: 'I stayed calm because I prepared well.',
    parts: [
      { label: 'Main Clause', text: 'I stayed calm', role: 'subject' },
      { label: 'Linker', text: 'because', role: 'connector' },
      { label: 'Reason Clause', text: 'I prepared well.', role: 'object' },
    ],
    whenToUse: 'Explaining reasons, times, contrasts, and deeper thoughts.',
    mistake: { wrong: 'Because I prepared well. So I stayed calm.', correct: 'Because I prepared well, I stayed calm.' },
  },
  {
    id: 'conditional',
    number: '10',
    title: 'Conditional Sentence',
    formula: 'If + Present Simple, will + V1',
    example: 'If you practice daily, you will improve.',
    parts: [
      { label: 'Condition', text: 'If you practice daily,', role: 'connector' },
      { label: 'Result', text: 'you will improve.', role: 'verb' },
    ],
    whenToUse: 'Real future possibilities and cause-effect promises.',
    mistake: { wrong: 'If you will practice, you will improve.', correct: 'If you practice, you will improve.' },
  },
  {
    id: 'voice',
    number: '11',
    title: 'Active & Passive Voice',
    formula: 'Object + be + V3 (+ by Subject)',
    example: 'The report was written by Ananya.',
    parts: [
      { label: 'Receiver', text: 'The report', role: 'subject' },
      { label: 'Be + V3', text: 'was written', role: 'verb' },
      { label: 'Agent', text: 'by Ananya.', role: 'object' },
    ],
    whenToUse: 'Use passive when the result matters more than who did the action.',
    mistake: { wrong: 'The report wrote by Ananya.', correct: 'The report was written by Ananya.' },
  },
  {
    id: 'speech',
    number: '12',
    title: 'Direct & Indirect Speech',
    formula: 'S + said (that) + shifted clause',
    example: 'He said that he was ready.',
    parts: [
      { label: 'Reporter', text: 'He said', role: 'subject' },
      { label: 'Linker', text: 'that', role: 'connector' },
      { label: 'Reported Idea', text: 'he was ready.', role: 'object' },
    ],
    whenToUse: 'Retelling what someone else said without using quotation marks.',
    mistake: { wrong: 'He told that he is ready.', correct: 'He said that he was ready.' },
  },
];

export interface ReviewedSentenceBridge {
  id: string;
  triggers: string[];
  originalLabel: string;
  meaningEn: string;
  te: string;
  hi: string;
  subject: string;
  verb: string;
  object: string;
  sovOrder: string;
  svoOrder: string;
  steps: string[];
  tenseNote: string;
  naturalEnglish: string;
  formalAlternative: string;
  alternatives: string[];
  whyCorrect: string;
}

export const REVIEWED_BRIDGES: ReviewedSentenceBridge[] = [
  {
    id: 'read-book',
    triggers: ['nenu book chaduvutunnanu', 'nenu pusthakam chaduvutunnanu', 'నేను పుస్తకం చదువుతున్నాను', 'मैं किताब पढ़ रहा हूँ', 'main kitab padh raha hoon'],
    originalLabel: 'Nenu book chaduvutunnanu / मैं किताब पढ़ रहा हूँ',
    meaningEn: 'I am reading a book right now.',
    te: 'నేను ఇప్పుడు ఒక పుస్తకం చదువుతున్నాను.',
    hi: 'मैं अभी एक किताब पढ़ रहा/रही हूँ।',
    subject: 'I (నేను / मैं)',
    verb: 'am reading (చదువుతున్నాను / पढ़ रहा हूँ)',
    object: 'a book (పుస్తకం / किताब)',
    sovOrder: 'Subject → Object → Verb',
    svoOrder: 'Subject → Helping Verb + Verb(-ing) → Object',
    steps: [
      'Start with the subject: "I".',
      'Move the action right after the subject using Present Continuous: "am reading".',
      'Place the object at the end with the article: "a book".',
    ],
    tenseNote: 'Present Continuous (am/is/are + V4) because the action is happening right now.',
    naturalEnglish: 'I am reading a book.',
    formalAlternative: 'I am currently reading a book.',
    alternatives: ["I'm reading a book right now.", 'I am studying a book.'],
    whyCorrect: 'English requires the article "a" before singular countable nouns like "book" and puts the verb before the object.',
  },
  {
    id: 'learn-english',
    triggers: ['naku english nerchukovali', 'nenu english nerchukovali', 'నాకు english నేర్చుకోవాలి', 'నాకు ఇంగ్లీష్ నేర్చుకోవాలి', 'mujhe english seekhni hai', 'मुझे english सीखनी है', 'मुझे अंग्रेज़ी सीखनी है'],
    originalLabel: 'Naku English nerchukovali / Mujhe English seekhni hai',
    meaningEn: 'I want to learn English.',
    te: 'నాకు ఇంగ్లీష్ నేర్చుకోవాలని ఉంది.',
    hi: 'मैं अंग्रेज़ी सीखना चाहता/चाहती हूँ।',
    subject: 'I (నాకు / मुझे — becomes "I" as subject in English)',
    verb: 'want to learn (నేర్చుకోవాలి / सीखनी है)',
    object: 'English',
    sovOrder: 'Indirect Subject → Object → Desire Verb',
    svoOrder: 'Subject ("I") → "want to" + V1 → Object',
    steps: [
      'Convert "Naku / Mujhe" into the English subject pronoun "I".',
      'Use "want to" + base verb (V1): "want to learn".',
      'End with the language name (always capitalized): "English".',
    ],
    tenseNote: 'Simple Present with infinitive ("want to + V1") to express a goal or desire.',
    naturalEnglish: 'I want to learn English.',
    formalAlternative: 'I would like to improve my English skills.',
    alternatives: ['I am eager to learn English.', "I'd love to learn English."],
    whyCorrect: 'In English, desires use "I want to..." instead of translating "to me" literally ("To me English want" is incorrect).',
  },
  {
    id: 'go-home',
    triggers: ['nenu intiki velthunnanu', 'nenu intiki veltunnanu', 'నేను ఇంటికి వెళ్తున్నాను', 'main ghar ja raha hoon', 'मैं घर जा रहा हूँ'],
    originalLabel: 'Nenu intiki veltunnanu / मैं घर जा रहा हूँ',
    meaningEn: 'I am going home.',
    te: 'నేను ఇంటికి వెళ్తున్నాను.',
    hi: 'मैं घर जा रहा/रही हूँ।',
    subject: 'I',
    verb: 'am going',
    object: 'home (no "to" needed!)',
    sovOrder: 'Subject → Place → Action Verb',
    svoOrder: 'Subject → am going → home',
    steps: [
      'Start with "I".',
      'Use "am going" for movement happening now.',
      'Add "home" directly — never say "going to home".',
    ],
    tenseNote: 'Present Continuous (am + V4 going).',
    naturalEnglish: 'I am going home.',
    formalAlternative: 'I am heading home now.',
    alternatives: ["I'm heading home.", "I'm on my way home."],
    whyCorrect: '"Home" acts as an adverb of place with verbs of movement, so English omits "to".',
  },
];

export interface WordOrderExercise {
  id: string;
  prompt: string;
  tiles: string[];
  acceptedAnswers: string[];
  naturalLabel: string;
  formalAlternative: string;
  explanation: string;
}

export const WORD_ORDER_EXERCISES: WordOrderExercise[] = [
  {
    id: 'wo-1',
    prompt: 'Build a present continuous sentence: "I am going home now."',
    tiles: ['home', 'am', 'now', 'going', 'I'],
    acceptedAnswers: ['I am going home now', 'Now I am going home'],
    naturalLabel: 'Natural conversational: "I am going home now."',
    formalAlternative: 'I am heading home at the moment.',
    explanation: 'Subject (I) + helping verb + V4 (am going) + adverb of place (home) + time (now).',
  },
  {
    id: 'wo-2',
    prompt: 'Build a polite WH question about studying.',
    tiles: ['you', 'Where', 'English', 'do', 'study'],
    acceptedAnswers: ['Where do you study English'],
    naturalLabel: 'Natural conversational: "Where do you study English?"',
    formalAlternative: 'Where are you currently studying English?',
    explanation: 'WH questions put the WH word first, followed by helping verb (do), subject (you), and V1 (study).',
  },
  {
    id: 'wo-3',
    prompt: 'Build a clear goal sentence.',
    tiles: ['to', 'want', 'improve', 'my', 'I', 'speaking'],
    acceptedAnswers: ['I want to improve my speaking'],
    naturalLabel: 'Natural conversational: "I want to improve my speaking."',
    formalAlternative: 'I aim to strengthen my spoken English.',
    explanation: 'Always pair "want" with "to + V1" (want to improve) before the object (my speaking).',
  },
  {
    id: 'wo-4',
    prompt: 'Build a negative past sentence (remember V1 after "did").',
    tiles: ['not', 'did', 'go', 'yesterday', 'She'],
    acceptedAnswers: ['She did not go yesterday', 'Yesterday she did not go'],
    naturalLabel: 'Natural conversational: "She did not go yesterday." (or "didn’t")',
    formalAlternative: 'She did not attend yesterday.',
    explanation: 'After "did not", always use base verb V1 ("go"), never V2 ("went").',
  },
];

