import { describe, it, expect } from 'vitest';
import { PAINTINGS, CAT, BAT_UP, BAT_DOWN, POTION_TEAL, POTION_PINK, CRYSTAL_BALL, FLOAT_BOOK, STORM_CLOUD, candleMap, cobbleTile } from './decor';

const rect = (m: string[]) => new Set(m.map((r) => r.length)).size === 1;

describe('decor sprites', () => {
  it('paintings are 16 x 12', () => {
    PAINTINGS.forEach((p) => {
      expect(p.map.length, p.name).toBe(12);
      p.map.forEach((r, i) => expect(r.length, `${p.name} row ${i}`).toBe(16));
    });
  });
  it('sprites are rectangular', () => {
    [CAT, BAT_UP, BAT_DOWN, POTION_TEAL, POTION_PINK, CRYSTAL_BALL, FLOAT_BOOK, STORM_CLOUD].forEach((m, i) => expect(rect(m), `sprite ${i}`).toBe(true));
  });
  it('candles get shorter as the game goes on', () => {
    expect(candleMap(0).length).toBeGreaterThan(candleMap(1).length);
    expect(candleMap(1).length).toBeGreaterThanOrEqual(8);
  });
  it('builds a cobblestone tile', () => {
    expect(cobbleTile()).toContain('data:image/svg+xml');
  });
});

import { CLOCK } from './decor';
describe('clock', () => {
  it('is 13 x 46', () => {
    expect(CLOCK.length).toBe(46);
    CLOCK.forEach((r) => expect(r.length).toBe(13));
  });
});
