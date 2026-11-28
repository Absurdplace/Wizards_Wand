// What the Wizard and the Jester say. Buttons and errors stay plain;
// the characters get the personality.
//
// Lines inside a game come from a shuffled order seeded by the game, so they
// don't repeat until a list runs out. Tap reactions cycle through their own
// shuffled queues for the session.

import { soleLeader } from './engine';

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];

export const word = (n: number) => WORDS[n] ?? String(n);
const low = (n: number) => word(n).toLowerCase();

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function shuffled<T>(list: T[], seed: number): T[] {
  const a = [...list];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The same line for the same moment in the same game, but no repeats until the list runs out. */
function stable(list: string[], key: string, index: number): string {
  const perm = shuffled(list, hash(key));
  return perm[((index % perm.length) + perm.length) % perm.length];
}

const queues = new Map<string, string[]>();
/** A fresh line every call, cycling through a shuffled list before repeating. */
function cycle(name: string, list: string[]): string {
  let q = queues.get(name);
  if (!q || q.length === 0) {
    q = shuffled(list, (Math.random() * 2 ** 31) | 0);
    queues.set(name, q);
  }
  return q.pop()!;
}

const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// ---------------- Round starts ----------------

const ROUND_START = [
  '{N} cards. Do try to count past three.',
  '{N} cards each. I’m watching the ledger.',
  'Round {R}. Bid wisely, or bid loudly.',
  '{N} cards. Somebody is about to be wrong.',
  '{N} cards. Look at them properly this time.',
  'Round {R}. My quill is sharpened.',
  '{N} cards. Think before you bid. Novel idea.',
  'Round {R}. The candles grow shorter, and so does my patience.',
  '{N} cards. Hold them so I can’t see. I can see.',
  'Round {R}. Somebody shuffle better next time.',
  '{N} cards. A fine number for a fine disaster.',
  'Round {R}. I have a good feeling about this. I’m lying.',
  '{N} cards each. Remember: zero is a number too.',
  'Round {R}. Let the bidding begin, and the regret follow.',
  '{N} cards. Trust your hand. Or don’t. I enjoy both.',
  'Round {R}. I once bid nine and took nine. You never will.',
  '{N} cards. Sort them by suit. Yes, all of you.',
  'Round {R}. The tower is listening.',
  '{N} cards. No peeking at your neighbour. I saw that.',
  'Round {R}. May the trump be ever in your favour.',
];

export function roundStartLine(hand: number, round: number, total: number, seed = ''): string {
  if (round === 0) return stable(['One card each. Even you lot can manage this.', 'One card. One chance. Don’t waste it.', 'A single card each. Let’s ease you in gently.'], seed + 'r1', 0);
  if (round === total - 1) return stable(['Last round. Every card dealt, no trump, no mercy.', 'The final round. Legends are made here. Mostly not.', 'Last round. Make it count, or make it funny.', 'Final round. I’ll remember this one.'], seed + 'last', 0);
  const hour = new Date().getHours();
  if (hour < 4 && round % 3 === 0) {
    return fill(stable(['It’s past midnight. Wizards need sleep too, you know.', 'Do none of you have beds? Round {R}, then.', 'The moon is high and so are the stakes. Round {R}.', 'Even the cat is yawning. Round {R}.'], seed + 'late', round), { R: String(round + 1) });
  }
  return fill(stable(ROUND_START, seed + 'start', round), { N: word(hand), R: String(round + 1) });
}

// ---------------- Trump ----------------

export function trumpLine(kind: 'suit' | 'wizard' | 'jester', picker: string, round: number, seed = ''): string {
  if (kind === 'wizard') return fill(stable([
    'That’s my card! {P}, name the trump suit.',
    'A Wizard! Naturally. {P}, choose trump.',
    'Ah, a fine portrait of me. {P}, pick a suit.',
    'The Wizard appears! {P}, the trump is yours to name.',
  ], seed + 'tw', round), { P: picker });
  if (kind === 'jester') return stable([
    'The Jester. No trump this round, then.',
    'A Jester turned up. No trump. How fitting.',
    'The fool! No trump. Chaos it is.',
    'No trump this round. Blame the Jester.',
  ], seed + 'tj', round);
  return stable(['Which suit came up? Tap it below.', 'A suit card. Show me which.', 'Tell me the trump suit, then.'], seed + 'ts', round);
}

// ---------------- Bids ----------------

export function bidLine(total: number, hand: number, allIn: boolean, seed = '', round = 0, zeros = 0): string {
  if (!allIn) return '';
  const tricks = `${low(hand)} ${hand === 1 ? 'trick' : 'tricks'}`;
  const v = { T: word(total), t: low(total), K: tricks };
  if (zeros >= 3 && hand >= 3) return stable(['So many zeros. Is everyone scared?', 'A table full of zeros. Brave, brave cowards.', 'Zero, zero, zero. Nothing ventured.'], seed + 'bz', round);
  if (total === hand) return fill(stable([
    '{T} bid for {K}. Somebody is lying.',
    '{T} bid for {K}. Perfectly balanced. Suspicious.',
    'Bids match the tricks exactly. Someone will crack.',
    '{T} for {K}. Every trick spoken for. Delicious.',
    'An exact match. This will end in tears.',
  ], seed + 'be', round), v);
  if (total > hand) return fill(stable([
    '{T} bid for {K}. Greedy lot.',
    '{T} bid for {K}. Not everyone gets fed tonight.',
    'Overbid! {T} for {K}. Somebody will go hungry.',
    '{T} for {K}? The maths does not support your optimism.',
    'Too many bids. I do love a scramble.',
  ], seed + 'bo', round), v);
  return fill(stable([
    'Only {t} bid for {K}. Timid.',
    'Only {t} for {K}. Somebody will be forced to win.',
    'Underbid! Tricks will be handed out like soup.',
    '{T} for {K}. Who’s taking the leftovers?',
    'So modest. Someone will win a trick they didn’t want.',
  ], seed + 'bu', round), v);
}

export function tricksLine(state: 'start' | 'live' | 'done', seed = '', round = 0, trick = 0, hand = 0): string {
  if (state === 'done') return stable(['All counted. Let’s see the damage.', 'The tricks are in. Brace yourselves.', 'Counted. Now for the reckoning.', 'Every trick accounted for. Let’s score it.'], seed + 'kd', round);
  if (state === 'live') return trick ? `Trick ${trick} of ${hand}. Who takes it?` : stable(['Tap whoever wins each trick.', 'Play on. Tap the winner of each trick.', 'I’ll keep count. You keep playing.'], seed + 'kl', round);
  return stable(['Who won what? Be honest.', 'Tell me the tricks. Truthfully.', 'Count your tricks. Out loud. Slowly.', 'How many did you take? Don’t round up.'], seed + 'ks', round);
}

// ---------------- Scoring ----------------

export interface ScoreContext {
  names: string[];
  bids: number[];
  tricks: number[];
  round: number;
  seed?: string;
  before?: number[]; // totals before this round
  after?: number[]; // totals after this round
  streaksBefore?: number[]; // made bids in a row going into this round
}

function rankOf(totals: number[], i: number) {
  return totals.filter((t) => t > totals[i]).length;
}

export function scoreLine(c: ScoreContext): { who: 'wizard' | 'jester'; text: string; mood?: 'grumble' | 'cheer' } {
  const seed = c.seed ?? '';
  const r = c.round;
  const diffs = c.bids.map((b, i) => c.tricks[i] - b);
  let worst = -1;
  diffs.forEach((d, i) => { if (worst < 0 || Math.abs(d) > Math.abs(diffs[worst])) worst = i; });
  const n = (i: number) => c.names[i];
  const madeAll = diffs.every((d) => d === 0);
  const missedAll = diffs.every((d) => d !== 0);
  const bigMade = c.bids.map((b, i) => ({ b, i })).filter((x) => x.b >= 3 && diffs[x.i] === 0).sort((a, b) => b.b - a.b)[0];
  const prevLead = soleLeader(c.before);
  const newLead = soleLeader(c.after);
  const broke = (c.streaksBefore ?? []).map((s, i) => ({ s, i })).filter((x) => x.s >= 3 && diffs[x.i] !== 0).sort((a, b) => b.s - a.s)[0];
  const climber = c.before && c.after && r > 0
    ? c.names.map((_, i) => ({ i, up: rankOf(c.before!, i) - rankOf(c.after!, i) })).filter((x) => x.up >= 2).sort((a, b) => b.up - a.up)[0]
    : undefined;
  const zeroBust = c.bids.map((b, i) => ({ b, i })).find((x) => x.b === 0 && diffs[x.i] > 0);

  if (worst >= 0 && Math.abs(diffs[worst]) >= 3) {
    const d = diffs[worst];
    return { who: 'jester', text: fill(stable([
      '{X} {W}, {P}! A masterpiece!',
      '{P} bid {B} and took {T}. I couldn’t have planned it better!',
      'Ha! {P}, that was spectacular. Spectacularly wrong!',
      '{X} off, {P}! I’m framing this one.',
      'Encore, {P}! Do it again!',
    ], seed + 'j3', r), { X: word(Math.abs(d)), W: d > 0 ? 'over' : 'under', P: n(worst), B: String(c.bids[worst]), T: String(c.tricks[worst]) }) };
  }
  if (newLead !== null && newLead !== prevLead && r > 0) {
    return { who: 'wizard', text: fill(stable([
      'A new leader! {P} takes the crown. For now.',
      '{P} leads! Enjoy it. It never lasts.',
      'The crown moves to {P}. I’ll polish it.',
      '{P} on top. The rest of you, try harder.',
      'All hail {P}, the new leader. Briefly.',
    ], seed + 'wl', r), { P: n(newLead) }) };
  }
  if (worst >= 0 && Math.abs(diffs[worst]) >= 2) {
    const d = diffs[worst];
    return { who: 'jester', text: fill(stable([
      '{X} {W}, {P}! I couldn’t have done it better myself.',
      '{P} bid {B} and took {T}. Marvellous!',
      'Ha! {P}, that was a masterpiece of misjudgement.',
      'Oh {P}. Oh no. Oh yes!',
      '{P}, were you playing a different game?',
      '{X} off, {P}! The Jester salutes you!',
    ], seed + 'j2', r), { X: word(Math.abs(d)), W: d > 0 ? 'over' : 'under', P: n(worst), B: String(c.bids[worst]), T: String(c.tricks[worst]) }) };
  }
  if (broke) {
    return { who: 'jester', text: fill(stable([
      '{S} in a row, {P}, and now this! Ha!',
      'There goes {P}’s streak! Pop!',
      'All good things end, {P}. Especially yours.',
      '{P}’s hot streak? Snuffed like a candle!',
    ], seed + 'jb', r), { S: word(broke.s), P: n(broke.i) }) };
  }
  if (madeAll) return { who: 'wizard', mood: 'grumble', text: stable(['Every bid made. Suspicious. Very suspicious.', 'Everyone made it? Who’s been reading my spellbook?', 'Perfect round. I’m checking the deck for marks.', 'All correct. How dull. Well done, I suppose.'], seed + 'wa', r) };
  if (missedAll) return { who: 'jester', text: stable(['Nobody made it! Best round ever!', 'Everyone missed! I love you all!', 'Not a single bid made! Bravo, fools!'], seed + 'jm', r) };
  if (bigMade) {
    return { who: 'wizard', mood: 'grumble', text: fill(stable([
      '{P} called {b} and took {b}. Hmph. Impressive.',
      '{B} bid, {b} taken. {P}, have you been practising?',
      '{P} made {b}. Fine. That was good. Don’t let it go to your head.',
      'Well played, {P}. I’ll deny saying that.',
      '{P}, {b} on the nose. Almost wizardly.',
    ], seed + 'wb', r), { P: n(bigMade.i), b: low(bigMade.b), B: word(bigMade.b) }) };
  }
  if (climber) {
    return { who: 'wizard', text: fill(stable(['{P} climbs the table! Look out, everyone.', 'A comeback from {P}! The tower stirs.', 'Up you go, {P}. Don’t look down.'], seed + 'wc', r), { P: n(climber.i) }) };
  }
  if (zeroBust) {
    return { who: 'jester', text: fill(stable(['{P} bid nothing and got something! Ha!', 'Zero, {P}? The cards had other plans!', 'Nothing was the plan, {P}. Nothing!', 'You tried to hide, {P}. The tricks found you!'], seed + 'jz', r), { P: n(zeroBust.i) }) };
  }
  if (worst >= 0 && diffs[worst] !== 0) {
    return { who: 'jester', text: fill(stable([
      'Close, {P}. Close doesn’t count.',
      'Off by one, {P}. The worst kind of wrong.',
      'So near, {P}! So very wrong!',
      'One trick, {P}! One!',
      '{P}, a whisker away from glory. Ha!',
      'Almost, {P}. Almost is my favourite word.',
      'One off, {P}. I felt that from here.',
      '{P}, you were this close. Tiny violin.',
    ], seed + 'j1', r), { P: n(worst) }) };
  }
  return { who: 'wizard', text: stable(['The ledger does not lie.', 'Scored and sealed.', 'Another round in the book.'], seed + 'wd', r) };
}

export function finalLine(winner: string, tied: boolean, seed = ''): string {
  if (tied) return stable(['A tie. I refuse to choose. Share the crown.', 'Tied! One crown, two heads. Take turns.', 'A draw. How diplomatic. How boring.'], seed + 'ft', 0);
  return fill(stable([
    '{P} wins. Take the crown before I change my mind.',
    '{P} wins! I knew it all along. Mostly.',
    'All bow to {P}! Not too low, mind your backs.',
    '{P}, champion of the tower. Until next time.',
    'Victory to {P}! The rest of you, rematch?',
    '{P} wins. The candles are stubs and so are your scores.',
  ], seed + 'fw', 0), { P: winner });
}

// ---------------- Home ----------------

const HOME_NEW = [
  'Welcome to my tower. I keep the score. You keep quiet.',
  'Ah, visitors. Shuffle up, I’ll fetch my quill.',
  'Another game? My ledger is ready. Are you?',
  'Wipe your feet. Then deal.',
  'The cat says hello. The cat is lying.',
  'Come in, come in. Mind the potions.',
];
const HOME_BACK = [
  'Back already? Your game is where you left it.',
  'Your game waits, exactly as you left it. I didn’t touch a thing.',
  'Ah, you’ve returned. The candles kept burning.',
  'The scores are safe. I guarded them personally.',
];
export const homeLine = (inProgress: boolean) => (inProgress ? cycle('homeBack', HOME_BACK) : cycle('home', HOME_NEW));

// ---------------- Tap reactions (fresh each time) ----------------

const POKES = [
  'Must you?', 'I am not a button.', 'Poke me again and see what happens.', 'Hmph.', 'Yes? I’m busy keeping score.',
  'That tickles. Stop it.', 'I was a great wizard once. Still am.', 'Hands off the robe.', 'You’ll smudge my beard.',
  'Do I poke you while you bid?', 'Careful. I bite. Metaphorically.', 'The ledger needs me, not your finger.',
  'I see you. I always see you.', 'Ow. Not really. But ow.', 'Is it my turn? It’s never my turn.',
];
export const pokeLine = () => cycle('poke', POKES);
export const ENOUGH = 'Enough!';

const JESTER_TAPS = ['Honk!', 'Honk honk!', 'Did I scare you? Good!', 'Want to see a trick? A card trick!', 'Juggling is easy. Bidding is hard!', 'Ha! Again!', 'Ta-da!', 'I’m the funniest card in the deck!'];
export const jesterTapLine = () => cycle('jester', JESTER_TAPS);

const JESTER_FINALE = [
  'Ta-da! I’m the Wizard now. Bow!',
  'Hat trick! Get it? A HAT trick!',
  'Look how wise I am. Ask me anything. Except maths.',
  'The Wizard won’t mind. He has a spare. Probably.',
  'For my next trick, I’ll make your points vanish!',
];
export const jesterFinaleLine = () => cycle('jesterFinale', JESTER_FINALE);

const FORTUNES = [
  'I see… someone bidding zero and regretting it.', 'The cards whisper of a Wizard coming soon.', 'A great reversal of fortune approaches.',
  'Beware the one who bids last.', 'I see a Jester in your future. Many Jesters.', 'Someone at this table will overbid. Badly.',
  'The crown will change heads tonight.', 'Trump will betray you when you least expect it.', 'The stars say: count your tricks again.',
  'I see snacks. Someone should get snacks.', 'A comeback is written in the mist.', 'The mist is cloudy. Ask again after this round.',
  'Bid what you hold, not what you hope.', 'One of you is secretly winning. Very secretly.', 'I foresee a rematch.',
  '{P} has a lucky round coming.', '{P} will win a trick they didn’t want.', '{P} should bid lower. Trust the ball.',
  '{P} is thinking about zero right now.', 'The ball sees {P} wearing the crown. Maybe.',
];
export function fortuneLine(names: string[]): string {
  const f = cycle('fortune', FORTUNES);
  const p = names.length ? names[Math.floor(Math.random() * names.length)] : 'someone';
  return fill(f, { P: p });
}

const PORTRAIT = ['“Straighten me at once!” grumbles Great-great-grandwizard.', 'The portrait glares at you.', '“In my day we kept score on stone tablets.”', '“Put me back, you scoundrel!”'];
export const portraitLine = () => cycle('portrait', PORTRAIT);

const YAWNS = ['*yawn* Two hours already? Carry on.', 'Is it bedtime? It feels like bedtime.', '*yawn* Don’t mind me. Keep playing.', 'My beard is getting tired.'];
export const yawnLine = () => cycle('yawn', YAWNS);

const WAKES = ['Hm? I wasn’t asleep. I was thinking.', 'Who’s there? Oh. You.', '*snort* I saw everything. Everything!', 'Resting my eyes. Wizards do that.'];
export const wakeLine = () => cycle('wake', WAKES);
