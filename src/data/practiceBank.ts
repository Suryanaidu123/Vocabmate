import { LEARNING_LESSONS } from '@/data/curriculum';
import { GRAMMAR_TOPICS } from '@/data/grammar';
import { LISTENING_LESSONS, READING_PASSAGES } from '@/data/skills';
import type { QuizQuestion } from '@/types/domain';

const EXTRA_VOCAB_AND_TRANSLATION_QUESTIONS: QuizQuestion[] = [
  {
    id: 'px-syn-1',
    type: 'synonym',
    difficulty: 'A2',
    topic: 'Synonyms',
    prompt: 'Choose the closest synonym for "important":',
    options: ['minor', 'essential', 'empty', 'careless'],
    correctAnswer: 'essential',
    teExplanation: '"important" మరియు "essential" రెండింటికీ "ముఖ్యమైన/అవసరమైన" అనే అర్థం ఉంది.',
    enExplanation: '"Essential" means absolutely necessary or very important.',
  },
  {
    id: 'px-ant-1',
    type: 'antonym',
    difficulty: 'A2',
    topic: 'Antonyms',
    prompt: 'Choose the opposite (antonym) of "confident":',
    options: ['assured', 'brave', 'nervous', 'calm'],
    correctAnswer: 'nervous',
    teExplanation: '"confident" (ఆత్మవిశ్వాసం) కి వ్యతిరేక పదం "nervous" (భయంగా/తడబడే).',
    enExplanation: '"Nervous" expresses worry or lack of confidence.',
  },
  {
    id: 'px-tr-1',
    type: 'translation',
    difficulty: 'A1',
    topic: 'Translation',
    prompt: 'Translate to natural English: "నాకు ఇంగ్లీష్ నేర్చుకోవాలి" (Naku English nerchukovali)',
    options: [
      'Me English learn want.',
      'I want to learn English.',
      'I learning English want.',
      'To me English learned.',
    ],
    correctAnswer: 'I want to learn English.',
    teExplanation: 'సరైన సహజ వాక్య క్రమం: Subject (I) + want to + verb (learn) + object (English).',
    enExplanation: 'Use "I want to + base verb" to express a desire.',
  },
  {
    id: 'px-tr-2',
    type: 'translation',
    difficulty: 'A1',
    topic: 'Translation',
    prompt: 'Translate to natural English: "मुझे समझ नहीं आया" (Mujhe samajh nahi aaya)',
    options: [
      'I did not understand.',
      'I not understood.',
      'Me no understand.',
      'I am not understand.',
    ],
    correctAnswer: 'I did not understand.',
    teExplanation: 'భూతకాల వ్యతిరేక వాక్యం కోసం "did not + V1 (understand)" వాడాలి.',
    enExplanation: 'Use "did not + base verb" for simple past negatives.',
  },
  {
    id: 'px-arr-1',
    type: 'arrange',
    difficulty: 'A2',
    topic: 'Sentence Formation',
    prompt: 'Arrange the words into a polite request:',
    wordsToArrange: ['slowly', 'Please', 'a', 'speak', 'little'],
    correctAnswer: 'Please speak a little slowly',
    teExplanation: 'మర్యాదపూర్వక అభ్యర్థన "Please" తో ప్రారంభమవుతుంది.',
    enExplanation: 'Start with "Please" followed by the base verb and adverb phrase.',
  },
  {
    id: 'px-miss-1',
    type: 'missing_word',
    difficulty: 'A2',
    topic: 'Prepositions',
    prompt: 'Fill the missing word: "Listen ___ the pronunciation carefully."',
    options: ['at', 'to', 'on', 'with'],
    correctAnswer: 'to',
    teExplanation: '"listen" తర్వాత ఎప్పుడూ "to" ప్రిపోజిషన్ వస్తుంది.',
    enExplanation: 'The verb "listen" takes the preposition "to" before its object.',
  },
];

export function getAllPracticeQuestions(): QuizQuestion[] {
  return [
    ...EXTRA_VOCAB_AND_TRANSLATION_QUESTIONS,
    ...LEARNING_LESSONS.flatMap((l) => l.quiz),
    ...GRAMMAR_TOPICS.flatMap((g) => g.quiz),
    ...READING_PASSAGES.flatMap((r) => r.quiz),
    ...LISTENING_LESSONS.flatMap((l) => l.quiz),
  ];
}

