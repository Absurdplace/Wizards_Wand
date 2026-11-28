import { createContext, useContext } from 'react';

// Shared state for the room's toys: who is talking, whether the cat has
// stormed off, and which season it is outside the window.

export interface Said { text: string; who: 'wizard' | 'fortune' | 'jester'; id: number }
export type Season = 'winter' | 'october' | 'none';

export interface WorldState {
  names: string[];
  line: Said | null;
  say: (text: string, who?: Said['who']) => void;
  catAway: boolean;
  catBack: boolean;
  scareCat: () => void;
  season: Season;
}

export const WorldContext = createContext<WorldState | null>(null);
export const useWorld = () => useContext(WorldContext);

/** What a character's bubble should show: a fresh reaction to a tap if there is one, otherwise its usual line. */
export function useSaid(text: string): { text: string; className?: string } {
  const world = useWorld();
  const line = world?.line;
  if (!line) return { text };
  return { text: line.text, className: line.who === 'fortune' ? 'bubble-fortune' : undefined };
}

export function currentSeason(now = new Date()): Season {
  try {
    const q = new URLSearchParams(window.location.search).get('season');
    if (q === 'winter' || q === 'october' || q === 'none') return q;
  } catch { /* no URL to read */ }
  const m = now.getMonth();
  if (m === 11 || m === 0 || m === 1) return 'winter';
  if (m === 9) return 'october';
  return 'none';
}
