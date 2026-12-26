export interface ModalVerbEntry {
  id: string;
  modal: string;
  coreMeaning: string;
  teMeaning: string;
  hiMeaning: string;
  structure: string;
  whenToUse: string[];
  whereToUse: string;
  registerNote: string;
  examples: { label: string; en: string }[];
  conversation: { speaker: 'A' | 'B'; line: string }[];
  commonMistake: { wrong: string; correct: string; note: string };
  compareWith?: string;
  provenance: 'reviewed';
}

export const MODAL_VERBS_BANK: ModalVerbEntry[] = [
  {
    id: 'can',
    modal: 'Can',
    coreMeaning: 'Ability, present possibility, and informal permission/requests.',
    teMeaning: 'చేయగలను / వీలవుతుంది',
    hiMeaning: 'सकना (क्षमता या अनुमति)',
    structure: 'Subject + can + V1 (no "to", no "-s")',
    whenToUse: ['Talking about skills/abilities', 'Casual requests with friends', 'Immediate possibility'],
    whereToUse: 'Everyday conversation, college, friendly emails, shopping.',
    registerNote: 'Informal to neutral. Use "Could" for polite requests.',
    examples: [
      { label: 'Ability', en: 'I can speak Telugu and English.' },
      { label: 'Informal request', en: 'Can you pass me that notebook?' },
      { label: 'Negative', en: 'She cannot (can’t) attend today.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Can you help me with this form?' },
      { speaker: 'B', line: 'Yes, I can! Show me what you need.' },
    ],
    commonMistake: { wrong: 'He cans swim well.', correct: 'He can swim well.', note: 'Never add "-s" or "to" after modal verbs.' },
    compareWith: 'Can = present ability / casual request; Could = past ability / polite request.',
    provenance: 'reviewed',
  },
  {
    id: 'could',
    modal: 'Could',
    coreMeaning: 'Past ability, polite requests, and weaker present/future possibility.',
    teMeaning: 'చేయగలిగాను / దయచేసి చేయగలరా',
    hiMeaning: 'सकता था / कृपया कर सकते हैं',
    structure: 'Subject + could + V1',
    whenToUse: ['Polite requests', 'Past skills', 'Gentle suggestions'],
    whereToUse: 'Workplace, customer service, interviews, talking to elders/strangers.',
    registerNote: 'Polite, respectful, and soft in tone.',
    examples: [
      { label: 'Polite request', en: 'Could you please repeat that slowly?' },
      { label: 'Past ability', en: 'When I was young, I could run very fast.' },
      { label: 'Suggestion', en: 'We could practice speaking every evening.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Could I ask a quick question?' },
      { speaker: 'B', line: 'Of course! Go ahead.' },
    ],
    commonMistake: { wrong: 'Could you to send the file?', correct: 'Could you send the file?', note: 'Always follow "could" directly with V1.' },
    provenance: 'reviewed',
  },
  {
    id: 'will',
    modal: 'Will',
    coreMeaning: 'Future decisions made now, promises, offers, and predictions.',
    teMeaning: 'చేస్తాను / జరుగుతుంది',
    hiMeaning: 'होगा / करूँगा',
    structure: 'Subject + will + V1',
    whenToUse: ['Instant decisions', 'Promises & reassurance', 'Predictions'],
    whereToUse: 'Daily plans, phone calls, workplace commitments.',
    registerNote: 'Direct and confident. Contract to "’ll" in speech.',
    examples: [
      { label: 'Decision now', en: 'I will call you back in ten minutes.' },
      { label: 'Promise', en: 'I will help you prepare for the exam.' },
      { label: 'Negative', en: 'It will not (won’t) take long.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Don’t forget the meeting!' },
      { speaker: 'B', line: 'I won’t forget. I will join five minutes early.' },
    ],
    commonMistake: { wrong: 'He will comes tomorrow.', correct: 'He will come tomorrow.', note: 'Use base form V1 after "will".' },
    compareWith: 'Will = definite/real future; Would = polite/hypothetical/past habit.',
    provenance: 'reviewed',
  },
  {
    id: 'would',
    modal: 'Would',
    coreMeaning: 'Polite offers/requests, imaginary situations, and preferences.',
    teMeaning: 'చేసేవాడిని / దయచేసి ఇష్టపడతారా',
    hiMeaning: 'चाहूँगा / करता था',
    structure: 'Subject + would + V1',
    whenToUse: ['Polite offers ("Would you like...")', 'Stating wishes ("I would like...")', 'Conditionals'],
    whereToUse: 'Restaurants, interviews, formal emails, polite conversation.',
    registerNote: 'Polite and polished.',
    examples: [
      { label: 'Polite order', en: 'I would like a cup of tea, please.' },
      { label: 'Offer', en: 'Would you like to sit near the window?' },
      { label: 'Imaginary', en: 'If I had more time, I would travel.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Would you like some water?' },
      { speaker: 'B', line: 'Yes, please. That would be great.' },
    ],
    commonMistake: { wrong: 'I want a coffee (to a waiter — blunt).', correct: 'I would like a coffee, please.', note: '"Would like" sounds much more polite than "want".' },
    provenance: 'reviewed',
  },
  {
    id: 'shall',
    modal: 'Shall',
    coreMeaning: 'Polite suggestions/offers with "I/we", and formal rules.',
    teMeaning: 'మనం చేద్దామా / నేను చేయాలా',
    hiMeaning: 'क्या मैं करूँ / क्या हम करें',
    structure: 'Shall + I/we + V1?',
    whenToUse: ['Making group suggestions ("Shall we...?")', 'Offering help ("Shall I...?")'],
    whereToUse: 'Formal writing, polite offers, Indian/British English conversations.',
    registerNote: 'Polite/formal; mainly used with "I" and "we".',
    examples: [
      { label: 'Suggestion', en: 'Shall we start the presentation?' },
      { label: 'Offer', en: 'Shall I carry that bag for you?' },
    ],
    conversation: [
      { speaker: 'A', line: 'It is getting late. Shall we leave now?' },
      { speaker: 'B', line: 'Good idea, let’s head out.' },
    ],
    commonMistake: { wrong: 'Shall he go? (awkward in modern speech)', correct: 'Should he go? / Will he go?', note: 'Use "shall" primarily with I and we.' },
    provenance: 'reviewed',
  },
  {
    id: 'should',
    modal: 'Should',
    coreMeaning: 'Practical advice, recommendations, and expectations.',
    teMeaning: 'చేయాలి (సలహా)',
    hiMeaning: 'चाहिए (सलाह)',
    structure: 'Subject + should + V1',
    whenToUse: ['Giving friendly advice', 'Suggesting best actions', 'Expectations'],
    whereToUse: 'Everyday advice, mentoring, health, study tips.',
    registerNote: 'Supportive and gentle — softer than "must".',
    examples: [
      { label: 'Advice', en: 'You should sleep at least seven hours.' },
      { label: 'Recommendation', en: 'We should review yesterday’s verbs.' },
      { label: 'Negative', en: 'You shouldn’t skip breakfast.' },
    ],
    conversation: [
      { speaker: 'A', line: 'How can I improve my speaking?' },
      { speaker: 'B', line: 'You should speak aloud for ten minutes daily.' },
    ],
    commonMistake: { wrong: 'You should to rest.', correct: 'You should rest.', note: 'Never put "to" after "should".' },
    compareWith: 'Should = good advice (optional); Must = strong rule/necessity.',
    provenance: 'reviewed',
  },
  {
    id: 'may',
    modal: 'May',
    coreMeaning: 'Formal permission and stronger possibility (~50%).',
    teMeaning: 'చేయవచ్చా (మర్యాదగా) / జరగవచ్చు',
    hiMeaning: 'सकता है (औपचारिक अनुमति / संभावना)',
    structure: 'May + I/we + V1? / Subject + may + V1',
    whenToUse: ['Formal permission', 'Moderate possibility', 'Polite wishes'],
    whereToUse: 'Classrooms, offices, interviews, formal letters.',
    registerNote: 'Formal and courteous.',
    examples: [
      { label: 'Permission', en: 'May I come in?' },
      { label: 'Possibility', en: 'The train may arrive early today.' },
    ],
    conversation: [
      { speaker: 'A', line: 'May I borrow your pen for a moment?' },
      { speaker: 'B', line: 'Certainly, here you go.' },
    ],
    commonMistake: { wrong: 'May she comes late?', correct: 'She may come late.', note: 'Keep the verb in V1 form.' },
    compareWith: 'May = more formal permission & slightly higher chance; Might = smaller chance.',
    provenance: 'reviewed',
  },
  {
    id: 'might',
    modal: 'Might',
    coreMeaning: 'Smaller or uncertain possibility.',
    teMeaning: 'బహుశా జరగవచ్చు',
    hiMeaning: 'शायद हो सकता है',
    structure: 'Subject + might + V1',
    whenToUse: ['Uncertain future plans', 'Weather guesses', 'Tentative suggestions'],
    whereToUse: 'Casual and professional conversations when unsure.',
    registerNote: 'Neutral, cautious, realistic.',
    examples: [
      { label: 'Possibility', en: 'It might rain this evening, so take an umbrella.' },
      { label: 'Uncertain plan', en: 'I might join the workshop on Saturday.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Is Kiran coming tonight?' },
      { speaker: 'B', line: 'He isn’t sure — he might come after eight.' },
    ],
    commonMistake: { wrong: 'It might rains tonight.', correct: 'It might rain tonight.', note: 'Always use V1 after "might".' },
    provenance: 'reviewed',
  },
  {
    id: 'must',
    modal: 'Must',
    coreMeaning: 'Strong internal obligation, urgent rules, and logical certainty.',
    teMeaning: 'తప్పనిసరిగా చేయాలి',
    hiMeaning: 'अवश्य करना चाहिए (कठोर नियम)',
    structure: 'Subject + must + V1',
    whenToUse: ['Strict safety rules', 'Urgent personal necessity', 'Strong deduction'],
    whereToUse: 'Safety notices, legal/office rules, strong emphasis.',
    registerNote: 'Strong and firm. Avoid sounding bossy with friends; use "should" instead.',
    examples: [
      { label: 'Rule', en: 'Passengers must wear seatbelts.' },
      { label: 'Prohibition', en: 'You must not share your password.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Can I skip the ID check?' },
      { speaker: 'B', line: 'Sorry, everyone must show an ID at the gate.' },
    ],
    commonMistake: { wrong: 'You must not to park here.', correct: 'You must not park here.', note: 'Do not use "to" after "must not".' },
    provenance: 'reviewed',
  },
  {
    id: 'have-to',
    modal: 'Have to',
    coreMeaning: 'External obligation or duty required by circumstances/rules.',
    teMeaning: 'చేయాల్సి ఉంది',
    hiMeaning: 'करना पड़ता है',
    structure: 'Subject + have/has/had to + V1',
    whenToUse: ['Daily obligations', 'Past necessity ("had to")', 'Future necessity ("will have to")'],
    whereToUse: 'Everyday work, school, and family schedules.',
    registerNote: 'Natural spoken alternative to "must". Note: "don’t have to" = not necessary!',
    examples: [
      { label: 'Duty', en: 'I have to submit this report by 5 PM.' },
      { label: 'Not necessary', en: 'You don’t have to come early on Sunday.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Why are you leaving?' },
      { speaker: 'B', line: 'I have to catch the last metro.' },
    ],
    commonMistake: { wrong: 'He have to go.', correct: 'He has to go.', note: 'Unlike pure modals, "have to" changes to "has to" for he/she/it.' },
    provenance: 'reviewed',
  },
  {
    id: 'need-to',
    modal: 'Need to',
    coreMeaning: 'Practical requirement or necessity.',
    teMeaning: 'చేయడం అవసరం',
    hiMeaning: 'करने की ज़रूरत है',
    structure: 'Subject + need/needs to + V1',
    whenToUse: ['Practical tasks', 'Self-reminders', 'Helpful priorities'],
    whereToUse: 'Everyday planning, study goals, workplace tasks.',
    registerNote: 'Friendly, direct, practical.',
    examples: [
      { label: 'Requirement', en: 'We need to buy groceries tonight.' },
      { label: 'Not needed', en: 'You don’t need to worry about that.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Are we ready for the trip?' },
      { speaker: 'B', line: 'Almost — I just need to pack my charger.' },
    ],
    commonMistake: { wrong: 'She need to leave.', correct: 'She needs to leave.', note: 'Use "needs to" with he/she/it.' },
    provenance: 'reviewed',
  },
  {
    id: 'ought-to',
    modal: 'Ought to',
    coreMeaning: 'Moral duty or right thing to do (similar to "should").',
    teMeaning: 'ధర్మంగా/సరైనదిగా చేయాలి',
    hiMeaning: 'करना चाहिए (नैतिक कर्तव्य)',
    structure: 'Subject + ought to + V1',
    whenToUse: ['Moral responsibility', 'Formal advice', 'Fairness expectations'],
    whereToUse: 'Formal speeches, thoughtful advice, writing.',
    registerNote: 'Slightly more formal than "should". Always keeps "to".',
    examples: [
      { label: 'Moral duty', en: 'We ought to respect everyone’s time.' },
      { label: 'Advice', en: 'You ought to check your email before replying.' },
    ],
    conversation: [
      { speaker: 'A', line: 'Should I apologize for being late?' },
      { speaker: 'B', line: 'Yes, you ought to send a quick apology.' },
    ],
    commonMistake: { wrong: 'You ought apologize.', correct: 'You ought to apologize.', note: 'Unlike "should", "ought" always takes "to".' },
    provenance: 'reviewed',
  },
];

export const MODAL_COMPARISONS = [
  {
    pair: 'Can vs Could',
    difference: '"Can" expresses current ability or casual requests. "Could" expresses past ability, gentler possibility, or polite requests.',
    a: 'Can you open the door? (casual)',
    b: 'Could you please open the door? (polite)',
  },
  {
    pair: 'Will vs Would',
    difference: '"Will" states real future plans/promises. "Would" is used for polite offers, wishes, and imaginary situations.',
    a: 'I will call you at six. (promise)',
    b: 'Would you like tea or coffee? (polite offer)',
  },
  {
    pair: 'Should vs Must',
    difference: '"Should" gives helpful advice. "Must" expresses a strict rule or urgent necessity.',
    a: 'You should wear a jacket. (advice)',
    b: 'You must wear a helmet. (rule)',
  },
  {
    pair: 'May vs Might',
    difference: '"May" asks formal permission or notes a moderate (~50%) chance. "Might" suggests a smaller, more uncertain chance.',
    a: 'May I sit here? (formal permission)',
    b: 'I might be ten minutes late. (uncertain)',
  },
];

