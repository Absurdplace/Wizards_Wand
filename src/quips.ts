// What the Wizard and the Jester say. Buttons and errors stay plain;
// the characters get the personality.

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];

export const word = (n: number) => WORDS[n] ?? String(n);

function pick<T>(list: T[], seed: number): T {
  return list[Math.abs(seed) % list.length];
}

export function roundStartLine(hand: number, round: number, total: number): string {
  if (round === 0) return 'One card each. Even you lot can manage this.';
  if (round === total - 1) return 'Last round. Every card dealt, no trump, no mercy.';
  return pick([
    `${word(hand)} cards. Do try to count past three.`,
    `${word(hand)} cards each. I’m watching the ledger.`,
    `Round ${round + 1}. Bid wisely, or bid loudly.`,
    `${word(hand)} cards. Somebody is about to be wrong.`,
  ], round);
}

export function trumpLine(kind: 'suit' | 'wizard' | 'jester', picker: string, seed: number): string {
  if (kind === 'wizard') return `That’s my card! ${picker}, name the trump suit.`;
  if (kind === 'jester') return pick(['The Jester. No trump this round, then.', 'A Jester turned up. No trump. How fitting.'], seed);
  return 'Which suit came up? Tap it below.';
}

export function bidLine(total: number, hand: number, allIn: boolean): string {
  if (!allIn) return '';
  const tricks = `${word(hand).toLowerCase()} ${hand === 1 ? 'trick' : 'tricks'}`;
  if (total === hand) return `${word(total)} bid for ${tricks}. Somebody is lying.`;
  if (total > hand) return `${word(total)} bid for ${tricks}. Greedy lot.`;
  return `Only ${word(total).toLowerCase()} bid for ${tricks}. Timid.`;
}

export interface ScoreContext {
  names: string[];
  bids: number[];
  tricks: number[];
  round: number;
}

export function scoreLine(c: ScoreContext): { who: 'wizard' | 'jester'; text: string } {
  const diffs = c.bids.map((b, i) => c.tricks[i] - b);
  let worst = -1;
  diffs.forEach((d, i) => { if (worst < 0 || Math.abs(d) > Math.abs(diffs[worst])) worst = i; });
  const madeAll = diffs.every((d) => d === 0);
  const bigMade = c.bids.map((b, i) => ({ b, i })).filter((x) => x.b >= 3 && diffs[x.i] === 0).sort((a, b) => b.b - a.b)[0];
  if (worst >= 0 && Math.abs(diffs[worst]) >= 2) {
    const n = c.names[worst];
    const d = diffs[worst];
    return {
      who: 'jester',
      text: pick([
        `${word(Math.abs(d))} ${d > 0 ? 'over' : 'under'}, ${n}! I couldn’t have done it better myself.`,
        `${n} bid ${c.bids[worst]} and took ${c.tricks[worst]}. Marvellous!`,
        `Ha! ${n}, that was a masterpiece of misjudgement.`,
      ], c.round),
    };
  }
  if (madeAll) return { who: 'wizard', text: 'Every bid made. Suspicious. Very suspicious.' };
  if (bigMade) return { who: 'wizard', text: `${c.names[bigMade.i]} called ${word(bigMade.b).toLowerCase()} and took ${word(bigMade.b).toLowerCase()}. Hmph. Impressive.` };
  if (worst >= 0 && diffs[worst] !== 0) {
    return { who: 'jester', text: pick([`Close, ${c.names[worst]}. Close doesn’t count.`, `Off by one, ${c.names[worst]}. The worst kind of wrong.`], c.round) };
  }
  return { who: 'wizard', text: 'The ledger does not lie.' };
}

export function finalLine(winner: string, tied: boolean): string {
  if (tied) return 'A tie. I refuse to choose. Share the crown.';
  return `${winner} wins. Take the crown before I change my mind.`;
}
