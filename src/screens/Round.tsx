import { useEffect, useMemo, useState } from 'react';
import {
  bidOrder, bidTotal, bidsComplete, effectiveBid, firstCardSeat, forbiddenBid, handSize, rankLabel, specialDef,
  standings, totalsBefore, currentTotals, tricksEntered, tricksTarget, tricksValid, results, isFinished, soleLeader, streaks,
  type Game, type SpecialId, type Suit, type Trump,
} from '../engine';
import { SUITS, suitDef, WIZARD, JESTER, SPECIAL_PAL, BOMB, CLOUD, LOCK, specialSprite } from '../sprites';
import { Badge, Banner, Bubble, Chip, Coin, Jester, Pixel, Room, SuitIcon, Wizard, useCountUp, type ChipKind, type PaintingSpec } from '../ui';
import { bidLine, roundStartLine, scoreLine, tricksLine, trumpLine } from '../quips';
import { useSaid } from '../world';
import { sfx } from '../sound';

interface Common { game: Game; motion: boolean }

/** A new painting every round; in the last round, a portrait of whoever leads. */
export function paintingFor(game: Game, r: number): PaintingSpec {
  if (r === game.totalRounds - 1 && r > 0) {
    const lead = standings(totalsBefore(game, r))[0];
    return { kind: 'banner', banner: game.players[lead.seat].banner, name: game.players[lead.seat].name };
  }
  return { kind: 'art', index: r };
}

export function progressOf(game: Game): number {
  return game.totalRounds > 1 ? (game.rounds.length - 1) / (game.totalRounds - 1) : 0;
}

type TurnUp = 'suit' | 'wizard' | 'jester' | 'special';

export function SuitPicker({ suit, onPick }: { suit: Suit | null; onPick: (s: Suit) => void }) {
  return (
    <div role="group" aria-label="Trump suit" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
      {SUITS.map((x) => {
        const on = suit === x.id;
        return (
          <button key={x.id} aria-pressed={on} onClick={() => { sfx.tap(); onPick(x.id); }}
            style={{
              height: 96, background: '#EDE6D3', border: '3px solid var(--shadow)', padding: 0,
              boxShadow: on ? '0 0 0 4px var(--candle), 4px 4px 0 6px var(--shadow)' : '3px 3px 0 var(--shadow)',
              transform: on ? 'translateY(-4px)' : 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}>
            <SuitIcon suit={x.id} scale={5} />
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>{x.name}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------- Trump ----------------

export function TrumpScreen({ game, motion, onDone }: Common & { onDone: (t: Trump | null) => void }) {
  const r = game.rounds.length - 1;
  const existing = game.rounds[r].trump;
  const [kind, setKind] = useState<TurnUp | null>(existing ? existing.kind : null);
  const [suit, setSuit] = useState<Suit | null>(existing && existing.kind !== 'jester' ? existing.suit : null);
  const [special, setSpecial] = useState<SpecialId | null>(existing && existing.kind === 'special' ? existing.card : null);
  const picker = game.players[firstCardSeat(game, r)].name;
  const lastRound = r === game.totalRounds - 1;
  const hasSpecials = game.specials.length > 0;
  const s = suitDef(suit);
  const sp = special ? specialDef(special) : null;
  const needsSuit = kind === 'suit' || kind === 'wizard' || (kind === 'special' && sp?.asTrump === 'pick');

  const choose = (k: TurnUp) => {
    if (kind !== k) sfx.flip();
    setKind(k);
    if (k === 'jester') setSuit(null);
    if (k !== 'special') setSpecial(null);
  };
  const ready = kind === 'jester' || (needsSuit && suit !== null) || (kind === 'special' && sp?.asTrump === 'none');
  let bubble = kind ? trumpLine(kind === 'special' ? 'suit' : kind, picker, r, game.id) : (lastRound && !hasSpecials)
    ? 'Last round: every card is dealt, so no trump. Unless you play otherwise.' : 'Turn over the next card. What came up?';
  if (kind === 'special') bubble = sp ? (sp.asTrump === 'pick' ? `The ${sp.name}! ${picker}, name the trump suit.` : `The ${sp.name}. No trump this round.`) : 'One of the special cards? Which one?';
  const instruction =
    kind === 'wizard' || (kind === 'special' && sp?.asTrump === 'pick') ? `${picker} picks the trump suit${s ? `: ${s.name}` : ''}` :
    kind === 'jester' || (kind === 'special' && sp?.asTrump === 'none') ? 'No trump this round' :
    kind === 'suit' ? 'Tap the suit that was turned up' : '';
  const corner = kind === 'wizard' ? 'W' : kind === 'jester' ? 'J' : kind === 'special' ? '★' : s?.symbol ?? '';

  return (
    <div>
      <div style={{ marginTop: 18 }}>
        <div className="h2" style={{ marginBottom: 10 }}>What was turned up?</div>
        <div className="seg" role="group" aria-label="Card turned up for trump" style={{ gridTemplateColumns: `repeat(${hasSpecials ? 2 : 3}, minmax(0, 1fr))` }}>
          <button aria-pressed={kind === 'suit'} onClick={() => choose('suit')}>A suit card</button>
          <button aria-pressed={kind === 'wizard'} onClick={() => choose('wizard')}>Wizard</button>
          <button aria-pressed={kind === 'jester'} onClick={() => choose('jester')}>Jester</button>
          {hasSpecials && <button aria-pressed={kind === 'special'} onClick={() => choose('special')}>A special card</button>}
        </div>
      </div>

      {kind === 'special' && (
        <div className="seg" role="group" aria-label="Which special card" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginTop: 10 }}>
          {game.specials.map((id) => (
            <button key={id} aria-pressed={special === id} onClick={() => { sfx.flip(); setSpecial(id); if (specialDef(id).asTrump === 'none') setSuit(null); }}>
              {specialDef(id).name}
            </button>
          ))}
        </div>
      )}

      <div style={{ position: 'relative', height: 250, marginTop: 20 }}>
        <div className={`card3d ${kind ? 'flipped' : ''}`} style={{ position: 'absolute', left: 30, top: 10, width: 150, height: 212, transform: 'rotate(-3deg)' }}>
          <div className="card3d-inner">
            <div className="card-face card-back" />
            <div className="card-face card-front">
              <span className="card-corner" style={{ left: 8, top: 6 }}>{corner}</span>
              <span className="card-corner" style={{ right: 8, bottom: 6, transform: 'rotate(180deg)' }}>{corner}</span>
              {kind === 'wizard' && <Pixel map={WIZARD} scale={4.5} label="Wizard card" />}
              {kind === 'jester' && <Pixel map={JESTER} scale={5} label="Jester card" />}
              {kind === 'suit' && (s ? <SuitIcon suit={s.id} scale={12} /> : <span className="pixel" style={{ fontSize: 40, color: 'var(--ink-soft)' }}>?</span>)}
              {kind === 'special' && (sp ? <Pixel map={specialSprite(sp.id)} pal={SPECIAL_PAL} scale={8} label={`${sp.name} card`} /> : <span className="pixel" style={{ fontSize: 40, color: 'var(--ink-soft)' }}>?</span>)}
              <span className="pixel" style={{ fontWeight: 700, fontSize: 20, color: (kind === 'wizard' || kind === 'special') && s ? s.color : 'var(--ink)', textAlign: 'center' }}>
                {kind === 'wizard' ? (s ? `${s.name}!` : 'Wizard') : kind === 'jester' ? 'Jester' : kind === 'special' ? (sp ? (s ? `${s.name}!` : sp.name) : '') : s?.name ?? ''}
              </span>
            </div>
          </div>
          <span className="pin" style={{ position: 'absolute', top: -9, left: 66, width: 12, height: 12, background: 'var(--candle)', border: '3px solid var(--shadow)', zIndex: 2 }} />
        </div>
        <Bubble text={bubble} motion={motion} side="left" style={{ right: 0, top: 22, width: 150 }} />
      </div>

      <div style={{ fontSize: 15, color: 'var(--paper)', marginBottom: 10, minHeight: 20 }}>{instruction}</div>
      {needsSuit && <SuitPicker suit={suit} onPick={setSuit} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24 }}>
        <button className="btn" disabled={!ready} onClick={() => {
          sfx.tap();
          onDone(
            kind === 'jester' ? { kind: 'jester' } :
            kind === 'wizard' ? { kind: 'wizard', suit } :
            kind === 'special' ? { kind: 'special', card: special as SpecialId, suit: sp?.asTrump === 'pick' ? suit : null } :
            { kind: 'suit', suit: suit as Suit },
          );
        }}>{ready || !kind ? 'Start bidding' : kind === 'special' && !sp ? 'Pick the card' : 'Pick a suit'}</button>
        <button className="link-btn" onClick={() => { sfx.tap(); onDone(null); }}>Skip trump this round</button>
      </div>
    </div>
  );
}

// ---------------- Bids ----------------

export function BidsScreen({ game, motion, onBid, onClear, onStart, onTrump }: Common & {
  onBid: (seat: number, bid: number) => void; onClear: (seat: number) => void; onStart: () => void; onTrump: () => void;
}) {
  const r = game.rounds.length - 1;
  const round = game.rounds[r];
  const hand = handSize(r);
  const order = bidOrder(game, r);
  const hidden = game.bidMode !== 'open';
  const [editing, setEditing] = useState<number | null>(null);
  const [unlocked, setUnlocked] = useState<number | null>(null); // pass-the-phone: whose pad is showing
  const [revealed, setRevealed] = useState(false);
  const nextSeat = order.find((s) => round.bids[s] === null);
  const active = editing ?? nextSeat ?? null;
  const allIn = bidsComplete(round) && editing === null;
  const showNumbers = !hidden || (game.bidMode === 'hidden' && revealed && allIn);
  const total = bidTotal(round);
  const zeros = round.bids.filter((b) => b === 0).length;
  const line = !hidden
    ? (allIn ? bidLine(total, hand, true, game.id, r, zeros) : roundStartLine(hand, r, game.totalRounds, game.id))
    : allIn ? (game.bidMode === 'hidden' ? (revealed ? bidLine(total, hand, true, game.id, r, zeros) : 'All bids are in. Reveal them together.') : 'All bids are sealed. I’ll reveal them at the end.')
    : active !== null ? `Everyone else, look away. Pass the phone to ${game.players[active].name}.` : '';
  const totals = totalsBefore(game, r);
  const leader = soleLeader(totals);
  const streak = streaks(game, r);
  const said = useSaid(line);
  const forbidden = active !== null ? forbiddenBid(game, active) : null;
  const werewolf = game.specials.includes('werewolf');

  const pick = (seat: number, b: number) => {
    sfx.coin(); onBid(seat, b); setEditing(null); setUnlocked(null);
  };

  return (
    <div>
      <Room trump={round.trump} onTrumpClick={onTrump} height={214} bleedTop={140} motion={motion}
        painting={paintingFor(game, r)} progress={progressOf(game)} wizardShadow={5}>
        <div className="room-actor"><Wizard scale={5} sleepy /></div>
        <Bubble text={said.text} className={said.className} motion={motion} side="left" style={{ right: 12, top: 4, width: 128 }} />
      </Room>
      {werewolf && <p style={{ fontSize: 13, color: 'var(--paper)', margin: '10px 0 0' }}>Werewolf in someone’s hand? Tap the trump card to change trump before bidding.</p>}

      <div className="ledger sealed" style={{ marginTop: 14 }}>
        <div className="ledger-head">
          <h2 className="h2">{hidden ? (game.bidMode === 'hidden' ? 'Hidden bids' : 'Secret bids') : 'Bids'}</h2>
          {showNumbers ? (
            <span style={{ fontSize: 14 }}>Bids total <b>{total} of {hand}</b> {total === hand ? (hand === 1 ? 'trick' : 'tricks') : total > hand ? `· ${total - hand} over` : `· ${hand - total} under`}</span>
          ) : (
            <span style={{ fontSize: 14 }}><b>{round.bids.filter((b) => b !== null).length} of {order.length}</b> bids in</span>
          )}
        </div>
        {round.bids.some((b) => b !== null) && <p className="muted" style={{ fontSize: 12, margin: '-2px 0 6px' }}>Tap any player to change their bid.</p>}
        {order.map((seat, k) => {
          const p = game.players[seat];
          const bid = round.bids[seat];
          const isActive = seat === active;
          return (
            <button key={p.id} className="row" onClick={() => { sfx.tap(); setEditing(seat); setUnlocked(null); }}
              aria-label={`${p.name}: ${bid === null ? 'no bid yet' : showNumbers ? `bid ${bid}` : 'bid locked in'}. Change bid`}
              style={{ width: '100%', background: isActive ? 'var(--paper-hi)' : 'transparent', border: 0, borderTop: '2px dashed #A8987A', textAlign: 'left', color: 'inherit', padding: '0 6px', margin: '0 -6px', boxSizing: 'content-box' }}>
              <Badge index={p.banner} crown={leader === seat} streak={streak[seat]} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</span>
                  {k === 0 && <span className="tag">1st</span>}
                </span>
                <span className="muted" style={{ fontSize: 12 }}>{isActive ? 'Bidding now' : bid !== null && !showNumbers ? 'Locked in' : `${totals[seat]} points`}</span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 80, justifyContent: 'flex-end' }}>
                {bid !== null && showNumbers ? (
                  <>
                    <span style={{ display: 'flex' }}>
                      {Array.from({ length: Math.min(bid, 5) }, (_, c) => (
                        <Coin key={`${bid}-${c}-${revealed}`} className="chip-ten" style={{ marginLeft: c ? -8 : 0, animationDelay: `${(hidden ? k * 180 : 0) + c * 70}ms` }} />
                      ))}
                    </span>
                    <span className="pixel" style={{ fontSize: 22, fontWeight: 700, minWidth: 26, textAlign: 'right' }}>{bid}</span>
                  </>
                ) : bid !== null ? (
                  <Pixel map={LOCK} scale={3} label="Locked in" />
                ) : (
                  <span className="pixel" style={{ fontSize: 22, fontWeight: 700, minWidth: 26, textAlign: 'right' }}>–</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 16 }}>
        {active !== null ? (
          hidden && unlocked !== active ? (
            <div className="ledger" style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', margin: '6px 0 10px' }}><Banner index={game.players[active].banner} scale={5} /></div>
              <h2 className="h2" style={{ fontSize: 24 }}>Pass the phone to {game.players[active].name}</h2>
              <p className="muted" style={{ fontSize: 14, margin: '6px 0 14px' }}>Only {game.players[active].name} should see the next screen.</p>
              <button className="btn" onClick={() => { sfx.whoosh(); setUnlocked(active); }}>I’m {game.players[active].name}: show my pad</button>
            </div>
          ) : (
            <div className="ledger">
              <div className="ledger-head">
                <h2 className="h2">{game.players[active].name}, how many tricks?</h2>
              </div>
              <div className="pad" role="group" aria-label={`Bid for ${game.players[active].name}`}>
                {Array.from({ length: hand + 1 }, (_, b) => (
                  <button key={b} aria-pressed={!hidden && round.bids[active] === b} disabled={forbidden?.bid === b}
                    style={forbidden?.bid === b ? { opacity: 0.35, textDecoration: 'line-through' } : undefined}
                    onClick={() => pick(active, b)}>{b}</button>
                ))}
              </div>
              {forbidden && <p style={{ fontSize: 13, margin: '10px 0 0' }}>{forbidden.reason}.</p>}
              {round.bids[active] !== null && !hidden && (
                <button className="link-btn" style={{ color: 'var(--ink)', marginTop: 6 }} onClick={() => { onClear(active); setEditing(null); }}>Clear {game.players[active].name}’s bid</button>
              )}
            </div>
          )
        ) : game.bidMode === 'hidden' && !revealed ? (
          <button className="btn" onClick={() => { sfx.reveal(); setRevealed(true); }}>Reveal the bids</button>
        ) : (
          <button className="btn" onClick={() => { sfx.tap(); onStart(); }}>Start playing</button>
        )}
      </div>
    </div>
  );
}

// ---------------- Tricks ----------------

export function TricksScreen({ game, motion, onSet, onWin, onUndo, onScore, onMode, onBombs, onCloud, onTrump, onEditBid }: Common & {
  onSet: (seat: number, v: number) => void; onWin: (seat: number) => void; onUndo: () => void; onScore: () => void;
  onMode: (m: 'end' | 'live') => void; onBombs: (n: number) => void; onCloud: (c: { seat: number; delta: 1 | -1 } | null) => void; onTrump: () => void;
  onEditBid: (seat: number) => void;
}) {
  const r = game.rounds.length - 1;
  const round = game.rounds[r];
  const hand = handSize(r);
  const target = tricksTarget(round, r);
  const order = bidOrder(game, r);
  const entered = tricksEntered(round);
  const valid = tricksValid(round, r);
  const live = game.trickMode === 'live';
  const secret = game.bidMode === 'secret';
  const played = round.log.length;
  const totals = totalsBefore(game, r);
  const leader = soleLeader(totals);
  const streak = streaks(game, r);
  const said = useSaid(tricksLine(valid ? 'done' : live ? 'live' : 'start', game.id, r, played ? played + 1 : 0, hand));
  const hasBomb = game.specials.includes('bomb');
  const hasCloud = game.specials.includes('cloud');
  const [boomKey, setBoomKey] = useState(0);
  const status = (seat: number) => {
    if (secret) return 'Bid sealed';
    const b = effectiveBid(round, seat);
    const t = round.tricks[seat] ?? 0;
    if (live && played < hand) return t < b ? `needs ${b - t}` : t === b ? 'on target' : `${t - b} over`;
    return t === b ? 'Made it' : t < b ? `${b - t} under` : `${t - b} over`;
  };
  const bidPill = (seat: number) => {
    const b = round.bids[seat] ?? 0;
    const label = secret ? '?' : round.cloud?.seat === seat ? `${b}→${effectiveBid(round, seat)}` : `${b}`;
    return (
      <button className="bid-pill" onClick={() => { sfx.tap(); onEditBid(seat); }}
        aria-label={`Change ${game.players[seat].name}'s bid${secret ? '' : ` (now ${b})`}`}>
        <span className="bid-pill-k">Bid</span>
        <span className="pixel bid-pill-v">{label}</span>
      </button>
    );
  };
  const bomb = () => { sfx.boom(); setBoomKey((k) => k + 1); };

  return (
    <div>
      <Room trump={round.trump} onTrumpClick={onTrump} height={196} bleedTop={140} motion={motion}
        painting={paintingFor(game, r)} progress={progressOf(game)} wizardShadow={4}>
        <div className="room-actor"><Wizard scale={4} sleepy /></div>
        <Bubble motion={motion} side="left" style={{ right: 12, top: 4, width: 130 }} text={said.text} className={said.className} />
      </Room>

      <div className="seg" role="group" aria-label="Count tricks" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: 12 }}>
        <button aria-pressed={!live} onClick={() => onMode('end')}>At the end</button>
        <button aria-pressed={live} onClick={() => onMode('live')}>Live, trick by trick</button>
      </div>

      <div key={boomKey} className={`ledger sealed ${boomKey && motion ? 'wizard-grumble' : ''}`} style={{ marginTop: 14 }}>
        <div className="ledger-head">
          <h2 className="h2">{live ? `Trick ${Math.min(played + 1, hand)} of ${hand}` : 'Tricks won'}</h2>
          {live ? (
            <button className="link-btn" style={{ color: 'var(--ink)', minHeight: 32 }} disabled={!played} onClick={() => { sfx.tap(); onUndo(); }}>Undo last trick</button>
          ) : (
            <span style={{ fontSize: 14 }}>Entered <b>{entered} of {target}</b></span>
          )}
        </div>
        <p className="muted" style={{ fontSize: 12, margin: '-2px 0 6px' }}>Tap a bid to change it.</p>
        {order.map((seat) => {
          const p = game.players[seat];
          const t = round.tricks[seat] ?? 0;
          const body = (
            <>
              <Badge index={p.banner} crown={leader === seat} streak={streak[seat]} />
              <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 16 }}>
                  {p.name}
                  {round.cloud?.seat === seat && <Pixel map={CLOUD} pal={SPECIAL_PAL} scale={2} label="Won the Cloud" className={motion ? 'cloud-drift' : undefined} />}
                </span>
                <span className="muted" style={{ fontSize: 12 }}>{status(seat)}</span>
              </span>
            </>
          );
          return live ? (
            <div key={p.id} className="row" style={{ minHeight: 64 }}>
              {body}
              {bidPill(seat)}
              <button className="tally-btn" disabled={played >= hand} onClick={() => { sfx.coin(); onWin(seat); }}
                aria-label={`Give the trick to ${p.name}. Has ${t}`}>
                <span style={{ display: 'flex' }}>
                  {Array.from({ length: Math.min(t, 4) }, (_, c) => <Coin key={c} className="chip-ten" style={{ marginLeft: c ? -8 : 0 }} />)}
                </span>
                <span className="pixel" style={{ fontSize: 24, fontWeight: 700, minWidth: 22, textAlign: 'right' }}>{t}</span>
                <span className="tag" style={{ fontSize: 13, lineHeight: '22px', padding: '0 6px' }}>+1</span>
              </button>
            </div>
          ) : (
            <div key={p.id} className="row">
              {body}
              {bidPill(seat)}
              <button className="step" disabled={t <= 0} onClick={() => { sfx.tap(); onSet(seat, t - 1); }} aria-label={`One fewer trick for ${p.name}`}>−</button>
              <span className="pixel" style={{ fontSize: 22, fontWeight: 700, width: 26, textAlign: 'center' }} aria-live="polite">{t}</span>
              <button className="step" disabled={t >= hand} onClick={() => { sfx.tap(); onSet(seat, t + 1); }} aria-label={`One more trick for ${p.name}`}>+</button>
            </div>
          );
        })}
        {hasBomb && (live ? (
          <button className="row" disabled={played >= hand} onClick={() => { bomb(); onWin(-1); }} aria-label={`Bombed trick: nobody wins it. ${round.bombs} so far`}
            style={{ width: '100%', background: 'transparent', border: 0, borderTop: '2px dashed #A8987A', color: 'inherit', padding: 0, minHeight: 64 }}>
            <Pixel map={BOMB} pal={SPECIAL_PAL} scale={2} />
            <span style={{ flex: 1, textAlign: 'left' }}>
              <span style={{ display: 'block', fontWeight: 700, fontSize: 16 }}>Bombed</span>
              <span className="muted" style={{ fontSize: 12 }}>Nobody wins the trick</span>
            </span>
            <span className="pixel" style={{ fontSize: 24, fontWeight: 700, minWidth: 28, textAlign: 'right' }}>{round.bombs}</span>
            <span className="tag" style={{ marginLeft: 4, fontSize: 13, lineHeight: '22px', padding: '0 6px' }}>+1</span>
          </button>
        ) : (
          <div className="row">
            <Pixel map={BOMB} pal={SPECIAL_PAL} scale={2} />
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontWeight: 700, fontSize: 16 }}>Bombed tricks</span>
              <span className="muted" style={{ fontSize: 12 }}>Won by nobody</span>
            </span>
            <button className="step" disabled={round.bombs <= 0} onClick={() => { sfx.tap(); onBombs(round.bombs - 1); }} aria-label="One fewer bombed trick">−</button>
            <span className="pixel" style={{ fontSize: 22, fontWeight: 700, width: 28, textAlign: 'center' }}>{round.bombs}</span>
            <button className="step" disabled={round.bombs >= hand} onClick={() => { bomb(); onBombs(round.bombs + 1); }} aria-label="One more bombed trick">+</button>
          </div>
        ))}
      </div>

      {hasCloud && (
        <div className="ledger" style={{ marginTop: 12 }}>
          <div className="ledger-head" style={{ alignItems: 'center' }}>
            <h2 className="h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Pixel map={CLOUD} pal={SPECIAL_PAL} scale={3} /> The Cloud</h2>
            <span className="muted" style={{ fontSize: 13 }}>Winner moves their bid</span>
          </div>
          <div className="seg" role="group" aria-label="Who won the Cloud's trick" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <button aria-pressed={!round.cloud} onClick={() => onCloud(null)}>Not won</button>
            {order.map((seat) => (
              <button key={seat} aria-pressed={round.cloud?.seat === seat} onClick={() => {
                sfx.whoosh();
                const bid = round.bids[seat] ?? 0;
                onCloud({ seat, delta: round.cloud?.seat === seat ? round.cloud.delta : bid === 0 ? 1 : 1 });
              }}>{game.players[seat].name}</button>
            ))}
          </div>
          {round.cloud && (
            <div className="seg" role="group" aria-label="Change bid by" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: 8 }}>
              <button aria-pressed={round.cloud.delta === -1} disabled={(round.bids[round.cloud.seat] ?? 0) === 0}
                onClick={() => onCloud({ seat: round.cloud!.seat, delta: -1 })}>Bid −1</button>
              <button aria-pressed={round.cloud.delta === 1} onClick={() => onCloud({ seat: round.cloud!.seat, delta: 1 })}>Bid +1</button>
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        {!valid && entered > 0 && !live && (
          <p style={{ margin: '0 0 10px', color: 'var(--paper)', fontSize: 14 }}>
            Tricks add up to {entered}; this round has {target}{round.bombs ? ` (${hand} cards, ${round.bombs} bombed)` : ''}.
          </p>
        )}
        <button className="btn" disabled={!valid} onClick={() => { onScore(); }}>Score round</button>
      </div>
    </div>
  );
}

// ---------------- Scored ----------------

const ROW_GAP_MS = 650;

export function ScoredScreen({ game, motion, onNext, onFix, onFinal }: Common & { onNext: () => void; onFix: () => void; onFinal: () => void }) {
  const r = game.rounds.length - 1;
  const round = game.rounds[r];
  const res = results(game)[r];
  const before = totalsBefore(game, r);
  const after = currentTotals(game);
  const st = standings(after);
  const prevSt = standings(before);
  const finished = isFinished(game);
  const nextFirst = !finished ? game.players[firstCardSeat(game, r + 1)].name : '';
  const leader = soleLeader(after);
  const streak = streaks(game);
  const quip = useMemo(() => scoreLine({
    names: game.players.map((p) => p.name), bids: round.bids.map((_, i) => effectiveBid(round, i)), tricks: round.tricks.map((t) => t ?? 0), round: r,
    seed: game.id, before, after, streaksBefore: streaks(game, r),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [game, round, r]);
  const said = useSaid(quip.text);
  const revealDone = motion ? 300 + st.length * ROW_GAP_MS : 0;
  const [showChar, setShowChar] = useState(!motion);

  useEffect(() => {
    if (!motion) return;
    const timers: number[] = [];
    st.forEach((s, i) => {
      const at = 300 + i * ROW_GAP_MS;
      const b = effectiveBid(round, s.seat);
      const t = round.tricks[s.seat] ?? 0;
      timers.push(window.setTimeout(() => {
        if (b === t) { sfx.bonus(); Array.from({ length: Math.min(t, 4) }).forEach((_, c) => sfx.coin(0.12 * (c + 1))); }
        else Array.from({ length: Math.min(Math.abs(t - b), 4) }).forEach((_, c) => sfx.thud(0.12 * c));
      }, at));
    });
    timers.push(window.setTimeout(() => {
      setShowChar(true);
      if (quip.who === 'jester') sfx.laugh(0.3); else sfx.grumble(0.2);
    }, revealDone));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <Room variant="mini" height={156} bleedTop={140} motion={motion} progress={progressOf(game)} cat={showChar && quip.who === 'jester' ? 'puff' : 'calm'}>
        {showChar && (quip.who === 'jester' ? (
          <div style={{ left: 22, bottom: 26, zIndex: 6 }}><Jester scale={5} /></div>
        ) : (
          <div style={{ left: 34, bottom: 26, zIndex: 6 }}><Wizard scale={5} mood={quip.mood ?? 'cheer'} /></div>
        ))}
        {showChar && <Bubble text={said.text} className={said.className} motion={motion} side="left" style={{ left: 172, right: 14, top: 10 }} />}
      </Room>

      <div className="ledger sealed" style={{ marginTop: 16, paddingBottom: 4 }}>
        <div className="ledger-head">
          <h2 className="h2">{game.bidMode === 'secret' ? 'Bids revealed' : 'Standings'}</h2>
          <span className="muted" style={{ fontSize: 13 }}>after {r + 1} of {game.totalRounds} rounds</span>
        </div>
        {round.bombs > 0 && (
          <div className="row" style={{ minHeight: 40, gap: 8 }}>
            <Pixel map={BOMB} pal={SPECIAL_PAL} scale={2} />
            <span style={{ fontSize: 13 }}>{round.bombs === 1 ? 'One trick was' : `${round.bombs} tricks were`} bombed. Nobody scored {round.bombs === 1 ? 'it' : 'them'}.</span>
          </div>
        )}
        {st.map((s, i) => (
          <ScoreRow key={game.players[s.seat].id} game={game} seat={s.seat} rank={rankLabel(s)}
            moved={(prevSt.find((x) => x.seat === s.seat)?.rank ?? s.rank) - s.rank}
            bid={round.bids[s.seat] ?? 0} eff={effectiveBid(round, s.seat)} tricks={round.tricks[s.seat] ?? 0} delta={res.deltas[s.seat]}
            from={before[s.seat]} to={after[s.seat]} delay={motion ? 300 + i * ROW_GAP_MS : 0} motion={motion} showMove={r > 0}
            crown={leader === s.seat} streak={streak[s.seat]} />
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
        {finished ? (
          <button className="btn" onClick={() => { sfx.tap(); onFinal(); }}>See the winner</button>
        ) : (
          <button className="btn" onClick={() => { sfx.tap(); onNext(); }}>Deal round {r + 2}</button>
        )}
        {!finished && <div className="sub" style={{ textAlign: 'center', marginTop: 0 }}>Round {r + 2}: {handSize(r + 1)} cards · {nextFirst} gets the first card</div>}
        <button className="link-btn" onClick={onFix}>Fix round {r + 1}</button>
      </div>
    </div>
  );
}

function ScoreRow({ game, seat, rank, moved, bid, eff, tricks, delta, from, to, delay, motion, showMove, crown, streak }: {
  game: Game; seat: number; rank: string; moved: number; bid: number; eff: number; tricks: number; delta: number;
  from: number; to: number; delay: number; motion: boolean; showMove: boolean; crown: boolean; streak: number;
}) {
  const p = game.players[seat];
  const made = eff === tricks;
  const diff = Math.abs(tricks - eff);
  const chips: ChipKind[] = made ? ['bonus', ...Array(Math.min(tricks, 4)).fill('ten')] : Array(Math.min(diff, 4)).fill('penalty');
  const extra = made ? Math.max(0, tricks - 4) : Math.max(0, diff - 4);
  const shown = useCountUp(to, motion, from, delay + 250, 450);
  const shownDelta = useCountUp(delta, motion, 0, delay + 150, 400);
  const bidText = eff !== bid ? `${bid}→${eff}` : `${eff}`;
  const custom = game.rules.made !== 20 || game.rules.perTrick !== 10 || game.rules.penalty !== 10;
  const detail = made
    ? (custom ? `Made ${bidText}` : tricks ? `Made ${bidText}: 20 + ${tricks * 10}` : `Made ${bidText}: 20`)
    : `Bid ${bidText}, took ${tricks}`;
  return (
    <div className={`row ${motion ? 'reveal-row' : ''}`} style={{ minHeight: 70, animationDelay: `${delay}ms` }}>
      <span className="pixel" style={{ width: 26, fontWeight: 700, fontSize: 18, textAlign: 'center' }}>{rank}</span>
      <Badge index={p.banner} crown={crown} streak={streak} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 700, fontSize: 16 }}>
          {p.name} {showMove && moved !== 0 && <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{moved > 0 ? `up ${moved}` : `down ${-moved}`}</span>}
        </span>
        <span className="muted" style={{ fontSize: 12 }}>{detail}</span>
      </span>
      <span style={{ display: 'flex', alignItems: 'center', minWidth: 80 }} role="img" aria-label={made ? `${tricks} ten-point chips and the bonus` : `${diff} penalty chips`}>
        {chips.map((c, i) => (
          <Chip key={i} kind={c} size={26} className={motion ? `chip-${c}` : undefined}
            style={{ marginLeft: i ? -7 : 0, animationDelay: `${delay + i * 120}ms`, flex: 'none' }} />
        ))}
        {extra > 0 && <span className="pixel" style={{ fontSize: 12, marginLeft: 4 }}>+{extra}</span>}
      </span>
      <span style={{ width: 54, textAlign: 'right' }}>
        <span className="pixel" style={{ display: 'block', fontWeight: 700, fontSize: 15 }}>{shownDelta > 0 ? `+${shownDelta}` : shownDelta < 0 ? `−${-shownDelta}` : '0'}</span>
        <span className="pixel" style={{ display: 'block', fontWeight: 700, fontSize: 22, lineHeight: 1.1 }}>{shown}</span>
      </span>
    </div>
  );
}

// ---------------- Trump change mid-round ----------------

export function TrumpChangeDialog({ current, onSave, onClose }: { current: Trump | null; onSave: (t: Trump | null) => void; onClose: () => void }) {
  const [suit, setSuit] = useState<Suit | null>(current && current.kind !== 'jester' ? current.suit : null);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Change trump" onClick={(e) => e.stopPropagation()}>
        <div className="ledger-head"><h2 className="h2">Change trump</h2></div>
        <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>For a Werewolf swap before bidding, or a Vampire turning up a new trump mid-round.</p>
        <SuitPicker suit={suit} onPick={setSuit} />
        <div className="menu-list" style={{ marginTop: 16 }}>
          <button className="btn" disabled={!suit} onClick={() => onSave({ kind: 'suit', suit: suit as Suit })}>Make it trump</button>
          <button className="btn btn-dark btn-small" onClick={() => onSave({ kind: 'jester' })}>No trump</button>
          <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Edit a bid mid-round ----------------

export function BidEditDialog({ game, seat, onSave, onClose }: { game: Game; seat: number; onSave: (bid: number) => void; onClose: () => void }) {
  const r = game.rounds.length - 1;
  const round = game.rounds[r];
  const hand = handSize(r);
  const p = game.players[seat];
  const secret = game.bidMode !== 'open';
  const [unlocked, setUnlocked] = useState(!secret);
  const forbidden = forbiddenBid(game, seat);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Change ${p.name}'s bid`} onClick={(e) => e.stopPropagation()}>
        {!unlocked ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', margin: '6px 0 10px' }}><Banner index={p.banner} scale={5} /></div>
            <h2 className="h2" style={{ fontSize: 24 }}>Pass the phone to {p.name}</h2>
            <p className="muted" style={{ fontSize: 14, margin: '6px 0 14px' }}>Bids are private, so only {p.name} should see the next screen.</p>
            <div className="menu-list">
              <button className="btn" onClick={() => { sfx.whoosh(); setUnlocked(true); }}>I’m {p.name}: show my bid</button>
              <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={onClose}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <div className="ledger-head">
              <h2 className="h2">Change {p.name}’s bid</h2>
              <span className="muted" style={{ fontSize: 13 }}>Now {round.bids[seat] ?? '\u2013'} of {hand}</span>
            </div>
            <div className="pad" role="group" aria-label={`New bid for ${p.name}`}>
              {Array.from({ length: hand + 1 }, (_, b) => (
                <button key={b} aria-pressed={round.bids[seat] === b} disabled={forbidden?.bid === b}
                  style={forbidden?.bid === b ? { opacity: 0.35, textDecoration: 'line-through' } : undefined}
                  onClick={() => { sfx.coin(); onSave(b); }}>{b}</button>
              ))}
            </div>
            {forbidden && <p style={{ fontSize: 13, margin: '10px 0 0' }}>{forbidden.reason}.</p>}
            <div className="menu-list" style={{ marginTop: 12 }}>
              <button className="link-btn" style={{ color: 'var(--ink)' }} onClick={onClose}>Keep {round.bids[seat] ?? 'the'} bid</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
