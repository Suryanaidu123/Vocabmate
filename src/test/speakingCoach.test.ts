import { describe, expect, it } from 'vitest';
import {
  analyzeSpokenTurn,
  buildTransparentReport,
} from '@/lib/speakingCoach';
import { MODAL_COMPARISONS, MODAL_VERBS_BANK } from '@/data/modalVerbsBank';

describe('AI Speaking Studio Coach & Report', () => {
  it('corrects past-time V1 mistake with clear explanation', () => {
    const res = analyzeSpokenTurn('Yesterday I go to college.', 'gentle');
    expect(res.hasError).toBe(true);
    expect(res.corrected).toBe('Yesterday I went to college.');
    expect(res.why).toContain('V2 ("went")');
  });

  it('catches "did + V2" and "going to home" mistakes', () => {
    const r1 = analyzeSpokenTurn('Did you went there?', 'gentle');
    expect(r1.corrected).toBe('Did you go there?');

    const r2 = analyzeSpokenTurn('I am going to home.', 'gentle');
    expect(r2.corrected).toBe('I am going home.');
  });

  it('stays silent in conversation_only mode', () => {
    const res = analyzeSpokenTurn('Yesterday I go to college.', 'conversation_only');
    expect(res.hasError).toBe(false);
    expect(res.corrected).toBeUndefined();
  });

  it('computes transparent report metrics without fabricating fluency %', () => {
    const inputs = ['Yesterday I go to college.', 'I studied English very carefully today.'];
    const analyses = inputs.map((t) => analyzeSpokenTurn(t, 'gentle'));
    const report = buildTransparentReport(inputs, analyses);
    expect(report.totalTurns).toBe(2);
    expect(report.cleanTurns).toBe(1);
    expect(report.mistakes).toHaveLength(1);
    expect(report.totalWords).toBe(11);
  });
});

describe('Modal Verbs Bank', () => {
  it('includes all 12 required modals and 4 core comparisons', () => {
    const names = MODAL_VERBS_BANK.map((m) => m.modal);
    expect(names).toEqual([
      'Can', 'Could', 'Will', 'Would', 'Shall', 'Should',
      'May', 'Might', 'Must', 'Have to', 'Need to', 'Ought to',
    ]);
    expect(MODAL_COMPARISONS).toHaveLength(4);
  });
});
