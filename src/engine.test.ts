import { describe, it, expect } from 'vitest';
import {
  scoreHand, maxRounds, newGame, bidOrder, setTrump, placeBid, startPlay, setTricks, scoreRound,
  nextRound, currentTotals, standings, rankLabel, editRound, results, winTrick, undoTrick, tricksValid,
  isFinished, awards, Player,
} from './engine';

const P = (n: number): Player[] => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, banner: i }));

function playRound(g: ReturnType<typeof newGame>, bids: number[], tricks: number[]) {
  g = setTrump(g, null);
  bids.forEach((b, i) => { g = placeBid(g, i, b); });
  g = startPlay(g);
  tricks.forEach((t, i) => { g = setTricks(g, i, t); });
  return scoreRound(g);
}

describe('scoring (rulebook examples)', () => {
  it('bid 2, take 2 scores +40', () => expect(scoreHand(2, 2)).toBe(40));
  it('bid 3, take 1 scores -20', () => expect(scoreHand(3, 1)).toBe(-20));
  it('bid 0, take 0 scores +20', () => expect(scoreHand(0, 0)).toBe(20));
  it('bid 0, take 2 scores -20', () => expect(scoreHand(0, 2)).toBe(-20));
  it('bid 1, take 3 scores -20', () => expect(scoreHand(1, 3)).toBe(-20));
});

describe('game length', () => {
  it('uses 60 cards / players', () => {
    expect([3, 4, 5, 6].map(maxRounds)).toEqual([20, 15, 12, 10]);
  });
  it('rejects 2 or 7 players', () => {
    expect(() => newGame({ players: P(2) })).toThrow();
    expect(() => newGame({ players: P(7) })).toThrow();
  });
});

describe('first card rotation', () => {
  it('moves one seat each round, bidding starts there', () => {
    const g = newGame({ players: P(4), firstCardStart: 2 });
    expect(bidOrder(g, 0)).toEqual([2, 3, 0, 1]);
    expect(bidOrder(g, 1)).toEqual([3, 0, 1, 2]);
    expect(bidOrder(g, 2)).toEqual([0, 1, 2, 3]);
  });
});

describe('a game', () => {
  it('scores rounds and keeps running totals', () => {
    let g = newGame({ players: P(4), totalRounds: 3 });
    g = playRound(g, [1, 0, 0, 0], [1, 0, 0, 0]);
    expect(currentTotals(g)).toEqual([30, 20, 20, 20]);
    g = nextRound(g);
    g = playRound(g, [2, 1, 0, 0], [1, 1, 0, 0]);
    expect(currentTotals(g)).toEqual([20, 50, 40, 40]);
    expect(isFinished(g)).toBe(false);
    g = nextRound(g);
    g = playRound(g, [0, 0, 3, 1], [0, 0, 3, 0]);
    expect(isFinished(g)).toBe(true);
    expect(currentTotals(g)).toEqual([40, 70, 90, 30]);
  });

  it('refuses to score tricks that do not add up', () => {
    let g = newGame({ players: P(3) });
    g = nextRound(playRound(g, [1, 0, 0], [1, 0, 0]));
    g = setTrump(g, null);
    [0, 1, 2].forEach((i) => { g = placeBid(g, i, 1); });
    g = startPlay(g);
    g = setTricks(g, 0, 1);
    expect(tricksValid(g.rounds[1], 1)).toBe(false);
    expect(() => scoreRound(g)).toThrow();
  });

  it('editing a past round recalculates everything after it', () => {
    let g = newGame({ players: P(3) });
    g = nextRound(playRound(g, [1, 0, 0], [1, 0, 0]));
    g = playRound(g, [1, 1, 0], [1, 1, 0]);
    expect(currentTotals(g)).toEqual([60, 50, 40]);
    g = editRound(g, 0, [0, 0, 0], [1, 0, 0]);
    expect(results(g)[0].totals).toEqual([-10, 20, 20]);
    expect(currentTotals(g)).toEqual([20, 50, 40]);
  });

  it('live tally gives and takes back tricks', () => {
    let g = newGame({ players: P(3), trickMode: 'live' });
    g = nextRound(playRound(g, [1, 0, 0], [1, 0, 0]));
    g = setTrump(g, null);
    [0, 1, 2].forEach((i) => { g = placeBid(g, i, 0); });
    g = startPlay(g);
    g = winTrick(g, 2); g = winTrick(g, 1); g = winTrick(g, 1);
    // round 2 has only 2 tricks, so the third tap is ignored
    expect(g.rounds[1].tricks).toEqual([0, 1, 1]);
    g = undoTrick(g);
    expect(g.rounds[1].tricks).toEqual([0, 0, 1]);
    g = winTrick(g, 0);
    expect(tricksValid(g.rounds[1], 1)).toBe(true);
  });
});

describe('standings', () => {
  it('shares ranks on ties', () => {
    const s = standings([200, 290, 200, 130]);
    expect(s.map((x) => x.seat)).toEqual([1, 0, 2, 3]);
    expect(s.map(rankLabel)).toEqual(['1', '2=', '2=', '4']);
  });
});

describe('awards', () => {
  it('names the most accurate bidder', () => {
    let g = newGame({ players: P(3), totalRounds: 2 });
    g = nextRound(playRound(g, [1, 1, 0], [1, 0, 0]));
    g = playRound(g, [0, 1, 1], [1, 0, 1]);
    const a = awards(g);
    expect(a[0].title).toBe('The Oracle');
    expect(a[0].seat).toBe(2);
  });
});

import {
  setBombs, setCloud, forbiddenBid, normalizeGame, playerStats, headToHead, changeTrump, effectiveBid, type Game,
} from './engine';

function toRound(g: Game, r: number, bids: number[]) {
  // play rounds before r with everyone bidding 0 and seat 0 taking every trick
  for (let k = 0; k < r; k++) {
    const hand = k + 1;
    g = playRound(g, g.players.map(() => 0), g.players.map((_, i) => (i === 0 ? hand : 0)));
    g = nextRound(g);
  }
  g = setTrump(g, null);
  bids.forEach((b, i) => { g = placeBid(g, i, b); });
  return g;
}

describe('Bomb', () => {
  it('a bombed trick counts toward nobody, so tricks add up to one less', () => {
    let g = newGame({ players: P(3), specials: ['bomb'] });
    g = toRound(g, 2, [1, 1, 0]); // 3 cards
    g = startPlay(g);
    g = setBombs(g, 1);
    g = setTricks(g, 0, 1); g = setTricks(g, 1, 1);
    expect(tricksValid(g.rounds[2], 2)).toBe(true);
    g = scoreRound(g);
    expect(results(g)[2].deltas).toEqual([30, 30, 20]);
  });
  it('live tally logs a bombed trick and can undo it', () => {
    let g = newGame({ players: P(3), trickMode: 'live', specials: ['bomb'] });
    g = toRound(g, 1, [0, 0, 1]);
    g = startPlay(g);
    g = winTrick(g, -1); g = winTrick(g, 2);
    expect(g.rounds[1].bombs).toBe(1);
    expect(tricksValid(g.rounds[1], 1)).toBe(true);
    g = undoTrick(g); g = undoTrick(g);
    expect(g.rounds[1].bombs).toBe(0);
  });
});

describe('Cloud', () => {
  it('scores the winner on their bid moved by one', () => {
    let g = newGame({ players: P(3), specials: ['cloud'] });
    g = toRound(g, 1, [1, 0, 0]); // 2 cards
    g = startPlay(g);
    g = setTricks(g, 0, 2);
    g = setCloud(g, { seat: 0, delta: 1 });
    expect(effectiveBid(g.rounds[1], 0)).toBe(2);
    g = scoreRound(g);
    expect(results(g)[1].deltas[0]).toBe(40);
  });
  it('refuses to move a zero bid down', () => {
    let g = newGame({ players: P(3), specials: ['cloud'] });
    g = toRound(g, 0, [0, 1, 0]);
    g = startPlay(g);
    g = setTricks(g, 1, 1);
    g = setCloud(g, { seat: 0, delta: -1 });
    expect(() => scoreRound(g)).toThrow();
  });
});

describe('bid restriction', () => {
  it('always: the last bidder cannot make bids match the tricks', () => {
    let g = newGame({ players: P(3), rules: { restriction: 'always' } });
    g = toRound(g, 2, []);
    // round 3: seat 2 gets the first card, so seat 1 bids last
    g = placeBid(g, 2, 1); g = placeBid(g, 0, 1);
    expect(forbiddenBid(g, 1)?.bid).toBe(1);
    expect(() => placeBid(g, 1, 1)).toThrow();
    expect(() => placeBid(g, 1, 0)).not.toThrow();
  });
  it('leader: only applies when the last bidder leads alone', () => {
    let g = newGame({ players: P(3), rules: { restriction: 'leader' } });
    // round 1: seat 0 bids 1 and takes it (leads alone)
    g = playRound(g, [1, 0, 0], [1, 0, 0]);
    g = nextRound(g); // round 2: first card seat 1, so seat 0 bids last
    g = setTrump(g, null);
    g = placeBid(g, 1, 1); g = placeBid(g, 2, 0);
    expect(forbiddenBid(g, 0)?.bid).toBe(1);
  });
  it('does nothing with hidden bids', () => {
    let g = newGame({ players: P(3), rules: { restriction: 'always' }, bidMode: 'hidden' });
    g = toRound(g, 0, []);
    g = placeBid(g, 0, 0); g = placeBid(g, 1, 0);
    expect(forbiddenBid(g, 2)).toBeNull();
  });
});

describe('custom scoring', () => {
  it('uses the house values', () => {
    let g = newGame({ players: P(3), rules: { made: 30, perTrick: 5, penalty: 5 } });
    g = playRound(g, [1, 1, 0], [1, 0, 0]);
    expect(currentTotals(g)).toEqual([35, -5, 30]);
  });
});

describe('older saved games', () => {
  it('get the new fields filled in', () => {
    const old = { ...newGame({ players: P(3) }) } as Partial<Game>;
    delete old.bidMode; delete old.specials;
    (old.rounds as any)[0] = { bids: [null, null, null], tricks: [null, null, null], trump: null, log: [] };
    const g = normalizeGame(old as Game);
    expect(g.bidMode).toBe('open');
    expect(g.rounds[0].bombs).toBe(0);
    expect(g.rules.restriction).toBe('none');
  });
});

describe('trump changes', () => {
  it('can change mid-round without changing phase', () => {
    let g = newGame({ players: P(3) });
    g = toRound(g, 0, [1, 0, 0]);
    g = startPlay(g);
    g = changeTrump(g, { kind: 'suit', suit: 'clubs' });
    expect(g.phase).toBe('tricks');
  });
});

describe('player stats', () => {
  it('counts games, wins and accuracy by name across games', () => {
    const play = (bidsT: [number[], number[]][]) => {
      let g = newGame({ players: [{ id: 'a', name: 'Ali', banner: 0 }, { id: 'b', name: 'Jonah', banner: 1 }, { id: 'c', name: 'Maya', banner: 2 }], totalRounds: bidsT.length });
      bidsT.forEach(([b, t], k) => { g = playRound(g, b, t); if (k < bidsT.length - 1) g = nextRound(g); });
      return g;
    };
    const g1 = play([[[1, 0, 0], [1, 0, 0]]]);
    const g2 = play([[[0, 1, 0], [0, 1, 0]]]);
    const s = playerStats([g1, g2]);
    const ali = s.find((x) => x.name === 'Ali')!;
    expect(ali.games).toBe(2);
    expect(ali.exact).toBe(2);
    expect(headToHead([g1, g2], 'Ali', 'Jonah')).toEqual({ games: 2, aAhead: 1, bAhead: 1, ties: 0 });
  });
});

import { addPlayTime, formatDuration, HOUR_MS } from './engine';

describe('play time', () => {
  it('adds time and reports when an hour is struck', () => {
    let g = newGame({ players: P(3) });
    let r = addPlayTime(g, HOUR_MS - 1000);
    expect(r.hourStruck).toBeNull();
    r = addPlayTime(r.game, 2000);
    expect(r.hourStruck).toBe(1);
    expect(r.game.playMs).toBe(HOUR_MS + 1000);
  });
  it('formats durations plainly', () => {
    expect(formatDuration(20_000)).toBe('under a minute');
    expect(formatDuration(23 * 60_000)).toBe('23 min');
    expect(formatDuration(HOUR_MS)).toBe('1 h');
    expect(formatDuration(HOUR_MS + 47 * 60_000)).toBe('1 h 47 min');
  });
  it('older saved games start at zero', () => {
    const old = { ...newGame({ players: P(3) }) } as Partial<Game>;
    delete old.playMs;
    expect(normalizeGame(old as Game).playMs).toBe(0);
  });
});

describe('editing a bid during play', () => {
  it('keeps the tricks entered and scores the new bid', () => {
    let g = newGame({ players: P(3) });
    g = nextRound(playRound(g, [1, 0, 0], [1, 0, 0]));
    g = setTrump(g, null);
    [0, 1, 2].forEach((i) => { g = placeBid(g, i, 0); });
    g = startPlay(g);
    g = setTricks(g, 0, 2);
    g = placeBid(g, 0, 2);
    expect(g.phase).toBe('tricks');
    expect(g.rounds[1].tricks[0]).toBe(2);
    g = scoreRound(g);
    expect(results(g)[1].deltas[0]).toBe(40);
  });
});

import { streaks, soleLeader } from './engine';
describe('streaks and the crown', () => {
  it('counts made bids in a row', () => {
    let g = newGame({ players: [{ id: 'a', name: 'A', banner: 0 }, { id: 'b', name: 'B', banner: 1 }, { id: 'c', name: 'C', banner: 2 }], firstCardStart: 0, totalRounds: 5, trickMode: 'end' });
    const play = (bids: number[], tricks: number[]) => {
      g = setTrump(g, { kind: 'jester' });
      bids.forEach((b, i) => { g = placeBid(g, bidOrder(g, g.rounds.length - 1)[i], b); });
      g = startPlay(g);
      tricks.forEach((t, i) => { g = setTricks(g, i, t); });
      g = scoreRound(g);
    };
    play([0, 0, 1], [0, 0, 1]);
    g = nextRound(g);
    const order = bidOrder(g, 1);
    // bids are placed in bid order, so map them back to seats
    const bySeat = [1, 0, 1];
    g = setTrump(g, { kind: 'jester' });
    order.forEach((seat) => { g = placeBid(g, seat, bySeat[seat]); });
    g = startPlay(g);
    [1, 1, 0].forEach((t, i) => { g = setTricks(g, i, t); });
    g = scoreRound(g);
    expect(streaks(g)).toEqual([2, 0, 0]);
    expect(streaks(g, 1)).toEqual([1, 1, 1]);
  });
  it('only crowns a leader who is alone in first', () => {
    expect(soleLeader([10, 30, 20])).toBe(1);
    expect(soleLeader([30, 30, 20])).toBeNull();
    expect(soleLeader([0, 0, 0])).toBeNull();
  });
});
