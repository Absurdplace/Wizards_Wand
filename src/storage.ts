import type { Game, TrickMode } from './engine';

export interface Settings {
  sound: boolean;
  motion: boolean; // animations on
  grain: boolean;
  trickMode: TrickMode;
}

export const DEFAULT_SETTINGS: Settings = { sound: true, motion: true, grain: true, trickMode: 'end' };

const KEYS = { game: 'ww.game', history: 'ww.history', roster: 'ww.roster', settings: 'ww.settings' };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the app still works for this session */
  }
}

export const store = {
  loadGame: () => read<Game | null>(KEYS.game, null),
  saveGame: (g: Game | null) => write(KEYS.game, g),
  loadHistory: () => read<Game[]>(KEYS.history, []),
  addToHistory: (g: Game) => {
    const h = read<Game[]>(KEYS.history, []).filter((x) => x.id !== g.id);
    write(KEYS.history, [g, ...h].slice(0, 50));
  },
  deleteFromHistory: (id: string) => {
    write(KEYS.history, read<Game[]>(KEYS.history, []).filter((x) => x.id !== id));
  },
  loadRoster: () => read<string[]>(KEYS.roster, []),
  saveRoster: (names: string[]) => {
    const old = read<string[]>(KEYS.roster, []);
    const merged = [...names, ...old.filter((n) => !names.some((m) => m.toLowerCase() === n.toLowerCase()))];
    write(KEYS.roster, merged.slice(0, 24));
  },
  loadSettings: () => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(KEYS.settings, {}) }),
  saveSettings: (s: Settings) => write(KEYS.settings, s),
  exportAll: () => JSON.stringify({ version: 1, game: read(KEYS.game, null), history: read(KEYS.history, []), roster: read(KEYS.roster, []) }, null, 2),
  importAll: (json: string) => {
    const data = JSON.parse(json);
    if (!data || data.version !== 1) throw new Error('This is not a Wizard’s Wand backup file');
    write(KEYS.game, data.game ?? null);
    write(KEYS.history, data.history ?? []);
    write(KEYS.roster, data.roster ?? []);
  },
};
