import { describe, it, expect } from 'vitest';
import { PAINTINGS, CAT, BAT_UP, BAT_DOWN, POTION_TEAL, POTION_PINK, CRYSTAL_BALL, FLOAT_BOOK, STORM_CLOUD, OPEN_BOOK, PUMPKIN, candleMap, cobbleTile } from './decor';

const rect = (m: string[]) => new Set(m.map((r) => r.length)).size === 1;

describe('decor sprites', () => {
  it('paintings are 16 x 12', () => {
    PAINTINGS.forEach((p) => {
      expect(p.map.length, p.name).toBe(12);
      p.map.forEach((r, i) => expect(r.length, `${p.name} row ${i}`).toBe(16));
    });
  });
  it('sprites are rectangular', () => {
    [CAT, BAT_UP, BAT_DOWN, POTION_TEAL, POTION_PINK, CRYSTAL_BALL, FLOAT_BOOK, STORM_CLOUD, OPEN_BOOK, PUMPKIN].forEach((m, i) => expect(rect(m), `sprite ${i}`).toBe(true));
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

import { JESTER, JESTER_HEAD, JESTER_BODY, JESTER_LAUGH, WIZARD, WIZARD_YAWN, SMALL_FLAME, FULL_MOON } from './sprites';
describe('character sprites', () => {
  it('jester layers line up at 22 x 15', () => {
    [JESTER, JESTER_HEAD, JESTER_BODY].forEach((m) => { expect(m.length).toBe(15); m.forEach((r) => expect(r.length).toBe(22)); });
    JESTER_LAUGH.forEach((r) => expect(r.length).toBe(22));
  });
  it('overlays match the wizard width', () => {
    WIZARD_YAWN.forEach((r) => expect(r.length).toBe(WIZARD[0].length));
  });
  it('small sprites are rectangular', () => {
    [SMALL_FLAME, FULL_MOON].forEach((m) => expect(rect(m)).toBe(true));
  });
});
