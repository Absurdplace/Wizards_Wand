// Pure scoring engine. Every score, total and standing is derived from the
// game's inputs (bids, tricks and special-card effects per round), so editing
// any past round recalculates everything after it.

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Trump =
  | { kind: 'suit'; suit: Suit }
  | { kind: 'wizard'; suit: Suit | null }
  | { kind: 'jester' }
  | { kind: 'special'; card: SpecialId; suit: Suit | null }; // null suit = no trump

export interface Player {
  id: string;
  name: string;
  banner: number; // index into the banner designs
}

/** Who may not make total bids equal the tricks available. */
export type Restriction = 'none' | 'leader' | 'always' | 'final';
export type BidMode = 'open' | 'hidden' | 'secret';
export type Phase = 'trump' | 'bids' | 'tricks' | 'scored';
export type TrickMode = 'end' | 'live';

export interface Rules {
  made: number; // bonus for making your bid exactly
  perTrick: number; // per trick taken, when the bid is made
  penalty: number; // lost per trick over or under
  restriction: Restriction;
}

export const STANDARD_RULES: Rules = { made: 20, perTrick: 10, penalty: 10, restriction: 'none' };

// ---- Anniversary-edition special cards ----

export type SpecialId = 'shapeshifter' | 'dragon' | 'fairy' | 'bomb' | 'werewolf' | 'juggler' | 'cloud' | 'witch' | 'vampire';

export interface SpecialDef {
  id: SpecialId;
  name: string;
  /** What happens if it is turned up for trump. */
  asTrump: 'pick' | 'none';
  effect: string;
  scoring?: string;
}

export const SPECIALS: SpecialDef[] = [
  { id: 'shapeshifter', name: 'Shapeshifter', asTrump: 'pick', effect: 'Played as a Wizard or a Jester, its owner’s choice.' },
  { id: 'dragon', name: 'Dragon', asTrump: 'pick', effect: 'Beats every Wizard and wins the trick, unless the Fairy is in it too.' },
  { id: 'fairy', name: 'Fairy', asTrump: 'none', effect: 'Wins any trick that also holds the Dragon.' },
  { id: 'bomb', name: 'Bomb', asTrump: 'none', effect: 'Nobody wins the trick. Whoever would have won it leads next.', scoring: 'The trick counts toward no one’s bid.' },
  { id: 'werewolf', name: 'Werewolf', asTrump: 'pick', effect: 'Before bidding, its holder swaps it for the trump card and names a new trump, or no trump.' },
  { id: 'juggler', name: 'Juggler', asTrump: 'pick', effect: 'Counts as 7½ of a suit its player names. After its trick, everyone passes a card to the left.' },
  { id: 'cloud', name: 'Cloud', asTrump: 'pick', effect: 'Counts as 9¾ of a suit its player names.', scoring: 'Whoever wins its trick must change their bid by +1 or −1 (not if a Bomb is in the same trick).' },
  { id: 'witch', name: 'Witch', asTrump: 'none', effect: 'After the trick is decided, swaps a card from hand with one in the trick.' },
  { id: 'vampire', name: 'Vampire', asTrump: 'pick', effect: 'Copies the card turned up for trump, effects and all; may reveal a new trump mid-round.' },
];

export function specialDef(id: SpecialId): SpecialDef {
  return SPECIALS.find((s) => s.id === id)!;
}

export interface CloudEffect { seat: number; delta: 1 | -1 }

export interface Round {
  bids: (number | null)[];
  tricks: (number | null)[];
  trump: Trump | null;
  log: number[]; // live tally: seat per trick in order, -1 for a bombed trick
  bombs: number; // tricks won by nobody
  cloud: CloudEffect | null;
}

export interface Game {
  id: string;
  createdAt: number;
  finishedAt?: number;
  players: Player[];
  firstCardStart: number; // seat index that gets the first card in round 1
  totalRounds: number;
  rules: Rules;
  trickMode: TrickMode;
  bidMode: BidMode;
  specials: SpecialId[];
  rounds: Round[]; // rounds started so far; the last is the current one
  phase: Phase;
  playMs: number; // active play time, paused while the app is hidden or idle
}

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;
export const DECK_SIZE = 60;

export function maxRounds(playerCount: number): number {
  return Math.floor(DECK_SIZE / playerCount);
}

export function handSize(roundIndex: number): number {
  return roundIndex + 1;
}

export function firstCardSeat(game: Pick<Game, 'firstCardStart' | 'players'>, roundIndex: number): number {
  return (game.firstCardStart + roundIndex) % game.players.length;
}

/** Seat indices in bidding order for a round, starting with the first-card player. */
export function bidOrder(game: Pick<Game, 'firstCardStart' | 'players'>, roundIndex: number): number[] {
  const n = game.players.length;
  const start = firstCardSeat(game, roundIndex);
  return Array.from({ length: n }, (_, i) => (start + i) % n);
}

export function scoreHand(bid: number, tricks: number, rules: Pick<Rules, 'made' | 'perTrick' | 'penalty'> = STANDARD_RULES): number {
  if (bid === tricks) return rules.made + rules.perTrick * tricks;
  return -rules.penalty * Math.abs(tricks - bid);
}

/** The bid a player is scored on: their bid, moved by the Cloud if they won its trick. */
export function effectiveBid(round: Round, seat: number): number {
  const b = round.bids[seat] ?? 0;
  return round.cloud && round.cloud.seat === seat ? Math.max(0, b + round.cloud.delta) : b;
}

/** Tricks that someone actually won this round (bombed tricks don't count). */
export function tricksTarget(round: Round, roundIndex: number): number {
  return Math.max(0, handSize(roundIndex) - (round.bombs ?? 0));
}

export function emptyRound(playerCount: number): Round {
  return {
    bids: Array(playerCount).fill(null),
    tricks: Array(playerCount).fill(null),
    trump: null,
    log: [],
    bombs: 0,
    cloud: null,
  };
}

export function newGame(opts: {
  players: Player[];
  firstCardStart?: number;
  totalRounds?: number;
  rules?: Partial<Rules>;
  trickMode?: TrickMode;
  bidMode?: BidMode;
  specials?: SpecialId[];
  id?: string;
  now?: number;
}): Game {
  const n = opts.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error(`Wizard needs ${MIN_PLAYERS}–${MAX_PLAYERS} players`);
  const total = Math.max(1, Math.min(opts.totalRounds ?? maxRounds(n), maxRounds(n)));
  return {
    id: opts.id ?? Math.random().toString(36).slice(2, 10),
    createdAt: opts.now ?? Date.now(),
    players: opts.players,
    firstCardStart: ((opts.firstCardStart ?? 0) % n + n) % n,
    totalRounds: total,
    rules: { ...STANDARD_RULES, ...(opts.rules ?? {}) },
    trickMode: opts.trickMode ?? 'end',
    bidMode: opts.bidMode ?? 'open',
    specials: opts.specials ?? [],
    rounds: [emptyRound(n)],
    phase: 'trump',
    playMs: 0,
  };
}

/** Fills in fields added in later versions so older saved games keep working. */
export function normalizeGame(g: Game): Game {
  return {
    ...g,
    rules: { ...STANDARD_RULES, ...(g.rules ?? {}) },
    bidMode: g.bidMode ?? 'open',
    specials: g.specials ?? [],
    playMs: g.playMs ?? 0,
    rounds: g.rounds.map((r) => ({ ...r, log: r.log ?? [], bombs: r.bombs ?? 0, cloud: r.cloud ?? null })),
  };
}

export function bidsComplete(round: Round): boolean {
  return round.bids.every((b) => b !== null);
}

export function tricksEntered(round: Round): number {
  return round.tricks.reduce<number>((a, t) => a + (t ?? 0), 0);
}

export function tricksValid(round: Round, roundIndex: number): boolean {
  return round.tricks.every((t) => t !== null) && tricksEntered(round) === tricksTarget(round, roundIndex);
}

export function bidTotal(round: Round): number {
  return round.bids.reduce<number>((a, b) => a + (b ?? 0), 0);
}

/** Rounds whose results are final (every round before the current one, plus the current one once scored). */
export function scoredRoundCount(game: Game): number {
  return game.phase === 'scored' ? game.rounds.length : game.rounds.length - 1;
}

export interface RoundResult {
  deltas: number[];
  totals: number[]; // running totals after this round
}

export function results(game: Game): RoundResult[] {
  const n = game.players.length;
  const out: RoundResult[] = [];
  let totals = Array(n).fill(0);
  const count = scoredRoundCount(game);
  for (let r = 0; r < count; r++) {
    const round = game.rounds[r];
    const deltas = round.bids.map((_, i) => scoreHand(effectiveBid(round, i), round.tricks[i] ?? 0, game.rules));
    totals = totals.map((t, i) => t + deltas[i]);
    out.push({ deltas, totals });
  }
  return out;
}

export function currentTotals(game: Game): number[] {
  const res = results(game);
  return res.length ? res[res.length - 1].totals : Array(game.players.length).fill(0);
}

export function totalsBefore(game: Game, roundIndex: number): number[] {
  const res = results(game);
  return roundIndex > 0 && res[roundIndex - 1] ? res[roundIndex - 1].totals : Array(game.players.length).fill(0);
}

/** Made bids in a row for each seat, counting back from the last of the first `upto` rounds. */
export function streaks(game: Game, upto = scoredRoundCount(game)): number[] {
  return game.players.map((_, seat) => {
    let n = 0;
    for (let r = Math.min(upto, scoredRoundCount(game)) - 1; r >= 0; r--) {
      const round = game.rounds[r];
      if (effectiveBid(round, seat) === (round.tricks[seat] ?? -1)) n++;
      else break;
    }
    return n;
  });
}

/** The seat that is alone in first place, or null when nobody has scored yet or first place is shared. */
export function soleLeader(totals?: number[]): number | null {
  if (!totals || !totals.length) return null;
  const max = Math.max(...totals);
  const top = totals.flatMap((t, i) => (t === max ? [i] : []));
  return top.length === 1 ? top[0] : null;
}

export interface Standing {
  seat: number;
  total: number;
  rank: number; // 1-based, shared on ties
  tied: boolean;
}

export function standings(totals: number[]): Standing[] {
  const sorted = totals.map((total, seat) => ({ seat, total })).sort((a, b) => b.total - a.total || a.seat - b.seat);
  return sorted.map((s) => {
    const rank = sorted.findIndex((o) => o.total === s.total) + 1;
    const tied = sorted.filter((o) => o.total === s.total).length > 1;
    return { ...s, rank, tied };
  });
}

export function rankLabel(s: Standing): string {
  return s.tied ? `${s.rank}=` : `${s.rank}`;
}

export function isFinished(game: Game): boolean {
  return game.phase === 'scored' && game.rounds.length === game.totalRounds;
}

/**
 * The one bid the last bidder may not make under the game's restriction rule,
 * with the reason, or null. Only applies to open bidding.
 */
export function forbiddenBid(game: Game, seat: number): { bid: number; reason: string } | null {
  const rule = game.rules.restriction;
  if (rule === 'none' || game.bidMode !== 'open') return null;
  const r = game.rounds.length - 1;
  const order = bidOrder(game, r);
  if (order[order.length - 1] !== seat) return null;
  const round = game.rounds[r];
  const others = order.slice(0, -1);
  if (others.some((s) => round.bids[s] === null)) return null;
  const hand = handSize(r);
  if (rule === 'final' && r !== game.totalRounds - 1) return null;
  if (rule === 'leader' || rule === 'final') {
    const st = standings(totalsBefore(game, r));
    const leaders = st.filter((s) => s.rank === 1);
    if (leaders.length !== 1 || leaders[0].seat !== seat || r === 0) return null;
  }
  const bid = hand - others.reduce((a, s) => a + (round.bids[s] ?? 0), 0);
  if (bid < 0 || bid > hand) return null;
  const why = rule === 'always' ? 'total bids can’t match the tricks' : 'the leader can’t make total bids match the tricks';
  return { bid, reason: `${bid} is off limits: ${why}` };
}

// ---- Actions (all return a new game; inputs are never mutated) ----

function cloneRound(r: Round): Round {
  return { bids: [...r.bids], tricks: [...r.tricks], trump: r.trump, log: [...r.log], bombs: r.bombs, cloud: r.cloud ? { ...r.cloud } : null };
}

function withCurrent(game: Game, fn: (r: Round) => void, phase?: Phase): Game {
  const rounds = game.rounds.map(cloneRound);
  fn(rounds[rounds.length - 1]);
  return { ...game, rounds, phase: phase ?? game.phase };
}

export function setTrump(game: Game, trump: Trump | null): Game {
  return withCurrent(game, (r) => { r.trump = trump; }, 'bids');
}

/** Change trump without leaving the current phase (Werewolf before bids, Vampire mid-round). */
export function changeTrump(game: Game, trump: Trump | null): Game {
  return withCurrent(game, (r) => { r.trump = trump; });
}

export function placeBid(game: Game, seat: number, bid: number): Game {
  const hand = handSize(game.rounds.length - 1);
  if (bid < 0 || bid > hand) throw new Error('Bid out of range');
  const f = forbiddenBid(game, seat);
  if (f && f.bid === bid) throw new Error(f.reason);
  return withCurrent(game, (r) => { r.bids[seat] = bid; });
}

export function clearBid(game: Game, seat: number): Game {
  return withCurrent(game, (r) => { r.bids[seat] = null; });
}

export function startPlay(game: Game): Game {
  const cur = game.rounds[game.rounds.length - 1];
  if (!bidsComplete(cur)) throw new Error('Not all bids are in');
  return withCurrent(game, (r) => {
    r.tricks = r.tricks.map(() => 0);
    r.log = [];
    r.bombs = 0;
    r.cloud = null;
  }, 'tricks');
}

export function setTricks(game: Game, seat: number, tricks: number): Game {
  const hand = handSize(game.rounds.length - 1);
  const v = Math.max(0, Math.min(hand, tricks));
  return withCurrent(game, (r) => { r.tricks[seat] = v; });
}

export function setBombs(game: Game, bombs: number): Game {
  const hand = handSize(game.rounds.length - 1);
  return withCurrent(game, (r) => { r.bombs = Math.max(0, Math.min(hand, bombs)); });
}

export function setCloud(game: Game, cloud: CloudEffect | null): Game {
  return withCurrent(game, (r) => { r.cloud = cloud; });
}

/** Live tally: give the next trick to a player, or -1 for a bombed trick. */
export function winTrick(game: Game, seat: number): Game {
  const hand = handSize(game.rounds.length - 1);
  const cur = game.rounds[game.rounds.length - 1];
  if (cur.log.length >= hand) return game;
  return withCurrent(game, (r) => {
    r.log.push(seat);
    if (seat === -1) r.bombs += 1;
    else r.tricks[seat] = (r.tricks[seat] ?? 0) + 1;
  });
}

export function undoTrick(game: Game): Game {
  const cur = game.rounds[game.rounds.length - 1];
  if (!cur.log.length) return game;
  return withCurrent(game, (r) => {
    const seat = r.log.pop()!;
    if (seat === -1) r.bombs = Math.max(0, r.bombs - 1);
    else r.tricks[seat] = Math.max(0, (r.tricks[seat] ?? 0) - 1);
  });
}

export function scoreRound(game: Game): Game {
  const idx = game.rounds.length - 1;
  const cur = game.rounds[idx];
  if (!tricksValid(cur, idx)) throw new Error('Tricks must add up to the tricks won this round');
  if (cur.cloud && (cur.bids[cur.cloud.seat] ?? 0) + cur.cloud.delta < 0) throw new Error('A bid of 0 can only go up with the Cloud');
  const next = { ...game, phase: 'scored' as Phase, rounds: game.rounds.map(cloneRound) };
  if (isFinished(next)) next.finishedAt = Date.now();
  return next;
}

export function nextRound(game: Game): Game {
  if (game.phase !== 'scored' || isFinished(game)) return game;
  return { ...game, rounds: [...game.rounds.map(cloneRound), emptyRound(game.players.length)], phase: 'trump' };
}

/** Replace a finished round's bids, tricks and special effects; totals after it recalculate automatically. */
export function editRound(game: Game, roundIndex: number, bids: number[], tricks: number[], extras?: { bombs?: number; cloud?: CloudEffect | null }): Game {
  const hand = handSize(roundIndex);
  const bombs = extras?.bombs ?? game.rounds[roundIndex].bombs ?? 0;
  const cloud = extras && 'cloud' in extras ? extras.cloud ?? null : game.rounds[roundIndex].cloud;
  if (bids.some((b) => b < 0 || b > hand)) throw new Error('Bid out of range');
  if (tricks.reduce((a, t) => a + t, 0) !== hand - bombs) throw new Error('Tricks must add up to the tricks won this round');
  const rounds = game.rounds.map(cloneRound);
  rounds[roundIndex] = { ...rounds[roundIndex], bids: [...bids], tricks: [...tricks], log: [], bombs, cloud };
  return { ...game, rounds };
}

// ---- Awards for the end of a game ----

export interface Award {
  title: string;
  seat: number;
  detail: string;
}

export function awards(game: Game): Award[] {
  const res = results(game);
  const n = game.players.length;
  if (!res.length) return [];
  const out: Award[] = [];
  const exact = Array(n).fill(0);
  const streak = Array(n).fill(0);
  const best = Array(n).fill(0);
  res.forEach((_, r) => {
    const round = game.rounds[r];
    for (let i = 0; i < n; i++) {
      if (effectiveBid(round, i) === round.tricks[i]) {
        exact[i]++;
        streak[i]++;
        best[i] = Math.max(best[i], streak[i]);
      } else streak[i] = 0;
    }
  });
  const top = (arr: number[]) => arr.indexOf(Math.max(...arr));
  const ex = top(exact);
  out.push({ title: 'The Oracle', seat: ex, detail: `${exact[ex]} of ${res.length} bids exactly right` });
  let bigRound = { seat: 0, v: -Infinity, r: 0 };
  let bigDrop = { seat: 0, v: Infinity, r: 0 };
  res.forEach((rr, r) => rr.deltas.forEach((d, i) => {
    if (d > bigRound.v) bigRound = { seat: i, v: d, r };
    if (d < bigDrop.v) bigDrop = { seat: i, v: d, r };
  }));
  out.push({ title: 'Big spell', seat: bigRound.seat, detail: `+${bigRound.v} in round ${bigRound.r + 1}` });
  if (bigDrop.v < 0) out.push({ title: 'Fizzled', seat: bigDrop.seat, detail: `${bigDrop.v} in round ${bigDrop.r + 1}` });
  const st = top(best);
  if (best[st] >= 2) out.push({ title: 'Hot streak', seat: st, detail: `${best[st]} made bids in a row` });
  return out;
}

// ---- Stats across finished games, by player name ----

export interface PlayerStats {
  name: string;
  games: number;
  wins: number;
  avgScore: number;
  best: number;
  bids: number;
  exact: number;
  zeroBids: number;
  zeroMade: number;
  over: number; // missed bids where they took more than they bid
  under: number;
  playMs: number;
}

export function playerStats(games: Game[]): PlayerStats[] {
  const map = new Map<string, PlayerStats & { sum: number }>();
  for (const g0 of games) {
    const g = normalizeGame(g0);
    if (!isFinished(g)) continue;
    const totals = currentTotals(g);
    const st = standings(totals);
    g.players.forEach((p, i) => {
      const key = p.name.trim().toLowerCase();
      const s = map.get(key) ?? { name: p.name, games: 0, wins: 0, avgScore: 0, best: -Infinity, bids: 0, exact: 0, zeroBids: 0, zeroMade: 0, over: 0, under: 0, playMs: 0, sum: 0 };
      s.games++;
      s.playMs += g.playMs ?? 0;
      s.sum += totals[i];
      s.best = Math.max(s.best, totals[i]);
      if (st.find((x) => x.seat === i)!.rank === 1) s.wins++;
      g.rounds.forEach((round) => {
        const b = effectiveBid(round, i);
        const t = round.tricks[i] ?? 0;
        s.bids++;
        if (b === t) s.exact++;
        else if (t > b) s.over++;
        else s.under++;
        if (b === 0) { s.zeroBids++; if (t === 0) s.zeroMade++; }
      });
      map.set(key, s);
    });
  }
  return [...map.values()]
    .map(({ sum, ...s }) => ({ ...s, avgScore: Math.round(sum / s.games) }))
    .sort((a, b) => b.wins - a.wins || b.games - a.games || a.name.localeCompare(b.name));
}

/** Head-to-head across games both played: how often each finished above the other. */
export function headToHead(games: Game[], a: string, b: string): { games: number; aAhead: number; bAhead: number; ties: number } {
  const A = a.trim().toLowerCase();
  const B = b.trim().toLowerCase();
  const out = { games: 0, aAhead: 0, bAhead: 0, ties: 0 };
  for (const g0 of games) {
    const g = normalizeGame(g0);
    if (!isFinished(g)) continue;
    const ia = g.players.findIndex((p) => p.name.trim().toLowerCase() === A);
    const ib = g.players.findIndex((p) => p.name.trim().toLowerCase() === B);
    if (ia < 0 || ib < 0) continue;
    const t = currentTotals(g);
    out.games++;
    if (t[ia] > t[ib]) out.aAhead++; else if (t[ib] > t[ia]) out.bAhead++; else out.ties++;
  }
  return out;
}

// ---- Play time ----

export const HOUR_MS = 3_600_000;

/** Adds active play time; returns the new game and how many full hours were just crossed. */
export function addPlayTime(game: Game, ms: number): { game: Game; hourStruck: number | null } {
  const before = game.playMs ?? 0;
  const after = before + Math.max(0, ms);
  const struck = Math.floor(after / HOUR_MS) > Math.floor(before / HOUR_MS) ? Math.floor(after / HOUR_MS) : null;
  return { game: { ...game, playMs: after }, hourStruck: struck };
}

export function formatDuration(ms: number): string {
  const mins = Math.floor((ms ?? 0) / 60000);
  if (mins < 1) return 'under a minute';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
