import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SPECIALS, awards, currentTotals, effectiveBid, formatDuration, handSize, headToHead, playerStats, rankLabel, results, scoredRoundCount, standings,
  type CloudEffect, type Game,
} from '../engine';
import { SPECIAL_PAL, specialSprite } from '../sprites';
import type { Settings } from '../storage';
import { Banner, Bubble, Crown, IconBack, Pixel, Room, Wizard, Glyph } from '../ui';
import { finalLine, homeLine } from '../quips';
import { useSaid } from '../world';
import { sfx } from '../sound';

// ---------------- Home ----------------

export function Home({ game, motion, hasHistory, onContinue, onNew, onHistory, onSettings, onStats, onRules, onInstall }: {
  game: Game | null; motion: boolean; hasHistory: boolean;
  onContinue: () => void; onNew: () => void; onHistory: () => void; onSettings: () => void; onStats: () => void; onRules: () => void; onInstall?: () => void;
}) {
  const inProgress = game && !game.finishedAt;
  const greeting = useMemo(() => homeLine(!!inProgress), [inProgress]);
  const said = useSaid(greeting);
  return (
    <div>
      <div className="above" style={{ textAlign: 'center', paddingTop: 14 }}>
        <h1 className="title" style={{ fontSize: 40, textShadow: '3px 3px 0 #0B0812' }}>Wizard’s Wand</h1>
        <div className="sub">A scorekeeper for the card game Wizard</div>
      </div>
      <Room height={236} bleedTop={160} motion={motion} wizardShadow={6} painting={{ kind: 'art', index: new Date().getDate() }}
        progress={inProgress ? (game.rounds.length - 1) / Math.max(1, game.totalRounds - 1) : 0}>
        <div className="room-actor"><Wizard scale={6} /></div>
        <Bubble motion={motion} side="left" style={{ right: 10, top: 6, width: 124 }} text={said.text} className={said.className} />
      </Room>
      <div className="menu-list" style={{ marginTop: 22 }}>
        {inProgress && (
          <button className="btn" onClick={() => { sfx.tap(); onContinue(); }}>
            Continue game
            <span style={{ display: 'block', fontFamily: 'var(--body)', fontWeight: 400, fontSize: 14 }}>
              Round {game.rounds.length} of {game.totalRounds} · {game.players.map((p) => p.name).join(', ')}
            </span>
          </button>
        )}
        <button className={`btn ${inProgress ? 'btn-dark' : ''}`} onClick={() => { sfx.tap(); onNew(); }}>New game</button>
        {hasHistory && <button className="btn btn-dark" onClick={() => { sfx.tap(); onHistory(); }}>Game history</button>}
        {hasHistory && <button className="btn btn-dark" onClick={() => { sfx.tap(); onStats(); }}>Player stats</button>}
        <button className="btn btn-dark" onClick={() => { sfx.tap(); onRules(); }}>Rules</button>
        <button className="btn btn-dark" onClick={() => { sfx.tap(); onSettings(); }}>Settings</button>
        {onInstall && <button className="link-btn" onClick={onInstall}>Install the app on this device</button>}
      </div>
    </div>
  );
}

// ---------------- Final ----------------

export function Final({ game, motion, onRematch, onNew, onHome, onSheet }: {
  game: Game; motion: boolean; onRematch: () => void; onNew: () => void; onHome: () => void; onSheet: () => void;
}) {
  const totals = currentTotals(game);
  const st = standings(totals);
  const winners = st.filter((s) => s.rank === 1);
  const champ = game.players[winners[0].seat];
  const aw = awards(game);
  const said = useSaid(finalLine(champ.name, winners.length > 1, game.id));
  useEffect(() => { if (motion) sfx.fanfare(); }, [motion]);
  return (
    <div>
      <div className="above" style={{ textAlign: 'center', paddingTop: 10 }}>
        <div className="sub" style={{ marginTop: 0 }}>Game over · {game.totalRounds} rounds · played {formatDuration(game.playMs)}</div>
        <h1 className="title" style={{ fontSize: 32, marginTop: 6 }}>
          {winners.length > 1 ? `${winners.map((w) => game.players[w.seat].name).join(' & ')} tie` : `${champ.name} wins`}
        </h1>
      </div>
      <Room height={250} bleedTop={160} motion={motion} progress={1} painting={{ kind: 'art', index: 4 }} cat="calm">
        <div style={{ right: 46, bottom: 24, zIndex: 6 }}><Wizard scale={5} mood="cheer" /></div>
        <div style={{ left: '50%', top: 4, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 7 }}>
          <Crown scale={5} className={motion ? 'crown-drop' : undefined} />
          <div className={motion ? 'unfurl' : undefined} style={{ animationDelay: '0.5s' }}><Banner index={champ.banner} scale={9} /></div>
        </div>
        <Bubble motion={motion} side="left" style={{ right: 10, top: 4, width: 124 }} text={said.text} className={said.className} />
      </Room>

      <div className="ledger sealed" style={{ marginTop: 18 }}>
        <div className="ledger-head"><h2 className="h2">Final standings</h2></div>
        {st.map((s) => (
          <div key={s.seat} className="row">
            <span className="pixel" style={{ width: 28, fontWeight: 700, fontSize: 18, textAlign: 'center' }}>{rankLabel(s)}</span>
            <Banner index={game.players[s.seat].banner} />
            <span style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>{game.players[s.seat].name}</span>
            <span className="value">{s.total}</span>
          </div>
        ))}
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">The story of the game</h2></div>
        <ScoreChart game={game} />
      </div>

      {aw.length > 0 && (
        <div className="ledger" style={{ marginTop: 16 }}>
          <div className="ledger-head"><h2 className="h2">Awards</h2></div>
          {aw.map((a) => (
            <div key={a.title} className="row">
              <Banner index={game.players[a.seat].banner} />
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', fontWeight: 700 }}>{a.title}: {game.players[a.seat].name}</span>
                <span className="muted" style={{ fontSize: 13 }}>{a.detail}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="menu-list" style={{ marginTop: 18 }}>
        <button className="btn" onClick={() => { sfx.tap(); onRematch(); }}>Rematch</button>
        <button className="btn btn-dark" onClick={() => { sfx.tap(); onSheet(); }}>Score sheet</button>
        <button className="btn btn-dark" onClick={() => { sfx.tap(); onNew(); }}>New players</button>
        <button className="link-btn" onClick={onHome}>Home</button>
      </div>
    </div>
  );
}

const DASHES = ['', '6 3', '2 3', '8 3 2 3', '1 2', '10 4'];

function ScoreChart({ game }: { game: Game }) {
  const res = results(game);
  const n = game.players.length;
  const W = 330, H = 190, padL = 34, padR = 64, padT = 10, padB = 24;
  const series = game.players.map((_, i) => [0, ...res.map((r) => r.totals[i])]);
  const all = series.flat();
  const lo = Math.min(0, ...all), hi = Math.max(10, ...all);
  const X = (k: number) => padL + (k / Math.max(1, res.length)) * (W - padL - padR);
  const Y = (v: number) => padT + (1 - (v - lo) / (hi - lo || 1)) * (H - padT - padB);
  const step = Math.max(50, Math.ceil((hi - lo) / 4 / 50) * 50);
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const ends = series.map((s, i) => ({ i, y: Y(s[s.length - 1]) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 13) ends[k].y = ends[k - 1].y + 13;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Each player's total after every round">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={padL} x2={W - padR} y1={Y(v)} y2={Y(v)} stroke="#A8987A" strokeWidth={v === 0 ? 1.5 : 1} strokeDasharray={v === 0 ? '' : '2 3'} />
          <text x={padL - 5} y={Y(v) + 4} textAnchor="end" fontSize="10" fill="#5A4E3F">{v}</text>
        </g>
      ))}
      <text x={padL} y={H - 6} fontSize="10" fill="#5A4E3F">Round 1</text>
      <text x={W - padR} y={H - 6} fontSize="10" fill="#5A4E3F" textAnchor="end">{res.length}</text>
      {series.map((s, i) => (
        <polyline key={i} fill="none" stroke="#2B2333" strokeWidth="2" strokeDasharray={DASHES[i % DASHES.length]}
          points={s.map((v, k) => `${X(k)},${Y(v)}`).join(' ')} />
      ))}
      {ends.map((e) => (
        <text key={e.i} x={W - padR + 6} y={e.y + 4} fontSize="11" fontWeight="700" fill="#2B2333">{game.players[e.i].name}</text>
      ))}
      {n > 0 && null}
    </svg>
  );
}

// ---------------- Score sheet + fixing a round ----------------

export function SheetDialog({ game, onClose, onFix, readOnly }: { game: Game; onClose: () => void; onFix?: (r: number) => void; readOnly?: boolean }) {
  const res = results(game);
  const scored = scoredRoundCount(game);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Score sheet" tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="ledger-head">
          <h2 className="h2">Score sheet</h2>
          <button className="step" style={{ width: 'auto', padding: '0 12px', fontSize: 15 }} onClick={onClose}>Close</button>
        </div>
        {!readOnly && <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>Tap a round to fix its bids or tricks. Every total after it updates.</p>}
        <div className="grid-wrap">
          <table className="score">
            <thead>
              <tr>
                <th scope="col">Round</th>
                {game.players.map((p) => <th key={p.id} scope="col">{p.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {game.rounds.map((round, r) => {
                const done = r < scored;
                return (
                  <tr key={r} className={done && !readOnly ? 'fixable' : ''} onClick={() => done && !readOnly && onFix?.(r)}>
                    <th scope="row" style={{ fontWeight: 700 }}>
                      {done && !readOnly ? <button className="rn" style={{ background: 'none', border: 0, padding: 0, textDecoration: 'underline', color: 'inherit' }} aria-label={`Fix round ${r + 1}`}>{r + 1}</button> : <span className="rn">{r + 1}</span>}
                      <span className="bt">{handSize(r)} {handSize(r) === 1 ? 'card' : 'cards'}{round.bombs ? `, ${round.bombs} bombed` : ''}</span>
                    </th>
                    {game.players.map((p, i) => (
                      <td key={p.id}>
                        {done ? <span className="tot">{res[r].totals[i]}</span> : <span className="muted">…</span>}
                        <span className="bt">{round.bids[i] === null ? '–' : (done || game.bidMode !== 'secret') ? (round.cloud?.seat === i ? `${round.bids[i]}\u2192${effectiveBid(round, i)}` : round.bids[i]) : '?'} bid · {done ? round.tricks[i] : '–'} won</span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function FixDialog({ game, roundIndex, onSave, onClose }: {
  game: Game; roundIndex: number; onSave: (bids: number[], tricks: number[], extras: { bombs: number; cloud: CloudEffect | null }) => void; onClose: () => void;
}) {
  const round = game.rounds[roundIndex];
  const hand = handSize(roundIndex);
  const [bids, setBids] = useState(round.bids.map((b) => b ?? 0));
  const [tricks, setTricks] = useState(round.tricks.map((t) => t ?? 0));
  const [bombs, setBombs] = useState(round.bombs ?? 0);
  const [cloud, setCloud] = useState<CloudEffect | null>(round.cloud ?? null);
  const showBomb = game.specials.includes('bomb') || bombs > 0;
  const showCloud = game.specials.includes('cloud') || !!cloud;
  const target = hand - bombs;
  const sum = tricks.reduce((a, t) => a + t, 0);
  const cloudBad = !!cloud && bids[cloud.seat] + cloud.delta < 0;
  const set = (arr: number[], f: (a: number[]) => void, i: number, v: number) => { const c = [...arr]; c[i] = Math.max(0, Math.min(hand, v)); f(c); sfx.tap(); };
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Fix round ${roundIndex + 1}`} onClick={(e) => e.stopPropagation()}>
        <div className="ledger-head"><h2 className="h2">Fix round {roundIndex + 1}</h2><span className="muted" style={{ fontSize: 13 }}>{hand} {hand === 1 ? 'card' : 'cards'}</span></div>
        {game.players.map((p, i) => (
          <div key={p.id} style={{ borderTop: '2px dashed #A8987A', padding: '8px 0' }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>{p.name}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="muted" style={{ fontSize: 13, width: 30 }}>Bid</span>
                <button className="step" onClick={() => set(bids, setBids, i, bids[i] - 1)} disabled={bids[i] <= 0} aria-label={`Lower ${p.name}'s bid`}><Glyph name="minus" /></button>
                <span className="value" style={{ width: 26 }}>{bids[i]}</span>
                <button className="step" onClick={() => set(bids, setBids, i, bids[i] + 1)} disabled={bids[i] >= hand} aria-label={`Raise ${p.name}'s bid`}><Glyph name="plus" /></button>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="muted" style={{ fontSize: 13, width: 34 }}>Won</span>
                <button className="step" onClick={() => set(tricks, setTricks, i, tricks[i] - 1)} disabled={tricks[i] <= 0} aria-label={`One fewer trick for ${p.name}`}><Glyph name="minus" /></button>
                <span className="value" style={{ width: 26 }}>{tricks[i]}</span>
                <button className="step" onClick={() => set(tricks, setTricks, i, tricks[i] + 1)} disabled={tricks[i] >= hand} aria-label={`One more trick for ${p.name}`}><Glyph name="plus" /></button>
              </span>
            </div>
          </div>
        ))}
        {showBomb && (
          <div className="toggle-row">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}><Pixel map={specialSprite('bomb')} pal={SPECIAL_PAL} scale={2} /> Bombed tricks</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button className="step" onClick={() => { setBombs(Math.max(0, bombs - 1)); sfx.tap(); }} disabled={bombs <= 0} aria-label="One fewer bombed trick"><Glyph name="minus" /></button>
              <span className="value" style={{ width: 26 }}>{bombs}</span>
              <button className="step" onClick={() => { setBombs(Math.min(hand, bombs + 1)); sfx.tap(); }} disabled={bombs >= hand} aria-label="One more bombed trick"><Glyph name="plus" /></button>
            </span>
          </div>
        )}
        {showCloud && (
          <div style={{ borderTop: '2px dashed #A8987A', paddingTop: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}><Pixel map={specialSprite('cloud')} pal={SPECIAL_PAL} scale={2} /> Cloud won by</div>
            <div className="seg" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <button aria-pressed={!cloud} onClick={() => setCloud(null)}>Nobody</button>
              {game.players.map((p, i) => <button key={p.id} aria-pressed={cloud?.seat === i} onClick={() => setCloud({ seat: i, delta: cloud?.delta ?? 1 })}>{p.name}</button>)}
            </div>
            {cloud && (
              <div className="seg" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: 8 }}>
                <button aria-pressed={cloud.delta === -1} onClick={() => setCloud({ ...cloud, delta: -1 })}>Bid −1</button>
                <button aria-pressed={cloud.delta === 1} onClick={() => setCloud({ ...cloud, delta: 1 })}>Bid +1</button>
              </div>
            )}
          </div>
        )}
        <p style={{ fontSize: 14, margin: '12px 0' }}>{cloudBad ? 'A bid of 0 can only go up with the Cloud.' : sum === target ? `Tricks add up to ${target}.` : `Tricks add up to ${sum}; this round has ${target}.`}</p>
        <div className="menu-list">
          <button className="btn" disabled={sum !== target || cloudBad} onClick={() => onSave(bids, tricks, { bombs, cloud })}>Save round {roundIndex + 1}</button>
          <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Menu ----------------

export function MenuDialog({ canUndo, onUndo, onSheet, onSettings, onHome, onClose, onRules }: {
  canUndo: boolean; onUndo: () => void; onSheet: () => void; onSettings: () => void; onHome: () => void; onClose: () => void; onRules: () => void;
}) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
        <div className="ledger-head"><h2 className="h2">Menu</h2></div>
        <div className="menu-list">
          <button className="btn btn-small" disabled={!canUndo} onClick={onUndo}>Undo last change</button>
          <button className="btn btn-small btn-dark" onClick={onSheet}>Score sheet</button>
          <button className="btn btn-small btn-dark" onClick={onRules}>Rules</button>
          <button className="btn btn-small btn-dark" onClick={onSettings}>Settings</button>
          <button className="btn btn-small btn-dark" onClick={onHome}>Save and go home</button>
          <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={onClose}>Back to the game</button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Settings ----------------

export function SettingsScreen({ settings, onChange, onBack, onExport, onImport, onPaste, onInstall }: {
  settings: Settings; onChange: (s: Settings) => void; onBack: () => void; onExport: () => void; onImport: (file: File) => void; onPaste: (text: string) => void; onInstall?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasted, setPasted] = useState('');
  const toggle = (key: 'sound' | 'motion' | 'grain', label: string, hint: string) => (
    <div className="toggle-row">
      <div><div style={{ fontWeight: 700 }}>{label}</div><div className="muted" style={{ fontSize: 13 }}>{hint}</div></div>
      <button className="switch" role="switch" aria-checked={settings[key]} aria-label={label} onClick={() => { onChange({ ...settings, [key]: !settings[key] }); sfx.tap(); }} />
    </div>
  );
  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><IconBack /></button>
        <div className="mid"><h1 className="title">Settings</h1></div>
        <div style={{ width: 44 }} />
      </div>
      <div className="ledger" style={{ marginTop: 16 }}>
        {toggle('sound', 'Sound', 'Coins, cards and characters')}
        {toggle('motion', 'Animations', 'Card flips, coin drops, characters moving')}
        {toggle('grain', 'Film grain', 'A light retro texture behind the tower')}
        <div className="toggle-row" style={{ flexDirection: 'column', alignItems: 'stretch', paddingTop: 10 }}>
          <div style={{ fontWeight: 700 }}>Count tricks in new games</div>
          <div className="seg" role="group" aria-label="Count tricks" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <button aria-pressed={settings.trickMode === 'end'} onClick={() => onChange({ ...settings, trickMode: 'end' })}>At the end</button>
            <button aria-pressed={settings.trickMode === 'live'} onClick={() => onChange({ ...settings, trickMode: 'live' })}>Live, trick by trick</button>
          </div>
        </div>
      </div>
      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">Backup</h2></div>
        <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>Games are saved on this phone. Back up now and then so you never lose your history.</p>
        <div className="menu-list">
          <button className="btn btn-small" onClick={onExport}>Back up my games</button>
          <button className="btn btn-small btn-dark" onClick={() => fileRef.current?.click()}>Restore from a backup file</button>
          <label htmlFor="paste-backup" style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Or paste a backup</label>
          <textarea id="paste-backup" className="input" rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} style={{ fontWeight: 400, fontSize: 16, resize: 'vertical' }} />
          <button className="btn btn-small btn-dark" disabled={!pasted.trim()} onClick={() => { onPaste(pasted); setPasted(''); }}>Restore pasted backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose backup file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
        </div>
      </div>
      {onInstall && (
        <div className="ledger" style={{ marginTop: 16 }}>
          <div className="ledger-head"><h2 className="h2">Install</h2></div>
          <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>Put Wizard’s Wand on your home screen. It opens full screen and works with no signal.</p>
          <button className="btn btn-small" onClick={onInstall}>Install the app</button>
        </div>
      )}
      <p style={{ fontSize: 12, color: 'var(--paper)', marginTop: 18, lineHeight: 1.5 }}>
        Wizard’s Wand is an unofficial scorekeeper. Wizard is a registered trademark of Wizard Cards International.
      </p>
    </div>
  );
}

// ---------------- History ----------------

export function HistoryScreen({ games, onOpen, onBack }: { games: Game[]; onOpen: (g: Game) => void; onBack: () => void }) {
  const total = games.reduce((a, g) => a + (g.playMs ?? 0), 0);
  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><IconBack /></button>
        <div className="mid">
          <h1 className="title">Game history</h1>
          <div className="sub">{games.length} {games.length === 1 ? 'game' : 'games'}{total >= 60000 ? ` · ${formatDuration(total)} at the table` : ''}</div>
        </div>
        <div style={{ width: 44 }} />
      </div>
      <div className="ledger sealed" style={{ marginTop: 18 }}>
        {games.length === 0 && <p style={{ margin: 0 }}>Finished games appear here.</p>}
        {games.map((g) => {
          const st = standings(currentTotals(g));
          const winners = st.filter((s) => s.rank === 1);
          const w = g.players[winners[0].seat];
          return (
            <button key={g.id} className="row" onClick={() => { sfx.tap(); onOpen(g); }}
              style={{ width: '100%', background: 'none', border: 0, borderTop: '2px dashed #A8987A', textAlign: 'left', color: 'inherit', padding: '8px 0' }}>
              <Banner index={w.banner} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 700 }}>
                  {winners.length > 1 ? `${winners.map((x) => g.players[x.seat].name).join(' & ')} tied` : `${w.name} won`} with {st[0].total}
                </span>
                <span className="muted" style={{ display: 'block', fontSize: 13 }}>
                  {new Date(g.finishedAt ?? g.createdAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  {g.playMs ? ` · ${formatDuration(g.playMs)}` : ''} · {g.totalRounds} rounds
                </span>
                <span className="muted" style={{ display: 'block', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.players.map((p) => p.name).join(', ')}</span>
              </span>
              <span className="pixel" aria-hidden="true" style={{ fontSize: 18 }}>›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function GameView({ game, onBack, onSheet, onRematch, onDelete }: {
  game: Game; onBack: () => void; onSheet: () => void; onRematch: () => void; onDelete: () => void;
}) {
  const totals = currentTotals(game);
  const st = standings(totals);
  const winners = st.filter((s) => s.rank === 1);
  const champ = game.players[winners[0].seat];
  const aw = awards(game);
  const [confirm, setConfirm] = useState(false);
  const when = new Date(game.finishedAt ?? game.createdAt);
  const extras = [
    game.bidMode !== 'open' ? `${game.bidMode === 'hidden' ? 'Hidden' : 'Secret'} bids` : '',
    game.specials.length ? `${game.specials.length} special ${game.specials.length === 1 ? 'card' : 'cards'}` : '',
    game.rules.restriction !== 'none' ? 'Bid restriction' : '',
    game.rules.made !== 20 || game.rules.perTrick !== 10 || game.rules.penalty !== 10 ? 'House scoring' : '',
  ].filter(Boolean);
  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back to game history"><IconBack /></button>
        <div className="mid">
          <h1 className="title" style={{ fontSize: 22 }}>{when.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</h1>
          <div className="sub">{when.toLocaleDateString(undefined, { year: 'numeric' })} · {game.totalRounds} rounds{game.playMs ? ` · ${formatDuration(game.playMs)}` : ''}</div>
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div className="ledger sealed" style={{ marginTop: 18, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 10, marginTop: 4 }}>
          <Crown scale={3} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 2 }}><Banner index={champ.banner} scale={5} /></div>
        <h2 className="h2" style={{ fontSize: 24, marginTop: 8 }}>
          {winners.length > 1 ? `${winners.map((w) => game.players[w.seat].name).join(' & ')} tied` : `${champ.name} won`}
        </h2>
        {extras.length > 0 && <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>{extras.join(' · ')}</p>}
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">Final standings</h2></div>
        {st.map((s) => (
          <div key={s.seat} className="row">
            <span className="pixel" style={{ width: 28, fontWeight: 700, fontSize: 18, textAlign: 'center' }}>{rankLabel(s)}</span>
            <Banner index={game.players[s.seat].banner} />
            <span style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>{game.players[s.seat].name}</span>
            <span className="value">{s.total}</span>
          </div>
        ))}
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">The story of the game</h2></div>
        <ScoreChart game={game} />
      </div>

      {aw.length > 0 && (
        <div className="ledger" style={{ marginTop: 16 }}>
          <div className="ledger-head"><h2 className="h2">Awards</h2></div>
          {aw.map((a) => (
            <div key={a.title} className="row">
              <Banner index={game.players[a.seat].banner} />
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', fontWeight: 700 }}>{a.title}: {game.players[a.seat].name}</span>
                <span className="muted" style={{ fontSize: 13 }}>{a.detail}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="menu-list" style={{ marginTop: 18 }}>
        <button className="btn" onClick={() => { sfx.tap(); onSheet(); }}>Score sheet</button>
        <button className="btn btn-dark" onClick={() => { sfx.tap(); onRematch(); }}>Rematch</button>
        {confirm ? (
          <button className="btn btn-dark btn-small" onClick={onDelete}>Tap again to delete this game</button>
        ) : (
          <button className="link-btn" onClick={() => setConfirm(true)}>Delete this game</button>
        )}
      </div>
    </div>
  );
}

// ---------------- Rules ----------------

export function RulesScreen({ onBack }: { onBack: () => void }) {
  const [specialsOpen, setSpecialsOpen] = useState(false);
  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><IconBack /></button>
        <div className="mid"><h1 className="title">Rules</h1></div>
        <div style={{ width: 44 }} />
      </div>
      <div className="ledger" style={{ marginTop: 16 }}>
        <h2 className="h2">Scoring</h2>
        <p style={{ fontSize: 15, lineHeight: 1.5 }}>Make your bid exactly: 20 points plus 10 per trick. Miss it: lose 10 for every trick you were over or under. Bid 2 and take 2 is +40; bid 3 and take 1 is \u221220.</p>
        <h2 className="h2">Each round</h2>
        <ol style={{ fontSize: 15, lineHeight: 1.5, paddingLeft: 20, margin: '8px 0' }}>
          <li>Deal one more card than last round, then turn up the next card for trump. A Wizard: the first player dealt names trump. A Jester: no trump. Last round: no trump.</li>
          <li>Bid in turn, starting with the first player dealt.</li>
          <li>Follow suit if you can; a Wizard or Jester can always be played.</li>
          <li>The first Wizard wins the trick, else the highest trump, else the highest card of the suit led. Jesters lose, unless only Jesters are played.</li>
        </ol>
        <h2 className="h2">Game length</h2>
        <p style={{ fontSize: 15, lineHeight: 1.5 }}>60 cards divided by the players: 20 rounds for 3, 15 for 4, 12 for 5, 10 for 6.</p>
      </div>
      <div className="ledger" style={{ marginTop: 16 }}>
        <button onClick={() => { sfx.tap(); setSpecialsOpen(!specialsOpen); }} aria-expanded={specialsOpen}
          style={{ width: '100%', background: 'none', border: 0, padding: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--ink)', minHeight: 44 }}>
          <span className="h2">Special cards</span>
          <span className="muted" style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>Anniversary editions <Glyph name={specialsOpen ? 'up' : 'down'} /></span>
        </button>
        {specialsOpen && <p className="muted" style={{ fontSize: 13 }}>Turn them on under More options when you set up a game. With special cards in, one card always stays undealt, so even the last round has trump.</p>}
        {specialsOpen && SPECIALS.map((x) => (
          <div key={x.id} className="row" style={{ alignItems: 'flex-start', paddingTop: 10, paddingBottom: 10 }}>
            <span style={{ width: 28, display: 'flex', justifyContent: 'center', paddingTop: 2 }}><Pixel map={specialSprite(x.id)} pal={SPECIAL_PAL} scale={2} /></span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontWeight: 700 }}>{x.name}</span>
              <span style={{ display: 'block', fontSize: 14, lineHeight: 1.45 }}>{x.effect}{x.scoring ? ` ${x.scoring}` : ''}</span>
              <span className="muted" style={{ fontSize: 12 }}>Turned up for trump: {x.asTrump === 'pick' ? 'the first player dealt names trump' : 'no trump'}</span>
            </span>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, color: 'var(--paper)', marginTop: 18, lineHeight: 1.5 }}>Summarised from the U.S. Games and Amigo rulebooks. Wizard is a registered trademark of Wizard Cards International.</p>
    </div>
  );
}

// ---------------- Player stats ----------------

export function StatsScreen({ games, onBack }: { games: Game[]; onBack: () => void }) {
  const stats = playerStats(games);
  const names = stats.map((s) => s.name);
  const [a, setA] = useState(names[0] ?? '');
  const [b, setB] = useState(names[1] ?? '');
  const h2h = a && b && a !== b ? headToHead(games, a, b) : null;
  const pct = (x: number, of: number) => (of ? `${Math.round((x / of) * 100)}%` : '\u2013');
  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><IconBack /></button>
        <div className="mid"><h1 className="title">Player stats</h1><div className="sub">From {games.length} finished {games.length === 1 ? 'game' : 'games'}</div></div>
        <div style={{ width: 44 }} />
      </div>
      {stats.length === 0 && <div className="ledger" style={{ marginTop: 16 }}>Finish a game and stats appear here.</div>}
      {stats.map((s) => (
        <div key={s.name} className="ledger" style={{ marginTop: 14 }}>
          <div className="ledger-head">
            <h2 className="h2">{s.name}</h2>
            <span style={{ fontSize: 14 }}><b>{s.wins}</b> {s.wins === 1 ? 'win' : 'wins'} in {s.games}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {[
              ['Bids made', pct(s.exact, s.bids)],
              ['Average score', String(s.avgScore)],
              ['Best game', String(s.best)],
              ['Zero bids made', s.zeroBids ? `${s.zeroMade} of ${s.zeroBids}` : '\u2013'],
              ['Went over', pct(s.over, s.bids)],
              ['Went under', pct(s.under, s.bids)],
              ...(s.playMs >= 60000 ? [['Time played', formatDuration(s.playMs)]] : []),
            ].map(([label, v]) => (
              <div key={label} style={{ background: 'var(--paper-hi)', border: '2px solid var(--shadow)', padding: '8px 6px' }}>
                <div className="pixel" style={{ fontSize: 22, fontWeight: 700 }}>{v}</div>
                <div className="muted" style={{ fontSize: 12 }}>{label}</div>
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>
            {s.over + s.under === 0 ? 'Hasn\u2019t missed a bid yet.' : s.over > s.under * 1.3 ? 'Tends to take more tricks than they bid.' : s.under > s.over * 1.3 ? 'Tends to bid higher than they deliver.' : 'Misses fall evenly over and under.'}
          </p>
        </div>
      ))}
      {names.length >= 2 && (
        <div className="ledger" style={{ marginTop: 14 }}>
          <div className="ledger-head"><h2 className="h2">Head to head</h2></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label className="sr-only" htmlFor="h2h-a">First player</label>
            <select id="h2h-a" className="input" value={a} onChange={(e) => setA(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>
            <span className="pixel" style={{ fontSize: 16 }}>vs</span>
            <label className="sr-only" htmlFor="h2h-b">Second player</label>
            <select id="h2h-b" className="input" value={b} onChange={(e) => setB(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>
          </div>
          <p style={{ fontSize: 15, margin: '12px 0 0' }}>
            {!h2h ? 'Pick two different players.' : h2h.games === 0 ? `${a} and ${b} haven\u2019t finished a game together yet.` :
              `In ${h2h.games} ${h2h.games === 1 ? 'game' : 'games'} together, ${a} finished ahead ${h2h.aAhead} ${h2h.aAhead === 1 ? 'time' : 'times'} and ${b} ${h2h.bAhead}${h2h.ties ? `, with ${h2h.ties} tied` : ''}.`}
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------- Install help ----------------

export function InstallDialog({ mode, welcome, onInstall, onClose }: {
  mode: 'ios' | 'manual' | 'prompt'; welcome?: boolean; onInstall?: () => void; onClose: () => void;
}) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Install the app" onClick={(e) => e.stopPropagation()}>
        {welcome && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{ flex: 'none' }}><Wizard scale={3} /></div>
            <div style={{ minWidth: 0 }}>
              <h2 className="h2" style={{ fontSize: 22 }}>Welcome to the tower</h2>
              <p style={{ fontSize: 15, margin: '4px 0 0' }}>Put Wizard’s Wand on your home screen so it’s always one tap away.</p>
            </div>
          </div>
        )}
        {!welcome && <div className="ledger-head"><h2 className="h2">Install Wizard’s Wand</h2></div>}
        {mode === 'prompt' ? (
          <p style={{ fontSize: 16, lineHeight: 1.55, margin: '8px 0 12px' }}>Tap the button below, then tap <b>Install</b>.</p>
        ) : mode === 'ios' ? (
          <ol className="install-steps">
            <li><span className="step-n">1</span><span>Tap the <b>Share</b> button <span className="key"><ShareIcon /></span> at the bottom of the screen. Don’t see it? Tap <span className="key">•••</span> first.</span></li>
            <li><span className="step-n">2</span><span>Tap <span className="key">Add to Home Screen</span>. You may need to scroll down to find it.</span></li>
            <li><span className="step-n">3</span><span>Tap <span className="key">Add</span>. The Wizard is now on your home screen.</span></li>
          </ol>
        ) : (
          <p style={{ fontSize: 16, lineHeight: 1.55, margin: '8px 0 12px' }}>Open your browser’s menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
        )}
        <p className="muted" style={{ fontSize: 13, margin: '0 0 12px' }}>It’s free, needs no account, and works with no signal. Your games stay on this phone.</p>
        <div className="menu-list">
          {mode === 'prompt' && onInstall ? (
            <button className="btn" onClick={onInstall}>Install the app</button>
          ) : (
            <button className="btn btn-small" onClick={onClose}>Got it</button>
          )}
          {welcome && <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={onClose}>Not now</button>}
        </div>
      </div>
    </div>
  );
}

function ShareIcon() {
  return (
    <svg width="16" height="20" viewBox="0 0 8 10" shapeRendering="crispEdges" aria-label="Share" role="img" style={{ verticalAlign: '-3px' }}>
      <path d="M3 0h2v1h1v1H5v4H3V2H2V1h1zM0 3h2v1H1v5h6V4H6V3h2v7H0z" fill="currentColor" />
    </svg>
  );
}
