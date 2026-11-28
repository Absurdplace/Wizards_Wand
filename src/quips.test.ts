import { describe, it, expect } from 'vitest';
import { bidLine, finalLine, fortuneLine, pokeLine, roundStartLine, scoreLine } from './quips';

const names = ['Ada', 'Bo', 'Cy'];

describe('dialogue', () => {
  it('gives the same line for the same moment of the same game', () => {
    expect(roundStartLine(5, 4, 15, 'game-1')).toBe(roundStartLine(5, 4, 15, 'game-1'));
  });
  it('does not repeat round-start lines within a game until the list runs out', () => {
    const lines = Array.from({ length: 12 }, (_, r) => roundStartLine(r + 1, r + 1, 20, 'g').replace(/\d+|[A-Z][a-z]+ cards/g, ''));
    expect(new Set(lines).size).toBe(lines.length);
  });
  it('different games get different lines', () => {
    const a = Array.from({ length: 6 }, (_, r) => roundStartLine(3, r + 1, 20, 'one'));
    const b = Array.from({ length: 6 }, (_, r) => roundStartLine(3, r + 1, 20, 'two'));
    expect(a).not.toEqual(b);
  });
  it('fills in numbers and names', () => {
    const l = bidLine(5, 3, true, 'g', 2);
    expect(l).not.toMatch(/\{|\}/);
    const f = finalLine('Ada', false, 'g');
    expect(f).toContain('Ada');
  });
  it('the Jester laughs at a big miss', () => {
    const q = scoreLine({ names, bids: [0, 1, 1], tricks: [3, 1, 1], round: 3, seed: 'g' });
    expect(q.who).toBe('jester');
    expect(q.text).toContain('Ada');
  });
  it('the Wizard announces a new leader', () => {
    const q = scoreLine({ names, bids: [1, 1, 1], tricks: [1, 0, 1], round: 3, seed: 'g', before: [30, 40, 10], after: [60, 30, 40] });
    expect(q.who).toBe('wizard');
    expect(q.text).toContain('Ada');
    const same = scoreLine({ names, bids: [1, 1, 1], tricks: [1, 1, 0], round: 3, seed: 'g', before: [30, 40, 10], after: [60, 70, 0] });
    expect(same.text).not.toMatch(/leader|crown|leads|on top|hail/i);
  });
  it('the Jester notices a broken streak', () => {
    const q = scoreLine({ names, bids: [1, 1, 1], tricks: [1, 1, 0], round: 5, seed: 'g', before: [10, 10, 10], after: [40, 40, -0], streaksBefore: [0, 0, 4] });
    expect(q.who).toBe('jester');
    expect(q.text).toContain('Cy');
  });
  it('tap reactions cycle without immediate repeats', () => {
    const seen = new Set(Array.from({ length: 10 }, () => pokeLine()));
    expect(seen.size).toBe(10);
    expect(fortuneLine(names)).not.toMatch(/\{P\}/);
  });
});
