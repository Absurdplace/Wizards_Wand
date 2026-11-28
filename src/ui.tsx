import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import {
  PAL, WIZARD, WIZARD_BLINK, JESTER, JESTER_LAUGH, FLAME_A, CANDLE_ALT, COIN, CROWN, MOON,
  bannerMap, suitDef, toPaths, type Palette,
} from './sprites';
import {
  ANCESTOR_EYES_LEFT, ANCESTOR_EYES_RIGHT, BAT_DOWN, BAT_PAL, BAT_UP, CAT, CAT_EYES, CAT_PAL, CAT_PUFF, CAT_TAIL_A, CAT_TAIL_B,
  CLOCK, CLOCK_PAL, CLUTTER_PAL, COBBLE, CRYSTAL_BALL, FLOAT_BOOK, PAINTINGS, PAINT_PAL, POTION_PINK, POTION_TEAL, STORM_CLOUD, candleMap,
} from './decor';
import { formatDuration, type Trump } from './engine';
import { sfx } from './sound';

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

export function Wizard({ scale = 5, mood = 'idle' }: { scale?: number; mood?: 'idle' | 'grumble' | 'cheer' }) {
  return (
    <div className={`wizard wizard-${mood}`} style={{ width: 20 * scale, height: 24 * scale }}>
      <Pixel map={WIZARD} scale={scale} label="The Wizard" />
      <Pixel map={WIZARD_BLINK} scale={scale} className="wizard-blink" w={20} h={24} />
    </div>
  );
}

export function Jester({ scale = 5, laughing = true }: { scale?: number; laughing?: boolean }) {
  return (
    <div className={`jester ${laughing ? 'jester-laugh' : ''}`} style={{ width: 18 * scale, height: 18 * scale }}>
      <Pixel map={JESTER} scale={scale} label="The Jester" />
      {laughing && <Pixel map={JESTER_LAUGH} scale={scale} className="jester-mouth" w={18} h={18} />}
    </div>
  );
}

export function Candle({ scale = 3, progress = 0, delay = 0 }: { scale?: number; progress?: number; delay?: number }) {
  const body = useMemo(() => candleMap(progress), [progress]);
  const rows = body.length;
  return (
    <div className="candle" style={{ width: 6 * scale, height: rows * scale }}>
      <Pixel map={body} scale={scale} w={6} h={rows} />
      <Pixel map={FLAME_A} scale={scale} className="flame-a" w={6} h={rows} style={{ animationDelay: `${delay}s` }} />
      <Pixel map={CANDLE_ALT} scale={scale} className="flame-b" w={6} h={rows} style={{ animationDelay: `${delay}s` }} />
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
  useEffect(() => {
    if (!motion) { setShown(text.length); return; }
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
  const t = trumpLabel(trump ?? null);
  const s = suitDef(trumpSuit(trump));
  const [flash, setFlash] = useState(false);
  const full = variant === 'full';

  // Rare, soft lightning with a distant rumble. Never strobes.
  useEffect(() => {
    if (!motion || !full) return;
    let alive = true;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!alive) return;
        setFlash(true);
        sfx.thunder(0.5);
        window.setTimeout(() => alive && setFlash(false), 140);
        schedule();
      }, 45000 + Math.random() * 35000);
    };
    schedule();
    return () => { alive = false; clearTimeout(timer); };
  }, [motion, full]);

  const candleH = candleMap(progress).length * 3;
  return (
    <div className={`room room-${variant}`} style={{ height }}>
      <div className="room-wall" style={{ top: -bleedTop, backgroundImage: COBBLE }} aria-hidden="true">
        <span className="post l" /><span className="post r" />
        <span className="beam" />
      </div>

      {full && (
        <>
          <div className="window" aria-hidden="true">
            <Pixel map={MOON} scale={5} className="moon" />
            <Pixel map={STORM_CLOUD} pal={CLUTTER_PAL} scale={4} className="storm-cloud" />
            <i className="star" style={{ left: 14, top: 18 }} /><i className="star tw" style={{ left: 30, top: 70 }} />
            <span className="rain" />
            <span className="rain rain-far" />
            <i className="drop" style={{ left: 18, animationDelay: '0s' }} />
            <i className="drop" style={{ left: 47, animationDelay: '3.2s' }} />
            <i className="drop" style={{ left: 74, animationDelay: '6.1s' }} />
            <i className="drop" style={{ left: 93, animationDelay: '1.7s' }} />
            <span className="bat"><Pixel map={BAT_UP} pal={BAT_PAL} scale={2} className="bat-a" /><Pixel map={BAT_DOWN} pal={BAT_PAL} scale={2} className="bat-b" /></span>
            <span className="mullion-v" /><span className="mullion-h" />
          </div>
          <span className="curtain-rod" aria-hidden="true" />
          <span className="curtain l" aria-hidden="true" /><span className="curtain r" aria-hidden="true" />
          {painting && <Painting spec={painting} motion={motion} />}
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
            <Pixel map={POTION_TEAL} pal={CLUTTER_PAL} scale={3} className="potion" />
            <span className="crystal"><Pixel map={CRYSTAL_BALL} pal={CLUTTER_PAL} scale={3} /></span>
          </div>
          <div className="desk-things left" aria-hidden="true"><Pixel map={POTION_PINK} pal={CLUTTER_PAL} scale={3} className="potion" /></div>
        </>
      )}
      {full && <div className="float-book" aria-hidden="true"><Pixel map={FLOAT_BOOK} pal={CLUTTER_PAL} scale={3} /></div>}
      {cat && <Cat mood={cat} />}

      <div className="room-dark" style={{ top: -bleedTop }} aria-hidden="true" />
      <div className="light-pool l" style={{ bottom: 26 + candleH - 8 - 110 }} aria-hidden="true" />
      {full && <div className="light-pool r" style={{ bottom: 26 + candleH - 8 - 110 }} aria-hidden="true" />}
      <div className="motes" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="mote" style={{ left: `${18 + i * 13}%`, animationDelay: `${i * -3.7}s`, animationDuration: `${17 + (i % 3) * 4}s` }} />)}
      </div>
      {cat && <CatEyes mood={cat} />}

      {trump !== undefined && (
        <button className="pinned-card" onClick={onTrumpClick} aria-label={`Trump: ${t.name}. Change trump`}>
          {s ? <SuitIcon suit={s.id} scale={4} /> : isNoTrump(trump) ? <span className="pc-none">No<br />trump</span> : <span className="pc-q">?</span>}
          <span className="pc-label">Trump</span>
        </button>
      )}
      <div className="room-candle l"><Candle progress={progress} /></div>
      {full && <div className="room-candle r"><Candle progress={progress} delay={0.9} /></div>}
      {children}
      <div className="desk" />
      <div className={`lightning ${flash ? 'on' : ''}`} aria-hidden="true" />
    </div>
  );
}

const SHADOW_PAL: Palette = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#0B0812']));

function Painting({ spec, motion }: { spec: PaintingSpec; motion: boolean }) {
  if (spec.kind === 'banner') {
    return (
      <div className="painting" title={`Portrait of the leader, ${spec.name}`}>
        <div className="painting-art banner-art"><Banner index={spec.banner} scale={2} /></div>
      </div>
    );
  }
  const art = PAINTINGS[spec.index % PAINTINGS.length];
  const isAncestor = art.name.startsWith('Great');
  return (
    <div className="painting" title={art.name}>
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

function Cat({ mood }: { mood: 'calm' | 'puff' }) {
  return (
    <div className={`cat ${mood === 'puff' ? 'cat-puff' : ''}`} aria-hidden="true">
      <Pixel map={CAT} pal={CAT_PAL} scale={3} />
      <Pixel map={CAT_TAIL_A} pal={CAT_PAL} scale={3} className="tail-a" w={11} h={11} />
      <Pixel map={CAT_TAIL_B} pal={CAT_PAL} scale={3} className="tail-b" w={11} h={11} />
      {mood === 'puff' && <Pixel map={CAT_PUFF} pal={CAT_PAL} scale={3} w={11} h={11} />}
    </div>
  );
}

function CatEyes({ mood }: { mood: 'calm' | 'puff' }) {
  // drawn above the darkness so the eyes glow in the dark corner
  return (
    <div className={`cat cat-eyes ${mood === 'puff' ? 'cat-puff' : ''}`} aria-hidden="true">
      <Pixel map={CAT_EYES} pal={CAT_PAL} scale={3} w={11} h={11} />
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

export function IconMenu() {
  return <svg width="20" height="16" viewBox="0 0 5 4" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h5v1H0zM0 1.5h5v1H0zM0 3h5v1H0z" fill="currentColor" /></svg>;
}
export function IconSheet() {
  return <svg width="18" height="20" viewBox="0 0 9 10" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h9v10H0zM1 1v8h7V1zM2 2h5v1H2zM2 4h5v1H2zM2 6h3v1H2z" fill="currentColor" fillRule="evenodd" /></svg>;
}
export function IconBack() {
  return <svg width="16" height="16" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true"><path d="M4 0h1v1H4zM3 1h1v1H3zM2 2h1v1H2zM1 3h7v2H1zM2 5h1v1H2zM3 6h1v1H3zM4 7h1v1H4z" fill="currentColor" /></svg>;
}
