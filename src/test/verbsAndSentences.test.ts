import { describe, expect, it } from 'vitest';
import {
  SENTENCE_STRUCTURES,
  WORD_ORDER_EXERCISES,
} from '@/data/sentenceStructures';
import { VERB_FORMS_BANK } from '@/data/verbFormsBank';

describe('Reviewed Verb Forms Dataset', () => {
  it('ensures every verb has V1–V5 forms, translations, and 5 examples', () => {
    expect(VERB_FORMS_BANK.length).toBeGreaterThanOrEqual(25);
    const ids = new Set<string>();

    for (const v of VERB_FORMS_BANK) {
      expect(ids.has(v.id)).toBe(false);
      ids.add(v.id);
      expect(v.provenance).toBe('reviewed');
      expect(v.v1.trim()).not.toBe('');
      expect(v.v2.trim()).not.toBe('');
      expect(v.v3.trim()).not.toBe('');
      expect(v.v4.trim()).not.toBe('');
      expect(v.v5.trim()).not.toBe('');
      expect(v.meaningTe.trim()).not.toBe('');
      expect(v.meaningHi.trim()).not.toBe('');
      expect(v.examples.v1.trim()).not.toBe('');
      expect(v.examples.v2.trim()).not.toBe('');
      expect(v.examples.v3.trim()).not.toBe('');
      expect(v.examples.v4.trim()).not.toBe('');
      expect(v.examples.v5.trim()).not.toBe('');
    }
  });

  it('verifies high-risk irregular and spelling-change verb forms', () => {
    const byId = new Map(VERB_FORMS_BANK.map((v) => [v.id, v]));
    expect(byId.get('go')).toMatchObject({ v2: 'went', v3: 'gone', v4: 'going', v5: 'goes' });
    expect(byId.get('write')).toMatchObject({ v2: 'wrote', v3: 'written', v4: 'writing' });
    expect(byId.get('stop')).toMatchObject({ v2: 'stopped', v3: 'stopped', v4: 'stopping' });
    expect(byId.get('study')).toMatchObject({ v2: 'studied', v3: 'studied', v4: 'studying', v5: 'studies' });
    expect(byId.get('buy')).toMatchObject({ v2: 'bought', v3: 'bought' });
    expect(byId.get('bring')).toMatchObject({ v2: 'brought', v3: 'brought' });
  });
});

describe('Sentence Structures & Word Order Exercises', () => {
  it('contains all 12 core English sentence structures', () => {
    expect(SENTENCE_STRUCTURES).toHaveLength(12);
    expect(SENTENCE_STRUCTURES[0].number).toBe('01');
    expect(SENTENCE_STRUCTURES[11].number).toBe('12');
  });

  it('validates that each word-order accepted answer uses only its provided tiles', () => {
    for (const ex of WORD_ORDER_EXERCISES) {
      const tileSet = new Set(ex.tiles.map((t) => t.toLowerCase()));
      for (const ans of ex.acceptedAnswers) {
        const words = ans.split(/\s+/);
        for (const w of words) {
          expect(tileSet.has(w.toLowerCase())).toBe(true);
        }
      }
    }
  });
});

