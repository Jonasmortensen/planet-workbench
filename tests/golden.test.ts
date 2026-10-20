import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GOLDEN_PATH, computeGolden } from './golden';

describe('golden outputs', () => {
  it('matches the recorded hash for every golden seed', () => {
    const expected = JSON.parse(readFileSync(GOLDEN_PATH, 'utf8')) as Record<string, string>;
    expect(computeGolden()).toEqual(expected);
  }, 120_000);
});
