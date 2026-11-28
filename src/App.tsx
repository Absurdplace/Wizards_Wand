import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STANDARD_RULES, addPlayTime, changeTrump, formatDuration, clearBid, editRound, firstCardSeat, handSize, isFinished, newGame, nextRound, normalizeGame, placeBid,
  scoreRound, setBombs, setCloud, setTricks, setTrump, startPlay, undoTrick, winTrick, type Game, type Player, type TrickMode,
} from './engine';
import { store, type Settings } from './storage';
import { setSoundEnabled, sfx } from './sound';
import { word, yawnLine } from './quips';
import { WorldContext, currentSeason, type Said, type WorldState } from './world';
import { installMode, onInstallChange, promptInstall } from './install';
import { ClockContext, IconMenu, IconSheet } from './ui';
import { Setup, type GameOptions } from './screens/Setup';
import { BidEditDialog, BidsScreen, ScoredScreen, TricksScreen, TrumpChangeDialog, TrumpScreen } from './screens/Round';
import { Final, FixDialog, GameView, HistoryScreen, Home, InstallDialog, MenuDialog, RulesScreen, SettingsScreen, SheetDialog, StatsScreen } from './screens/Other';

type Screen = 'home' | 'setup' | 'game' | 'final' | 'settings' | 'history' | 'rules' | 'stats' | 'past';
type Overlay = null | { kind: 'install'; mode: 'ios' | 'manual' | 'prompt'; welcome?: boolean } | { kind: 'menu' } | { kind: 'sheet'; game?: Game } | { kind: 'fix'; round: number } | { kind: 'trump' } | { kind: 'bid'; seat: number };

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => store.loadSettings());
  const [game, setGame] = useState<Game | null>(() => { const g = store.loadGame(); return g ? normalizeGame(g) : null; });
  const [history, setHistory] = useState<Game[]>(() => store.loadHistory().map(normalizeGame));
  const [screen, setScreen] = useState<Screen>('home');
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [toast, setToast] = useState('');
  const [chime, setChime] = useState(0);
  const [viewing, setViewing] = useState<Game | null>(null);
  const [install, setInstall] = useState(() => installMode());
  useEffect(() => onInstallChange(() => setInstall(installMode())), []);
  // First visit from a shared link: offer to put the app on the home screen.
  useEffect(() => {
    let seen = true;
    try { seen = localStorage.getItem('ww.welcomed') === '1'; localStorage.setItem('ww.welcomed', '1'); } catch { /* no storage */ }
    if (seen) return;
    const t = window.setTimeout(() => {
      const mode = installMode();
      if (mode) setOverlay((o) => o ?? { kind: 'install', mode, welcome: true });
    }, 1200);
    return () => clearTimeout(t);
  }, []);
  const startInstall = async () => {
    sfx.tap();
    const mode = installMode();
    if (mode === 'prompt') { if (await promptInstall()) flash('Installed. Find Wizard\u2019s Wand on your home screen.'); setInstall(installMode()); }
    else if (mode === 'ios' || mode === 'manual') setOverlay({ kind: 'install', mode });
  };
  // What the characters just said in reply to a tap, and where the cat is.
  const [line, setLine] = useState<Said | null>(null);
  const lineTimer = useRef(0);
  const say = useCallback((text: string, who: Said['who'] = 'wizard') => {
    window.clearTimeout(lineTimer.current);
    setLine({ text, who, id: Date.now() });
    lineTimer.current = window.setTimeout(() => setLine(null), 3200 + text.length * 30);
  }, []);
  useEffect(() => { window.clearTimeout(lineTimer.current); setLine(null); }, [screen, game?.phase, game?.rounds.length]);
  const sceneKey = screen === 'game' && game ? `${game.id}-${game.rounds.length}` : screen;
  const [catGone, setCatGone] = useState<string | null>(null);
  const [catBackKey, setCatBackKey] = useState<string | null>(null);
  useEffect(() => {
    if (!catGone || catGone === sceneKey) return;
    setCatGone(null);
    setCatBackKey(sceneKey);
  }, [sceneKey, catGone]);
  useEffect(() => {
    if (!catBackKey) return;
    const t = window.setTimeout(() => setCatBackKey(null), 2500);
    return () => clearTimeout(t);
  }, [catBackKey]);
  const season = useMemo(() => currentSeason(), []);
  const undoStack = useRef<Game[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const prevScreen = useRef<Screen>('home');

  const motion = settings.motion;
  useEffect(() => { setSoundEnabled(settings.sound); store.saveSettings(settings); }, [settings]);

  // Keep the screen awake while a game is on.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (screen === 'game' && nav.wakeLock) nav.wakeLock.request('screen').then((l) => { lock = l; }).catch(() => {});
    return () => { lock?.release().catch(() => {}); };
  }, [screen]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [screen, game?.phase, game?.rounds.length]);

  // The grandfather clock: count active play time while a game is on screen.
  // Pauses when the app is hidden or nobody has touched it for 40 minutes.
  const gameId = game?.id;
  const gameOver = !!game?.finishedAt;
  useEffect(() => {
    if (screen !== 'game' || !gameId || gameOver) return;
    const IDLE_MS = 40 * 60_000;
    let last = Date.now();
    let lastInput = Date.now();
    const onInput = () => { lastInput = Date.now(); };
    const onVisible = () => { last = Date.now(); };
    const tick = () => {
      const now = Date.now();
      const dt = Math.min(now - last, 30_000);
      last = now;
      if (document.hidden || now - lastInput > IDLE_MS) return;
      const g = gameRef.current;
      if (!g || g.finishedAt) return;
      const { game: next, hourStruck } = addPlayTime(g, dt);
      gameRef.current = next;
      setGame(next);
      store.saveGame(next);
      if (hourStruck) {
        const n = Math.min(hourStruck, 12);
        for (let i = 0; i < n; i++) sfx.bong(i * 1.4);
        setChime(Date.now());
        if (hourStruck >= 2) window.setTimeout(() => say(yawnLine()), 3000);
        flash(`The clock strikes ${word(n).toLowerCase()}: ${word(hourStruck).toLowerCase()} ${hourStruck === 1 ? 'hour' : 'hours'} of play`);
      }
    };
    const id = window.setInterval(tick, 5000);
    window.addEventListener('pointerdown', onInput);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      tick();
      window.clearInterval(id);
      window.removeEventListener('pointerdown', onInput);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, gameId, gameOver]);

  const gameRef = useRef<Game | null>(game);
  const commit = useCallback((next: Game, undoable = true) => {
    const prev = gameRef.current;
    if (prev && undoable) {
      undoStack.current = [...undoStack.current.slice(-40), prev];
      setUndoCount(undoStack.current.length);
    }
    gameRef.current = next;
    setGame(next);
    store.saveGame(next);
    if (next.finishedAt && isFinished(next)) {
      store.addToHistory(next);
      setHistory(store.loadHistory().map(normalizeGame));
    }
  }, []);

  const act = (fn: (g: Game) => Game, undoable = true) => {
    if (!game) return;
    try { commit(fn(game), undoable); } catch (e) { sfx.error(); flash((e as Error).message); }
  };

  const flash = (msg: string) => { setToast(msg); window.setTimeout(() => setToast(''), 2600); };

  const undo = () => {
    const prev = undoStack.current.pop();
    setUndoCount(undoStack.current.length);
    if (prev) {
      const keep = { ...prev, playMs: Math.max(prev.playMs ?? 0, gameRef.current?.playMs ?? 0) }; // undo never rewinds the clock
      gameRef.current = keep; setGame(keep); store.saveGame(keep); sfx.tap(); flash('Undone');
    }
    setOverlay(null);
  };

  const start = (players: Player[], firstCard: number, rounds: number, mode: TrickMode, opts: GameOptions) => {
    store.saveRoster(players.map((p) => p.name));
    undoStack.current = []; setUndoCount(0);
    commit(newGame({ players, firstCardStart: firstCard, totalRounds: rounds, trickMode: mode, ...opts }), false);
    setScreen('game');
  };

  const rematch = () => {
    if (!game) return;
    undoStack.current = []; setUndoCount(0);
    commit(newGame({ players: game.players, firstCardStart: game.firstCardStart + 1, totalRounds: game.totalRounds, trickMode: game.trickMode, rules: game.rules, bidMode: game.bidMode, specials: game.specials }), false);
    setScreen('game');
  };

  const openSettings = () => { prevScreen.current = screen; setOverlay(null); setScreen('settings'); };
  const openRules = () => { prevScreen.current = screen; setOverlay(null); setScreen('rules'); };

  const exportBackup = () => {
    const json = store.exportAll();
    const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
    if (!framed) {
      try {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url; a.download = `wizards-wand-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        flash('Backup file saved');
        return;
      } catch { /* fall through to copying */ }
    }
    navigator.clipboard?.writeText(json)
      .then(() => flash('Backup copied. Paste it into a note to keep it safe.'))
      .catch(() => flash('Couldn\u2019t copy the backup on this device'));
  };

  const restoreText = (text: string) => {
    try {
      store.importAll(text);
      const raw = store.loadGame(); const g = raw ? normalizeGame(raw) : null; gameRef.current = g; setGame(g); setHistory(store.loadHistory().map(normalizeGame));
      flash('Backup restored');
    } catch (e) { flash(e instanceof Error ? e.message : 'That backup couldn\u2019t be read'); }
  };

  const importBackup = (file: File) => { file.text().then(restoreText).catch(() => flash('That file couldn\u2019t be read')); };

  let body: JSX.Element;
  if (screen === 'setup') {
    body = <Setup initialNames={game?.players.map((p) => p.name) ?? store.loadRoster().slice(0, 4)} roster={store.loadRoster()} trickMode={settings.trickMode}
      defaults={{ bidMode: game?.bidMode ?? 'open', specials: game?.specials ?? [], rules: game?.rules ?? STANDARD_RULES }}
      onStart={start} onBack={() => setScreen('home')} />;
  } else if (screen === 'settings') {
    body = <SettingsScreen settings={settings} onChange={setSettings} onBack={() => setScreen(prevScreen.current === 'settings' ? 'home' : prevScreen.current)} onExport={exportBackup} onImport={importBackup} onPaste={restoreText} onInstall={install ? startInstall : undefined} />;
  } else if (screen === 'rules') {
    body = <RulesScreen onBack={() => setScreen(prevScreen.current === 'rules' ? 'home' : prevScreen.current)} />;
  } else if (screen === 'stats') {
    body = <StatsScreen games={history} onBack={() => setScreen('home')} />;
  } else if (screen === 'history') {
    body = <HistoryScreen games={history} onBack={() => setScreen('home')} onOpen={(g) => { setViewing(g); setScreen('past'); }} />;
  } else if (screen === 'past' && viewing) {
    body = <GameView game={viewing} onBack={() => setScreen('history')} onSheet={() => setOverlay({ kind: 'sheet', game: viewing })}
      onRematch={() => {
        undoStack.current = []; setUndoCount(0);
        store.saveRoster(viewing.players.map((p) => p.name));
        commit(newGame({ players: viewing.players, firstCardStart: viewing.firstCardStart + 1, totalRounds: viewing.totalRounds, trickMode: viewing.trickMode, rules: viewing.rules, bidMode: viewing.bidMode, specials: viewing.specials }), false);
        setScreen('game');
      }}
      onDelete={() => {
        store.deleteFromHistory(viewing.id);
        const h = store.loadHistory().map(normalizeGame);
        setHistory(h); setViewing(null); setScreen(h.length ? 'history' : 'home'); flash('Game deleted');
      }} />;
  } else if (screen === 'final' && game) {
    body = <Final game={game} motion={motion} onRematch={rematch} onNew={() => setScreen('setup')} onHome={() => setScreen('home')} onSheet={() => setOverlay({ kind: 'sheet' })} />;
  } else if (screen === 'game' && game) {
    const r = game.rounds.length - 1;
    const header = (
      <div className="topbar">
        <button className="icon-btn" onClick={() => { sfx.tap(); setOverlay({ kind: 'menu' }); }} aria-label="Menu"><IconMenu /></button>
        <div className="mid">
          <h1 className="title">Round {r + 1} of {game.totalRounds}</h1>
          <div className="sub">{handSize(r)} {handSize(r) === 1 ? 'card' : 'cards'} · {game.players[firstCardSeat(game, r)].name} gets the first card</div>
        </div>
        <button className="icon-btn" onClick={() => { sfx.tap(); setOverlay({ kind: 'sheet' }); }} aria-label="Score sheet"><IconSheet /></button>
      </div>
    );
    let phase: JSX.Element;
    switch (game.phase) {
      case 'trump':
        phase = <TrumpScreen key={`t${r}`} game={game} motion={motion} onDone={(t) => act((g) => setTrump(g, t))} />;
        break;
      case 'bids':
        phase = <BidsScreen key={`b${r}`} game={game} motion={motion}
          onBid={(s, b) => act((g) => placeBid(g, s, b))} onClear={(s) => act((g) => clearBid(g, s))}
          onStart={() => act(startPlay)} onTrump={() => act((g) => ({ ...g, phase: 'trump' }))} />;
        break;
      case 'tricks':
        phase = <TricksScreen key={`k${r}`} game={game} motion={motion}
          onSet={(s, v) => act((g) => setTricks(g, s, v))} onWin={(s) => act((g) => winTrick(g, s))} onUndo={() => act(undoTrick)}
          onScore={() => act(scoreRound)}
          onBombs={(n) => act((g) => setBombs(g, n))} onCloud={(c) => act((g) => setCloud(g, c))}
          onTrump={() => setOverlay({ kind: 'trump' })}
          onEditBid={(seat) => setOverlay({ kind: 'bid', seat })}
          onMode={(m) => act((g) => {
            const cur = g.rounds[g.rounds.length - 1];
            // switching modes starts the count fresh so the live log stays honest
            const rounds = g.rounds.map((x, i) => (i === g.rounds.length - 1 ? { ...cur, tricks: cur.tricks.map(() => 0), log: [], bombs: 0 } : x));
            return { ...g, trickMode: m, rounds };
          })} />;
        break;
      default:
        phase = <ScoredScreen key={`s${r}-${game.rounds[r].tricks.join(',')}-${game.rounds[r].bids.join(',')}`} game={game} motion={motion}
          onNext={() => act(nextRound)} onFix={() => setOverlay({ kind: 'fix', round: r })} onFinal={() => setScreen('final')} />;
    }
    body = <>{header}{phase}</>;
  } else {
    body = <Home game={game} motion={motion} hasHistory={history.length > 0}
      onContinue={() => setScreen(game && isFinished(game) ? 'final' : 'game')} onNew={() => setScreen('setup')}
      onHistory={() => setScreen('history')} onSettings={openSettings} onStats={() => setScreen('stats')} onRules={openRules} onInstall={install ? startInstall : undefined} />;
  }

  const clockState = {
    playMs: game && !(screen === 'home' && game.finishedAt) ? game.playMs ?? 0 : 0,
    chime,
    onTap: () => { sfx.tick(); flash(game && !(screen === 'home' && game.finishedAt) ? `Played ${formatDuration(game.playMs ?? 0)} this game` : 'The clock starts when a game begins'); },
  };

  const world: WorldState = {
    names: game?.players.map((p) => p.name) ?? [],
    line, say,
    catAway: catGone === sceneKey,
    catBack: catBackKey === sceneKey,
    scareCat: () => setCatGone(sceneKey),
    season,
  };

  return (
    <WorldContext.Provider value={world}>
    <ClockContext.Provider value={clockState}>
    <div className={`shell ${motion ? '' : 'calm'}`}>
    <div className={`atmos ${settings.grain ? 'grain' : ''}`} aria-hidden="true" />
    <div className="app">
      {body}
    </div>
      {overlay?.kind === 'menu' && (
        <MenuDialog canUndo={undoCount > 0} onUndo={undo} onSheet={() => setOverlay({ kind: 'sheet' })} onSettings={openSettings}
          onHome={() => { setOverlay(null); setScreen('home'); }} onClose={() => setOverlay(null)} onRules={openRules} />
      )}
      {overlay?.kind === 'sheet' && (overlay.game ?? game) && (
        <SheetDialog game={(overlay.game ?? game)!} readOnly={!!overlay.game} onClose={() => setOverlay(null)} onFix={(round) => setOverlay({ kind: 'fix', round })} />
      )}
      {overlay?.kind === 'fix' && game && (
        <FixDialog game={game} roundIndex={overlay.round} onClose={() => setOverlay(null)}
          onSave={(b, t, x) => { act((g) => editRound(g, overlay.round, b, t, x)); setOverlay(null); flash(`Round ${overlay.round + 1} fixed. Totals updated.`); }} />
      )}
      {overlay?.kind === 'install' && (
        <InstallDialog mode={overlay.mode} welcome={overlay.welcome} onClose={() => setOverlay(null)}
          onInstall={async () => { setOverlay(null); if (await promptInstall()) flash('Installed. Find Wizard\u2019s Wand on your home screen.'); setInstall(installMode()); }} />
      )}
      {overlay?.kind === 'bid' && game && (
        <BidEditDialog game={game} seat={overlay.seat} onClose={() => setOverlay(null)}
          onSave={(b) => { const seat = overlay.seat; act((g) => placeBid(g, seat, b)); setOverlay(null); flash(`${game.players[seat].name}\u2019s bid changed`); }} />
      )}
      {overlay?.kind === 'trump' && game && (
        <TrumpChangeDialog current={game.rounds[game.rounds.length - 1].trump}
          onSave={(t) => { act((g) => changeTrump(g, t)); setOverlay(null); sfx.flip(); }} onClose={() => setOverlay(null)} />
      )}
      {toast && (
        <div role="status" className="toast" style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 30, background: 'var(--moon)', color: 'var(--ink)', border: '3px solid var(--shadow)', boxShadow: '3px 3px 0 var(--shadow)', padding: '8px 14px', fontWeight: 700, maxWidth: '90vw' }}>
          {toast}
        </div>
      )}
    </div>
    </ClockContext.Provider>
    </WorldContext.Provider>
  );
}
