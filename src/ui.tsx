import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import {
  PAL, WIZARD, WIZARD_BLINK, WIZARD_YAWN, WIZARD_HAT, JESTER_HEAD, JESTER_BODY, JESTER_LAUGH, FLAME_A, CANDLE_ALT, COIN, CROWN, MOON, FULL_MOON, MOON_PAL, SMALL_FLAME,
  bannerMap, suitDef, toPaths, type Palette,
} from './sprites';
import {
  ANCESTOR_EYES_LEFT, ANCESTOR_EYES_RIGHT, BAT_DOWN, BAT_PAL, BAT_UP, CAT, CAT_EYES, CAT_PAL, CAT_PUFF, CAT_TAIL_A, CAT_TAIL_B,
  CLOCK, CLOCK_PAL, CLUTTER_PAL, COBBLE, CRYSTAL_BALL, FLOAT_BOOK, OPEN_BOOK, PAINTINGS, PAINT_PAL, POTION_PINK, POTION_TEAL, PUMPKIN, STORM_CLOUD, candleMap,
} from './decor';
import { HOUR_MS, formatDuration, type Trump } from './engine';
import { sfx } from './sound';
import { ENOUGH, fortuneLine, jesterFinaleLine, jesterTapLine, pokeLine, portraitLine, wakeLine } from './quips';
import { useWorld } from './world';

export function Pixel({ map, pal = PAL, scale = 4, label, className, style, w: wIn, h: hIn }: {
  map: string[]; pal?: Palette; scale?: number; label?: string; className?: string; style?: CSSProperties; w?: number; h?: number;
}) {
  const paths = useMemo(() => toPaths(map, pal), [map, pal]);
  const w = wIn ?? Math.max(...map.map((r) => r.length));
  const h = hIn ?? map.length;
  return (
    <svg
      className={className}
      style={style}
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {paths.map((p) => <path key={p.fill} d={p.d} fill={p.fill} />)}
    </svg>
  );
}

export function Banner({ index, scale = 2, className }: { index: number; scale?: number; className?: string }) {
  const b = useMemo(() => bannerMap(index), [index]);
  return <Pixel map={b.map} pal={b.pal} scale={scale} className={className} />;
}

/** A player's banner, with a crown for the sole leader and a flame for 3+ made bids in a row. */
export function Badge({ index, crown, streak = 0 }: { index: number; crown?: boolean; streak?: number }) {
  return (
    <span className="badge">
      <Banner index={index} />
      {crown && <Pixel map={CROWN} scale={1.5} className="badge-crown" label="In the lead" />}
      {streak >= 3 && <Pixel map={SMALL_FLAME} scale={2} className="badge-flame" label={`${streak} made in a row`} />}
    </span>
  );
}

function queryNumber(name: string): number {
  try { return Number(new URLSearchParams(window.location.search).get(name)) || 0; } catch { return 0; }
}
// Minutes of no tapping before the Wizard nods off (?doze=seconds for testing).
const DOZE_MS = queryNumber('doze') > 0 ? queryNumber('doze') * 1000 : 3 * 60 * 1000;

/**
 * The Wizard. Poke him and he grumbles; poke him five times and he vanishes in
 * a puff of smoke. After two hours of play he yawns, and if nobody touches the
 * screen for a few minutes mid-round he dozes off until the next tap.
 */
export function Wizard({ scale = 5, mood = 'idle', sleepy = false }: { scale?: number; mood?: 'idle' | 'grumble' | 'cheer'; sleepy?: boolean }) {
  const world = useWorld();
  const clock = useContext(ClockContext);
  const [act, setAct] = useState<{ n: number; kind: 'poke' | 'smoke' | null }>({ n: 0, kind: null });
  const [dozing, setDozing] = useState(false);
  const [yawning, setYawning] = useState(false);
  const pokes = useRef<number[]>([]);
  const dozeRef = useRef(false);
  const wokeAt = useRef(0);
  const say = useRef(world?.say);
  say.current = world?.say;
  const tired = (clock?.playMs ?? 0) >= 2 * HOUR_MS;

  useEffect(() => {
    if (!tired) return;
    let t = 0;
    let u = 0;
    const loop = (wait: number) => {
      t = window.setTimeout(() => {
        if (!dozeRef.current) setYawning(true);
        u = window.setTimeout(() => setYawning(false), 1800);
        loop(60000 + Math.random() * 45000);
      }, wait);
    };
    loop(5000 + Math.random() * 10000);
    return () => { clearTimeout(t); clearTimeout(u); };
  }, [tired]);

  useEffect(() => {
    if (!sleepy) return;
    let timer = 0;
    const arm = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => { dozeRef.current = true; setDozing(true); }, DOZE_MS);
    };
    const wake = () => {
      if (dozeRef.current) {
        dozeRef.current = false;
        setDozing(false);
        wokeAt.current = Date.now();
        sfx.snort();
        say.current?.(wakeLine());
      }
      arm();
    };
    window.addEventListener('pointerdown', wake, true);
    window.addEventListener('keydown', wake, true);
    arm();
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', wake, true);
      window.removeEventListener('keydown', wake, true);
    };
  }, [sleepy]);

  const poke = () => {
    const now = Date.now();
    if (now - wokeAt.current < 700) return; // that tap just woke him up
    pokes.current = [...pokes.current.filter((x) => now - x < 5000), now];
    if (pokes.current.length >= 5) {
      pokes.current = [];
      sfx.zap();
      setAct((a) => ({ n: a.n + 1, kind: 'smoke' }));
      world?.say(ENOUGH);
    } else {
      sfx.hmph();
      setAct((a) => ({ n: a.n + 1, kind: 'poke' }));
      world?.say(pokeLine());
    }
  };

  return (
    <div className={`wizard toy wizard-${mood} ${dozing ? 'wizard-doze' : ''}`} style={{ width: 20 * scale, height: 24 * scale }} onClick={poke}>
      <div key={act.n} className={`wiz-body ${act.kind === 'poke' ? 'wiz-poked' : act.kind === 'smoke' ? 'wiz-vanish' : ''}`}>
        <Pixel map={WIZARD} scale={scale} label="The Wizard" />
        {!yawning && <Pixel map={WIZARD_BLINK} scale={scale} className="wizard-blink" w={20} h={24} />}
        {yawning && !dozing && <Pixel map={WIZARD_YAWN} scale={scale} w={20} h={24} />}
      </div>
      {dozing && <span className="zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>}
      {act.kind === 'smoke' && (
        <span key={`smoke${act.n}`} className="smoke" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} style={{ left: `${10 + ((i * 37) % 80)}%`, top: `${20 + ((i * 53) % 60)}%`, animationDelay: `${i * 40}ms` }} />)}
        </span>
      )}
    </div>
  );
}

const CONFETTI = ['#F2C14E', '#D97BA6', '#4FB3A9', '#C9B6E4', '#E07A3A', '#EDE6D3'];

/**
 * The Jester: belled hat, head tilt now and then. Tap him for a honk and a juggle.
 * Tap him five times quickly and he does a backflip and lands in the Wizard's hat.
 */
export function Jester({ scale = 5, laughing = true }: { scale?: number; laughing?: boolean }) {
  const world = useWorld();
  const [juggle, setJuggle] = useState(0);
  const [finale, setFinale] = useState(0);
  const taps = useRef<number[]>([]);
  const tilt = useMemo(() => ({ animationDuration: `${16 + Math.random() * 10}s`, animationDelay: `${-Math.random() * 6}s` }), []);
  const confetti = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const d = 34 + (i % 3) * 14;
    return { '--x': `${Math.round(Math.cos(a) * d)}px`, '--y': `${Math.round(Math.sin(a) * d * 0.8 - 20)}px`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${0.35 + (i % 4) * 0.04}s` } as CSSProperties;
  }), []);
  const tap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((x) => now - x < 4000), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      sfx.whoosh();
      sfx.jingle(0.15);
      sfx.tada(0.7);
      setFinale((f) => f + 1);
      world?.say(jesterFinaleLine(), 'jester');
      return;
    }
    sfx.honk();
    sfx.jingle(0.3);
    setJuggle((k) => k + 1);
    world?.say(jesterTapLine(), 'jester');
  };
  return (
    <div className={`jester toy ${laughing ? 'jester-laugh' : ''}`} style={{ width: 22 * scale, height: 15 * scale }} onClick={tap}>
      <div key={finale} className={`jester-body ${finale ? 'jester-flip' : ''}`}>
        <Pixel map={JESTER_BODY} scale={scale} w={22} h={15} />
        <div className="jester-head" style={{ ...tilt, transformOrigin: `${11 * scale}px ${9 * scale}px` }}>
          <Pixel map={JESTER_HEAD} scale={scale} label="The Jester" w={22} h={15} />
          {laughing && <Pixel map={JESTER_LAUGH} scale={scale} className="jester-mouth" w={22} h={15} />}
          {finale > 0 && <Pixel map={WIZARD_HAT} scale={scale} className="stolen-hat" label="wearing the Wizard's hat" w={20} h={9} style={{ left: scale, top: -6 * scale }} />}
        </div>
      </div>
      {finale > 0 && (
        <span key={`c${finale}`} className="confetti" aria-hidden="true">
          {confetti.map((st, i) => <i key={i} style={st} />)}
        </span>
      )}
      {juggle > 0 && (
        <span key={juggle} className="juggle" aria-hidden="true">
          <i style={{ background: '#F2C14E' }} /><i style={{ background: '#D97BA6', animationDelay: '0.17s' }} /><i style={{ background: '#4FB3A9', animationDelay: '0.34s' }} />
        </span>
      )}
    </div>
  );
}

export function Candle({ scale = 3, progress = 0, delay = 0, out = false, spark = 0 }: { scale?: number; progress?: number; delay?: number; out?: boolean; spark?: number }) {
  const body = useMemo(() => candleMap(progress), [progress]);
  const rows = body.length;
  return (
    <div className="candle" style={{ width: 6 * scale, height: rows * scale }}>
      <Pixel map={body} scale={scale} w={6} h={rows} />
      {!out && <Pixel map={FLAME_A} scale={scale} className="flame-a" w={6} h={rows} style={{ animationDelay: `${delay}s` }} />}
      {!out && <Pixel map={CANDLE_ALT} scale={scale} className="flame-b" w={6} h={rows} style={{ animationDelay: `${delay}s` }} />}
      {out && <span className="wisp" aria-hidden="true"><i /><i /><i /></span>}
      {!out && spark > 0 && <span key={spark} className="spark" aria-hidden="true" />}
    </div>
  );
}

export function Coin({ scale = 2, className, style }: { scale?: number; className?: string; style?: CSSProperties }) {
  return <Pixel map={COIN} scale={scale} className={className} style={style} />;
}

export function Crown({ scale = 3, className }: { scale?: number; className?: string }) {
  return <Pixel map={CROWN} scale={scale} className={className} label="Crown" />;
}

export type ChipKind = 'ten' | 'bonus' | 'penalty';

export function Chip({ kind, size = 30, className, style }: { kind: ChipKind; size?: number; className?: string; style?: CSSProperties }) {
  const look = {
    ten: { bg: '#F2C14E', ink: '#2B2333', label: '10', fs: 6 },
    bonus: { bg: '#C99A2E', ink: '#221D33', label: '20', fs: 6 },
    penalty: { bg: '#4E4670', ink: '#EDE6D3', label: '−10', fs: 5 },
  }[kind];
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M4 0h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z" fill="#221D33" />
      <path d="M4 1h6v1h2v2h1v6h-1v2h-2v1H4v-1H2v-2H1V4h1V2h2z" fill={look.bg} />
      <path d="M4 2h3v1H4z" fill="#ffffff" opacity="0.35" />
      <text x="7" y="9.6" textAnchor="middle" fontFamily="'WW Pixel', sans-serif" fontWeight={700} fontSize={look.fs} fill={look.ink}>{look.label}</text>
    </svg>
  );
}

export function SuitIcon({ suit, scale = 5 }: { suit: string; scale?: number }) {
  const s = suitDef(suit);
  if (!s) return null;
  return <Pixel map={s.map} pal={{ x: s.color }} scale={scale} label={s.name} />;
}

export function trumpSuit(t: Trump | null | undefined): string | null {
  if (!t || t.kind === 'jester') return null;
  return t.suit;
}

export function isNoTrump(t: Trump | null | undefined): boolean {
  return !!t && (t.kind === 'jester' || (t.kind === 'special' && t.suit === null));
}

export function trumpLabel(t: Trump | null): { short: string; name: string } {
  if (!t) return { short: '', name: 'Not set' };
  if (isNoTrump(t)) return { short: 'None', name: 'No trump' };
  const s = suitDef(trumpSuit(t));
  return s ? { short: s.symbol, name: s.name } : { short: '?', name: 'Not picked' };
}

/** Speech bubble whose text types itself out with little blips. */
export function Bubble({ text, side = 'left', motion, className, style }: {
  text: string; side?: 'left' | 'right' | 'bottom'; motion: boolean; className?: string; style?: CSSProperties;
}) {
  const [shown, setShown] = useState(motion ? 0 : text.length);
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!motion || seen.current.has(text)) { seen.current.add(text); setShown(text.length); return; }
    seen.current.add(text);
    setShown(0);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i % 3 === 0) sfx.blip();
      if (i >= text.length) window.clearInterval(id);
    }, 28);
    return () => window.clearInterval(id);
  }, [text, motion]);
  return (
    <div className={`bubble bubble-${side} ${className ?? ''}`} style={style} aria-live="polite">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, shown)}<span className="bubble-ghost">{text.slice(shown)}</span></span>
    </div>
  );
}

/** The tower room behind the action: window, moon, candles and the desk. */
export interface ClockState { playMs: number; chime: number; onTap: () => void }
export const ClockContext = createContext<ClockState | null>(null);

function GrandfatherClock({ motion }: { motion: boolean }) {
  const clock = useContext(ClockContext);
  const [ringing, setRinging] = useState(false);
  const chime = clock?.chime ?? 0;
  useEffect(() => {
    if (!chime || !motion) return;
    setRinging(true);
    const t = window.setTimeout(() => setRinging(false), 4000);
    return () => clearTimeout(t);
  }, [chime, motion]);
  if (!clock) return null;
  const mins = Math.floor(clock.playMs / 60000);
  const minuteDeg = (mins % 60) * 6;
  const hourDeg = ((mins / 60) % 12) * 30;
  return (
    <button className={`clock ${ringing ? 'clock-ring' : ''}`} onClick={clock.onTap} aria-label={`Grandfather clock: played ${formatDuration(clock.playMs)}`}>
      <Pixel map={CLOCK} pal={CLOCK_PAL} scale={3} />
      <span className="pendulum-box"><span className="pendulum" /></span>
      <span className="clock-hand hour" style={{ transform: `rotate(${hourDeg}deg)` }} />
      <span className="clock-hand minute" style={{ transform: `rotate(${minuteDeg}deg)` }} />
      <span className="clock-pin" />
    </button>
  );
}

export type PaintingSpec = { kind: 'art'; index: number } | { kind: 'banner'; banner: number; name: string };

/**
 * The tower room behind the action: cobblestone walls, dark wood, velvet curtains,
 * a rainy window, a painting, desk clutter, a cat, and real candlelight.
 * Everything here is decoration; children (characters, speech) sit on top.
 */
export function Room({ children, height = 220, trump, onTrumpClick, painting, progress = 0, cat = 'calm', wizardShadow, bleedTop = 0, motion = true, variant = 'full' }: {
  children?: ReactNode; height?: number; trump?: Trump | null; onTrumpClick?: () => void;
  painting?: PaintingSpec | null; progress?: number; cat?: 'calm' | 'puff' | null; wizardShadow?: number;
  bleedTop?: number; motion?: boolean; variant?: 'full' | 'mini';
}) {
  const world = useWorld();
  const t = trumpLabel(trump ?? null);
  const s = suitDef(trumpSuit(trump));
  const [flash, setFlash] = useState(false);
  const full = variant === 'full';
  const winter = world?.season === 'winter';
  const october = world?.season === 'october';
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const later = (ms: number, fn: () => void) => window.setTimeout(() => { if (alive.current) fn(); }, ms);

  const strike = (vol: number) => {
    setFlash(true);
    sfx.thunder(vol);
    later(140, () => setFlash(false));
  };

  // Rare, soft lightning with a distant rumble. Never strobes. None in the snow.
  useEffect(() => {
    if (!motion || !full || winter) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!alive.current) return;
        strike(0.5);
        schedule();
      }, 45000 + Math.random() * 35000);
    };
    schedule();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motion, full, winter]);

  // ---- toys ----
  const lastStrike = useRef(0);
  const [gust, setGust] = useState(0);
  const tapWindow = () => {
    if (winter) { sfx.gust(); setGust((g) => g + 1); return; }
    const now = Date.now();
    if (now - lastStrike.current < 20000) { sfx.tick(); later(110, () => sfx.tick()); return; }
    lastStrike.current = now;
    strike(0.9);
  };

  const moonTaps = useRef(0);
  const [fullMoon, setFullMoon] = useState(false);
  const tapMoon = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (fullMoon) return;
    moonTaps.current += 1;
    sfx.tink(moonTaps.current);
    if (moonTaps.current >= 7) {
      moonTaps.current = 0;
      setFullMoon(true);
      later(250, () => sfx.howl());
      later(30000, () => setFullMoon(false));
    }
  };

  const [out, setOut] = useState({ l: false, r: false });
  const [spark, setSpark] = useState({ l: 0, r: 0 });
  const blow = (side: 'l' | 'r') => {
    if (out[side]) return;
    sfx.blowOut();
    setOut((o) => ({ ...o, [side]: true }));
    later(3500, () => {
      sfx.relight();
      setOut((o) => ({ ...o, [side]: false }));
      setSpark((x) => ({ ...x, [side]: x[side] + 1 }));
    });
  };

  const lastOrb = useRef(0);
  const [orb, setOrb] = useState(0);
  const gaze = () => {
    const now = Date.now();
    if (now - lastOrb.current < 1500) return;
    lastOrb.current = now;
    sfx.chime();
    setOrb((k) => k + 1);
    world?.say(fortuneLine(world.names), 'fortune');
  };

  const [book, setBook] = useState(0);
  const bookOpen = book % 2 === 1;
  const tapBook = () => {
    sfx.rustle();
    if (!bookOpen) { sfx.sparkle(); later(4000, () => setBook((b) => (b % 2 === 1 ? b + 1 : b))); }
    setBook((b) => b + 1);
  };

  const [bubbling, setBubbling] = useState({ teal: 0, pink: 0 });
  const tapPotion = (which: 'teal' | 'pink') => {
    sfx.glug();
    if (which === 'teal') sfx.burp(0.45);
    setBubbling((b) => ({ ...b, [which]: b[which] + 1 }));
  };
  const [boo, setBoo] = useState(0);
  const tapPumpkin = () => { sfx.boo(); setBoo((b) => b + 1); };

  const [crooked, setCrooked] = useState(false);
  const tapPainting = (isAncestor: boolean) => {
    sfx.creak();
    if (!crooked && isAncestor) world?.say(portraitLine());
    setCrooked((c) => !c);
  };

  const catTaps = useRef<number[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [meow, setMeow] = useState(0);
  const tapCat = () => {
    if (leaving) return;
    const now = Date.now();
    catTaps.current = [...catTaps.current.filter((x) => now - x < 2500), now];
    if (catTaps.current.length >= 4) {
      catTaps.current = [];
      sfx.hiss();
      setLeaving(true);
      later(motion ? 1400 : 0, () => world?.scareCat());
      return;
    }
    sfx.meow(0.85 + Math.random() * 0.4);
    setMeow((m) => m + 1);
  };
  const showCat = cat && !world?.catAway;
  const catMood = leaving ? 'puff' : cat ?? 'calm';
  const catClass = leaving ? 'cat-leave' : world?.catBack ? 'cat-return' : '';

  const candleH = candleMap(progress).length * 3;
  return (
    <div className={`room room-${variant}`} style={{ height }}>
      <div className="room-wall" style={{ top: -bleedTop, backgroundImage: COBBLE }} aria-hidden="true">
        <span className="post l" /><span className="post r" />
        <span className="beam" />
      </div>

      {full && (
        <>
          <div className={`window toy ${winter ? 'window-snow' : ''}`} onClick={tapWindow} aria-hidden="true">
            <span className="moon toy" onClick={tapMoon}>
              {fullMoon ? <Pixel map={FULL_MOON} pal={MOON_PAL} scale={4} className="moon-full" /> : <Pixel map={MOON} scale={5} />}
            </span>
            <Pixel map={STORM_CLOUD} pal={CLUTTER_PAL} scale={4} className="storm-cloud" />
            <i className="star" style={{ left: 14, top: 18 }} /><i className="star tw" style={{ left: 30, top: 70 }} />
            {winter ? (
              <>
                <span key={`g${gust}`} className={`snow ${gust ? 'gusting' : ''}`} />
                <span key={`f${gust}`} className={`snow snow-far ${gust ? 'gusting' : ''}`} />
                <span className="sill-snow" />
              </>
            ) : (
              <>
                <span className="rain" />
                <span className="rain rain-far" />
                <i className="drop" style={{ left: 18, animationDelay: '0s' }} />
                <i className="drop" style={{ left: 47, animationDelay: '3.2s' }} />
                <i className="drop" style={{ left: 74, animationDelay: '6.1s' }} />
                <i className="drop" style={{ left: 93, animationDelay: '1.7s' }} />
              </>
            )}
            <span className="bat"><Pixel map={BAT_UP} pal={BAT_PAL} scale={2} className="bat-a" /><Pixel map={BAT_DOWN} pal={BAT_PAL} scale={2} className="bat-b" /></span>
            <span className="mullion-v" /><span className="mullion-h" />
          </div>
          <span className="curtain-rod" aria-hidden="true" />
          <span className="curtain l" aria-hidden="true" /><span className="curtain r" aria-hidden="true" />
          {painting && <Painting spec={painting} motion={motion} crooked={crooked} onTap={tapPainting} />}
          <GrandfatherClock motion={motion} />
        </>
      )}

      {wizardShadow && (
        <div className="wizard-shadow" aria-hidden="true">
          <Pixel map={WIZARD} pal={SHADOW_PAL} scale={wizardShadow * 1.15} />
        </div>
      )}

      {full && (
        <>
          <div className="desk-things" aria-hidden="true">
            <span key={`t${bubbling.teal}`} className={`potion toy ${bubbling.teal ? 'bubbling' : ''}`} onClick={() => tapPotion('teal')}>
              <Pixel map={POTION_TEAL} pal={CLUTTER_PAL} scale={3} />
              {bubbling.teal > 0 && <span className="bubbles"><i /><i /><i /></span>}
            </span>
            <span key={`o${orb}`} className={`crystal toy ${orb ? 'crystal-on' : ''}`} onClick={gaze}><Pixel map={CRYSTAL_BALL} pal={CLUTTER_PAL} scale={3} /></span>
          </div>
          <div className="desk-things left" aria-hidden="true">
            {october ? (
              <span key={`p${boo}`} className={`pumpkin toy ${boo ? 'pumpkin-boo' : ''}`} onClick={tapPumpkin}><Pixel map={PUMPKIN} pal={CLUTTER_PAL} scale={3} /></span>
            ) : (
              <span key={`k${bubbling.pink}`} className={`potion toy ${bubbling.pink ? 'bubbling' : ''}`} onClick={() => tapPotion('pink')}>
                <Pixel map={POTION_PINK} pal={CLUTTER_PAL} scale={3} />
                {bubbling.pink > 0 && <span className="bubbles pink"><i /><i /><i /></span>}
              </span>
            )}
          </div>
        </>
      )}
      {full && (
        <div className={`float-book toy ${bookOpen ? 'open' : ''}`} onClick={tapBook} aria-hidden="true">
          {bookOpen ? (
            <>
              <Pixel map={OPEN_BOOK} pal={CLUTTER_PAL} scale={3} />
              <span key={book} className="book-sparks"><i /><i /><i /><i /></span>
            </>
          ) : <Pixel map={FLOAT_BOOK} pal={CLUTTER_PAL} scale={3} />}
        </div>
      )}
      {showCat && <Cat mood={catMood} className={catClass} meow={meow} onTap={tapCat} />}

      <div className="room-dark" style={{ top: -bleedTop }} aria-hidden="true" />
      <div className={`light-pool l ${out.l ? 'dim' : ''}`} style={{ bottom: 26 + candleH - 8 - 110 }} aria-hidden="true" />
      {full && <div className={`light-pool r ${out.r ? 'dim' : ''}`} style={{ bottom: 26 + candleH - 8 - 110 }} aria-hidden="true" />}
      <div className="motes" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="mote" style={{ left: `${18 + i * 13}%`, animationDelay: `${i * -3.7}s`, animationDuration: `${17 + (i % 3) * 4}s` }} />)}
      </div>
      {showCat && <CatEyes mood={catMood} className={catClass} meow={meow} />}

      {trump !== undefined && (
        <button className="pinned-card" onClick={onTrumpClick} aria-label={`Trump: ${t.name}. Change trump`}>
          {s ? <SuitIcon suit={s.id} scale={4} /> : isNoTrump(trump) ? <span className="pc-none">No<br />trump</span> : <span className="pc-q">?</span>}
          <span className="pc-label">Trump</span>
        </button>
      )}
      <div className="room-candle l toy" onClick={() => blow('l')} aria-hidden="true"><Candle progress={progress} out={out.l} spark={spark.l} /></div>
      {full && <div className="room-candle r toy" onClick={() => blow('r')} aria-hidden="true"><Candle progress={progress} delay={0.9} out={out.r} spark={spark.r} /></div>}
      {children}
      <div className="desk" />
      <div className={`lightning ${flash ? 'on' : ''}`} aria-hidden="true" />
    </div>
  );
}

const SHADOW_PAL: Palette = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#0B0812']));

function Painting({ spec, motion, crooked, onTap }: { spec: PaintingSpec; motion: boolean; crooked: boolean; onTap: (isAncestor: boolean) => void }) {
  const cls = `painting toy ${crooked ? 'crooked' : ''}`;
  if (spec.kind === 'banner') {
    return (
      <div className={cls} title={`Portrait of the leader, ${spec.name}`} onClick={() => onTap(false)}>
        <div className="painting-art banner-art"><Banner index={spec.banner} scale={2} /></div>
      </div>
    );
  }
  const art = PAINTINGS[spec.index % PAINTINGS.length];
  const isAncestor = art.name.startsWith('Great');
  return (
    <div className={cls} title={art.name} onClick={() => onTap(isAncestor)}>
      <div className="painting-art">
        <Pixel map={art.map} pal={PAINT_PAL} scale={3} label={`Painting: ${art.name}`} />
        {isAncestor && motion && (
          <>
            <Pixel map={ANCESTOR_EYES_LEFT} pal={PAINT_PAL} scale={3} className="eyes-left" w={16} h={12} />
            <Pixel map={ANCESTOR_EYES_RIGHT} pal={PAINT_PAL} scale={3} className="eyes-right" w={16} h={12} />
          </>
        )}
      </div>
    </div>
  );
}

function Cat({ mood, className = '', meow, onTap }: { mood: 'calm' | 'puff'; className?: string; meow: number; onTap: () => void }) {
  return (
    <div className={`cat toy ${mood === 'puff' ? 'cat-puff' : ''} ${className}`} onClick={onTap} aria-hidden="true">
      <div key={meow} className={meow ? 'cat-hop' : ''}>
        <Pixel map={CAT} pal={CAT_PAL} scale={3} />
        <Pixel map={CAT_TAIL_A} pal={CAT_PAL} scale={3} className="tail-a" w={11} h={11} />
        <Pixel map={CAT_TAIL_B} pal={CAT_PAL} scale={3} className="tail-b" w={11} h={11} />
        {mood === 'puff' && <Pixel map={CAT_PUFF} pal={CAT_PAL} scale={3} w={11} h={11} />}
      </div>
    </div>
  );
}

function CatEyes({ mood, className = '', meow }: { mood: 'calm' | 'puff'; className?: string; meow: number }) {
  // drawn above the darkness so the eyes glow in the dark corner
  return (
    <div className={`cat cat-eyes ${mood === 'puff' ? 'cat-puff' : ''} ${className}`} aria-hidden="true">
      <div key={meow} className={meow ? 'cat-hop' : ''}>
        <Pixel map={CAT_EYES} pal={CAT_PAL} scale={3} w={11} h={11} />
      </div>
    </div>
  );
}

export function useCountUp(target: number, run: boolean, from: number, delayMs = 0, durMs = 500) {
  const [v, setV] = useState(run ? from : target);
  const raf = useRef(0);
  useEffect(() => {
    if (!run) { setV(target); return; }
    setV(from);
    const t0 = performance.now() + delayMs;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / durMs));
      // step the count in chunks of 10 for a chunky retro feel
      const raw = from + (target - from) * p;
      setV(p >= 1 ? target : Math.round(raw / 10) * 10);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, run, from, delayMs, durMs]);
  return v;
}

// Small pixel symbols for stepper and reorder buttons, so they look the same on every phone.
const GLYPHS: Record<'plus' | 'minus' | 'cross' | 'up' | 'down', string[]> = {
  plus: ['..XX..', '..XX..', 'XXXXXX', 'XXXXXX', '..XX..', '..XX..'],
  minus: ['......', '......', 'XXXXXX', 'XXXXXX', '......', '......'],
  cross: ['XX..XX', 'XXXXXX', '.XXXX.', '.XXXX.', 'XXXXXX', 'XX..XX'],
  up: ['..XX..', '.XXXX.', 'XXXXXX'],
  down: ['XXXXXX', '.XXXX.', '..XX..'],
};
const GLYPH_PAL: Palette = { X: 'currentColor' };
export function Glyph({ name, scale = 2 }: { name: keyof typeof GLYPHS; scale?: number }) {
  return <Pixel map={GLYPHS[name]} pal={GLYPH_PAL} scale={scale} className="glyph" />;
}

export function IconMenu() {
  return <svg width="20" height="16" viewBox="0 0 5 4" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h5v1H0zM0 1.5h5v1H0zM0 3h5v1H0z" fill="currentColor" /></svg>;
}
export function IconSheet() {
  return <svg width="18" height="20" viewBox="0 0 9 10" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h9v10H0zM1 1v8h7V1zM2 2h5v1H2zM2 4h5v1H2zM2 6h3v1H2z" fill="currentColor" fillRule="evenodd" /></svg>;
}
export function IconBack() {
  return <svg width="16" height="16" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true"><path d="M4 0h1v1H4zM3 1h1v1H3zM2 2h1v1H2zM1 3h7v2H1zM2 5h1v1H2zM3 6h1v1H3zM4 7h1v1H4z" fill="currentColor" /></svg>;
}
