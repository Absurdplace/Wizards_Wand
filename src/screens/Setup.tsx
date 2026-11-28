import { useState } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS, SPECIALS, STANDARD_RULES, maxRounds, type BidMode, type Player, type Rules, type SpecialId, type TrickMode } from '../engine';
import { BANNERS, SPECIAL_PAL, specialSprite } from '../sprites';
import { Banner, Glyph, IconBack, Pixel } from '../ui';
import { sfx } from '../sound';

interface Draft { key: string; name: string; banner: number }

let keySeq = 0;
const mk = (name = '', banner = 0): Draft => ({ key: `d${keySeq++}`, name, banner });

export interface GameOptions { bidMode: BidMode; specials: SpecialId[]; rules: Rules }

export function Setup({ initialNames, roster, trickMode, defaults, onStart, onBack }: {
  initialNames: string[];
  roster: string[];
  trickMode: TrickMode;
  defaults: GameOptions;
  onStart: (players: Player[], firstCard: number, rounds: number, mode: TrickMode, opts: GameOptions) => void;
  onBack: () => void;
}) {
  const seed = initialNames.length >= MIN_PLAYERS ? initialNames.slice(0, MAX_PLAYERS) : ['', '', '', ''];
  const [rows, setRows] = useState<Draft[]>(() => seed.map((n, i) => mk(n, i)));
  const [first, setFirst] = useState(0);
  const [mode, setMode] = useState<TrickMode>(trickMode);
  const [roundsPick, setRoundsPick] = useState<number | null>(null);
  const [bidMode, setBidMode] = useState<BidMode>(defaults.bidMode);
  const [specials, setSpecials] = useState<SpecialId[]>(defaults.specials);
  const [rules, setRules] = useState<Rules>(defaults.rules);
  const standardScoring = rules.made === 20 && rules.perTrick === 10 && rules.penalty === 10;
  const [moreOpen, setMoreOpen] = useState(() => defaults.specials.length > 0);
  const extras = [
    specials.length ? `${specials.length} special ${specials.length === 1 ? 'card' : 'cards'}` : '',
    rules.restriction !== 'none' || !standardScoring ? 'house rules' : '',
  ].filter(Boolean);
  const moreSummary = extras.length ? extras.join(', ').replace(/^./, (c) => c.toUpperCase()) : 'Standard deck';
  const toggleSpecial = (id: SpecialId) => { sfx.tap(); setSpecials((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id])); };
  const num = (key: 'made' | 'perTrick' | 'penalty', label: string) => (
    <div className="toggle-row">
      <span style={{ fontWeight: 700 }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button className="step" onClick={() => setRules({ ...rules, [key]: Math.max(0, rules[key] - 5) })} disabled={rules[key] <= 0} aria-label={`Lower: ${label}`}><Glyph name="minus" /></button>
        <span className="value" style={{ minWidth: 34 }}>{rules[key]}</span>
        <button className="step" onClick={() => setRules({ ...rules, [key]: Math.min(100, rules[key] + 5) })} aria-label={`Raise: ${label}`}><Glyph name="plus" /></button>
      </span>
    </div>
  );

  const names = rows.map((r) => r.name.trim());
  const filled = names.filter(Boolean);
  const dupes = new Set(filled.map((n) => n.toLowerCase())).size !== filled.length;
  const count = rows.length;
  const full = maxRounds(Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, count)));
  const rounds = Math.min(roundsPick ?? full, full);
  const problem =
    count < MIN_PLAYERS ? `Wizard needs at least ${MIN_PLAYERS} players.` :
    filled.length < count ? 'Give every player a name.' :
    dupes ? 'Two players have the same name.' : '';

  const update = (i: number, patch: Partial<Draft>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    sfx.tap();
    setRows((rs) => { const c = [...rs]; [c[i], c[j]] = [c[j], c[i]]; return c; });
    if (first === i) setFirst(j); else if (first === j) setFirst(i);
  };
  const remove = (i: number) => {
    sfx.tap();
    setRows((rs) => rs.filter((_, j) => j !== i));
    if (first >= i && first > 0) setFirst(first - 1);
  };
  const add = (name = '') => {
    if (rows.length >= MAX_PLAYERS) return;
    sfx.tap();
    const used = new Set(rows.map((r) => r.banner));
    const banner = BANNERS.findIndex((_, b) => !used.has(b));
    setRows((rs) => [...rs, mk(name, banner < 0 ? rs.length : banner)]);
  };
  const addFromRoster = (name: string) => {
    const empty = rows.findIndex((r) => !r.name.trim());
    if (empty >= 0) update(empty, { name }); else add(name);
    sfx.tap();
  };
  const unusedRoster = roster.filter((n) => !names.some((m) => m.toLowerCase() === n.toLowerCase())).slice(0, 10);

  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><IconBack /></button>
        <div className="mid"><h1 className="title">New game</h1><div className="sub">Seats in order around the table</div></div>
        <div style={{ width: 44 }} />
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">Players</h2><span className="muted" style={{ fontSize: 13 }}>Tap a banner to change it</span></div>
        {rows.map((r, i) => (
          <div className="row" key={r.key} style={{ gap: 6, paddingTop: 6, paddingBottom: 6 }}>
            <button
              onClick={() => { sfx.tap(); update(i, { banner: (r.banner + 1) % BANNERS.length }); }}
              aria-label={`Change banner for ${r.name || `player ${i + 1}`}`}
              style={{ background: 'none', border: 0, padding: 4, minWidth: 32, minHeight: 44 }}
            ><Banner index={r.banner} /></button>
            <label className="sr-only" htmlFor={`pn-${r.key}`}>Player {i + 1} name</label>
            <input
              id={`pn-${r.key}`} className="input" value={r.name} maxLength={14} placeholder={`Player ${i + 1}`}
              onChange={(e) => update(i, { name: e.target.value })} autoComplete="off" style={{ flex: 1, minWidth: 0 }}
            />
            <button className="step pixel" style={{ width: 40, fontSize: 13, background: first === i ? 'var(--candle)' : undefined }}
              aria-pressed={first === i} aria-label={`${r.name || `Player ${i + 1}`} gets the first card`}
              onClick={() => { sfx.tap(); setFirst(i); }}>1st</button>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <button className="step" style={{ width: 32, height: 21, boxShadow: 'none', borderWidth: 2 }} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${r.name || `player ${i + 1}`} up`}><Glyph name="up" /></button>
              <button className="step" style={{ width: 32, height: 21, boxShadow: 'none', borderWidth: 2 }} disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${r.name || `player ${i + 1}`} down`}><Glyph name="down" /></button>
            </div>
            <button className="step" style={{ width: 36 }} disabled={rows.length <= MIN_PLAYERS} onClick={() => remove(i)} aria-label={`Remove ${r.name || `player ${i + 1}`}`}><Glyph name="cross" /></button>
          </div>
        ))}
        {rows.length < MAX_PLAYERS && (
          <button className="btn btn-small" style={{ marginTop: 10, background: 'var(--paper-hi)', boxShadow: '3px 3px 0 var(--shadow)' }} onClick={() => add()}>Add player</button>
        )}
        {unusedRoster.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Played before</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {unusedRoster.map((n) => (
                <button key={n} onClick={() => addFromRoster(n)} disabled={rows.length >= MAX_PLAYERS && !rows.some((r) => !r.name.trim())}
                  style={{ minHeight: 36, padding: '0 10px', border: '2px solid var(--shadow)', background: 'var(--paper-hi)', fontWeight: 700, color: 'var(--ink)' }}>
                  + {n}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">Game</h2></div>
        <div className="toggle-row">
          <div><div style={{ fontWeight: 700 }}>Rounds</div><div className="muted" style={{ fontSize: 13 }}>{rounds === full ? `Full game for ${count} players` : `Short game (full is ${full})`}</div></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="step" onClick={() => setRoundsPick(Math.max(1, rounds - 1))} disabled={rounds <= 1} aria-label="Fewer rounds"><Glyph name="minus" /></button>
            <span className="value" style={{ minWidth: 30 }}>{rounds}</span>
            <button className="step" onClick={() => setRoundsPick(Math.min(full, rounds + 1))} disabled={rounds >= full} aria-label="More rounds"><Glyph name="plus" /></button>
          </div>
        </div>
        <div className="toggle-row" style={{ flexDirection: 'column', alignItems: 'stretch', paddingTop: 10, paddingBottom: 4 }}>
          <div style={{ fontWeight: 700 }}>Count tricks</div>
          <div className="seg" role="group" aria-label="Count tricks" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <button aria-pressed={mode === 'end'} onClick={() => setMode('end')}>At the end</button>
            <button aria-pressed={mode === 'live'} onClick={() => setMode('live')}>Live, trick by trick</button>
          </div>
        </div>
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <div className="ledger-head"><h2 className="h2">Bidding</h2></div>
        <div className="seg" role="group" aria-label="How bids are made" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <button aria-pressed={bidMode === 'open'} onClick={() => setBidMode('open')}>Out loud</button>
          <button aria-pressed={bidMode === 'hidden'} onClick={() => setBidMode('hidden')}>Hidden</button>
          <button aria-pressed={bidMode === 'secret'} onClick={() => setBidMode('secret')}>Secret</button>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>
          {bidMode === 'open' ? 'Everyone says their bid in turn; one person taps them in.' :
           bidMode === 'hidden' ? 'Pass the phone around to bid privately, then reveal everyone\u2019s bid together.' :
           'Pass the phone around to bid privately. Bids stay sealed until the round is scored.'}
        </p>
      </div>

      <div className="ledger" style={{ marginTop: 16 }}>
        <button onClick={() => { sfx.tap(); setMoreOpen(!moreOpen); }} aria-expanded={moreOpen}
          style={{ width: '100%', background: 'none', border: 0, padding: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, color: 'var(--ink)', minHeight: 44 }}>
          <span className="h2">More options</span>
          <span className="muted" style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, textAlign: 'right' }}>{moreSummary} <Glyph name={moreOpen ? 'up' : 'down'} /></span>
        </button>
        {!moreOpen && <p className="muted" style={{ fontSize: 13, margin: '2px 0 0' }}>Special cards from the anniversary editions, bid restrictions and custom scoring.</p>}
        {moreOpen && (
          <div>
            <div className="ledger-head" style={{ borderTop: '2px dashed #A8987A', paddingTop: 10, marginTop: 6 }}>
              <span style={{ fontWeight: 700 }}>Special cards</span>
              <button className="link-btn" style={{ color: 'var(--ink)', minHeight: 32, fontSize: 14 }} onClick={() => setSpecials(specials.length ? [] : SPECIALS.map((x) => x.id))}>{specials.length ? 'None' : 'All'}</button>
            </div>
            <p className="muted" style={{ fontSize: 13, margin: '0 0 10px' }}>From the anniversary editions. Only the Bomb and the Cloud change scoring.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {SPECIALS.map((x) => {
                const on = specials.includes(x.id);
                return (
                  <button key={x.id} aria-pressed={on} onClick={() => toggleSpecial(x.id)}
                    style={{ minHeight: 64, border: '3px solid var(--shadow)', boxShadow: on ? '3px 3px 0 var(--shadow)' : 'none', background: on ? 'var(--candle)' : 'var(--paper-hi)', color: 'var(--ink)', fontWeight: 700, fontSize: 13, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 4, opacity: on ? 1 : 0.8 }}>
                    <Pixel map={specialSprite(x.id)} pal={SPECIAL_PAL} scale={2} />
                    {x.name}
                  </button>
                );
              })}
            </div>

            <div style={{ fontWeight: 700, margin: '16px 0 6px', paddingTop: 10, borderTop: '2px dashed #A8987A' }}>Bid restriction</div>
            <div className="seg" role="group" aria-label="Bid restriction" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
              <button aria-pressed={rules.restriction === 'none'} onClick={() => setRules({ ...rules, restriction: 'none' })}>Off</button>
              <button aria-pressed={rules.restriction === 'leader'} onClick={() => setRules({ ...rules, restriction: 'leader' })}>Leader only</button>
              <button aria-pressed={rules.restriction === 'always'} onClick={() => setRules({ ...rules, restriction: 'always' })}>Always</button>
              <button aria-pressed={rules.restriction === 'final'} onClick={() => setRules({ ...rules, restriction: 'final' })}>Last round</button>
            </div>
            <p className="muted" style={{ fontSize: 13, margin: '8px 0 4px' }}>
              {rules.restriction === 'none' ? 'Any bid goes.' :
               rules.restriction === 'leader' ? 'If the last bidder leads alone, they can\u2019t make total bids match the tricks (official optional rule).' :
               rules.restriction === 'always' ? 'The last bidder can never make total bids match the tricks, so someone always misses.' :
               'Only in the last round, and only if the last bidder leads alone (tournament rule).'}
              {bidMode !== 'open' && rules.restriction !== 'none' ? ' Works with out-loud bidding only.' : ''}
            </p>
            {num('made', 'Bonus for an exact bid')}
            {num('perTrick', 'Points per trick taken')}
            {num('penalty', 'Lost per trick off')}
            {!standardScoring && <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={() => setRules({ ...STANDARD_RULES, restriction: rules.restriction })}>Back to standard scoring</button>}
          </div>
        )}
      </div>

      <div style={{ marginTop: 18 }}>
        {problem && <p style={{ color: 'var(--paper)', fontSize: 14, margin: '0 0 10px' }}>{problem}</p>}
        <button className="btn" disabled={!!problem} onClick={() => {
          const players: Player[] = rows.map((r, i) => ({ id: `${Date.now().toString(36)}-${i}`, name: r.name.trim(), banner: r.banner }));
          onStart(players, first, rounds, mode, { bidMode, specials, rules });
        }}>Start game</button>
      </div>
    </div>
  );
}
