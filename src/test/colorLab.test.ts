import { describe, expect, it } from 'vitest';
import { COLOR_PALETTES, TOP_3_PALETTE_IDS } from '@/data/colorPalettes';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

describe('Color Lab — 8 Unique Palettes', () => {
  it('defines 8 unique palettes with valid Light and Dark HEX tokens', () => {
    expect(COLOR_PALETTES).toHaveLength(8);
    const ids = new Set<string>();
    const primaries = new Set<string>();

    for (const p of COLOR_PALETTES) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      primaries.add(p.light.primary);

      for (const theme of [p.light, p.dark]) {
        for (const value of Object.values(theme)) {
          expect(value).toMatch(HEX_RE);
        }
      }

      const sum =
        p.scores.professional +
        p.scores.premium +
        p.scores.harmony +
        p.scores.attractiveness +
        p.scores.uniqueness +
        p.scores.readability +
        p.scores.accessibility +
        p.scores.learningFit;
      expect(p.totalScore).toBe(sum);
    }

    expect(primaries.size).toBe(8);
  });

  it('references 3 valid Top 3 palettes including rank #1', () => {
    expect(TOP_3_PALETTE_IDS).toHaveLength(3);
    const first = COLOR_PALETTES.find((p) => p.id === TOP_3_PALETTE_IDS[0]);
    expect(first?.rank).toBe(1);
  });
});

