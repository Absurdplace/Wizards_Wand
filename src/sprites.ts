// Pixel-art sprites as character maps. '.' is transparent; every other
// character looks up a colour in the palette passed alongside.

export type Palette = Record<string, string>;

export const INK = '#221D33';

export const PAL: Palette = {
  K: INK,
  H: '#5B3F6E', // hat
  R: '#6E4C85', // robe
  S: '#E0A884', // skin
  B: '#EDE6D3', // beard
  Y: '#F2C14E', // gold
  G: '#C99A2E', // dark gold
  O: '#E07A3A', // flame
  W: '#EDE6D3', // wax / white
  J: '#6E4C85', // jester purple
  P: '#D8C9A3', // jester paper
  M: '#EDE6D3', // moon
  C: '#D98C8C', // rosy cheeks
};

export const WIZARD = [
  '..........KK........',
  '.........KHHK.......',
  '........KHHHK.......',
  '........KHHHHK......',
  '.......KHHYHHK......',
  '.......KHYYYHK......',
  '......KHHHYHHHK.....',
  '......KHHHHHHHK.....',
  '....KKKKKKKKKKKKK...',
  '.....KSSSSSSSSSK....',
  '.....KSSKSSSKSSK....',
  '.....KSSSSSSSSSK....',
  '.....KBBSSSSSBBK....',
  '....KBBBBBBBBBBBK...',
  '...KRKBBBBBBBBBKRK..',
  '..KRRKBBBBBBBBBKRRK.',
  '..KRRRKBBBBBBBKRRRK.',
  '..KSRRRKBBBBBKRRRSK.',
  '..KKRRRRKBBBKRRRRKK.',
  '...KRRRRRKBKRRRRRK..',
  '...KRRRRRRYRRRRRRK..',
  '...KRRRRRRRRRRRRRK..',
  '...KRRRRRRRRRRRRRK..',
  '...KKKKKKKKKKKKKKK..',
];

// Drawn over the wizard to close his eyes (blink frame).
export const WIZARD_BLINK = [
  ...Array(10).fill('....................'),
  '.......KK...KK......',
];

// The Jester: a floppy two-pointed hat with bells, drawn as a head layer
// (which tilts) over a body layer. JESTER is both layers together.
const BLANK22 = '......................';
export const JESTER_HEAD = [
  '.......KKKKKKKK.......',
  '.....KKJJJJPPPPKK.....',
  '...KKJJJJJJPPPPPPKK...',
  '..KJJJJKKKKKKKKPPPPK..',
  '.KJJK.KSSSSSSSSK.KPPK.',
  '.KJJK.KSKSSSSKSK.KPPK.',
  '.KJK..KSCSSSSCSK..KPK.',
  '.KJK..KSSKKKKSSK..KPK.',
  '..KK...KSSSSSSK...KK..',
  '.KYK..............KYK.',
  '..K................K..',
  BLANK22, BLANK22, BLANK22, BLANK22,
];
export const JESTER_BODY = [
  ...Array(9).fill(BLANK22),
  '.....KKYKKKKKKYKK.....',
  '.....KJJJJKKPPPPK.....',
  '.....KJJJJKKPPPPK.....',
  '.....KJJJJKKPPPPK.....',
  '.....KJJJJKKPPPPK.....',
  '.....KKKKKKKKKKKK.....',
];
export const JESTER = JESTER_HEAD.map((row, y) => row.split('').map((c, x) => (c === '.' ? JESTER_BODY[y][x] : c)).join(''));

// Squinting eyes and an open-mouthed cackle, drawn over the head.
export const JESTER_LAUGH = [
  ...Array(5).fill(BLANK22),
  '......KSKKSSKKSK......',
  BLANK22,
  '......KSKKKKKKSK......',
  '.......KSKOOKSK.......',
];

// A yawn: eyes shut and the mouth wide open under the moustache.
export const WIZARD_YAWN = [
  ...Array(10).fill('....................'),
  '.......KK...KK......',
  '....................',
  '.....KBBSKKKSBBK....',
  '....KBBBBKOKBBBBK...',
];

// The Wizard's hat on its own, for when the Jester pinches it.
export const WIZARD_HAT = WIZARD.slice(0, 9);

// A little flame for players on a streak.
export const SMALL_FLAME = ['..Y..', '.YY..', '.YOY.', 'YOOY.', 'YOOOY', '.YOY.'];

export const CANDLE = [
  '..Y...',
  '.YOY..',
  '.YOY..',
  '..Y...',
  '..K...',
  '.WWWW.',
  '.WWWW.',
  '.WWWWW',
  '.WWWW.',
  '.WWWW.',
  '.WWWW.',
  '.WWWW.',
  'KKKKKK',
  '.KKKK.',
];

export const CANDLE_BODY = CANDLE.map((r, i) => (i < 4 ? '......' : r));
export const FLAME_A = CANDLE.map((r, i) => (i < 4 ? r : '......'));

export const CANDLE_ALT = [
  '...Y..',
  '..YOY.',
  '.YOOY.',
  '..YY..',
  ...Array(10).fill('......'),
];

export const COIN = [
  '..KKK..',
  '.KYYYK.',
  'KYYWYYK',
  'KYYYYGK',
  'KYYYYGK',
  '.KGGGK.',
  '..KKK..',
];

export const CROWN = [
  '.K...K...K.',
  'KYK.KYK.KYK',
  'KYYKYYYKYYK',
  'KYYYYYYYYYK',
  'KYWYYWYYWYK',
  'KYYYYYYYYYK',
  'KKKKKKKKKKK',
];

export const FULL_MOON = ['..MMM..', '.MMhMM.', 'MMMMMMM', 'MhMMMMM', 'MMMMMhM', '.MMMMM.', '..MMM..'];
export const MOON_PAL: Palette = { M: '#EDE6D3', h: '#B9B2A0' };

export const MOON = [
  '.MMM.',
  'MMMMM',
  'MMMM.',
  'MMMMM',
  '.MMM.',
];

export interface SuitDef {
  id: 'spades' | 'hearts' | 'diamonds' | 'clubs';
  name: string;
  symbol: string;
  color: string; // on paper
  map: string[];
}

export const SUITS: SuitDef[] = [
  { id: 'spades', name: 'Spades', symbol: '♠', color: '#2B2333', map: ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '...x...', '..xxx..'] },
  { id: 'hearts', name: 'Hearts', symbol: '♥', color: '#D2463C', map: ['.......', '.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'] },
  { id: 'diamonds', name: 'Diamonds', symbol: '♦', color: '#3E7CC9', map: ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'] },
  { id: 'clubs', name: 'Clubs', symbol: '♣', color: '#3E9B5F', map: ['..xxx..', '..xxx..', 'xxxxxxx', 'xxxxxxx', 'xx.x.xx', '...x...', '..xxx..'] },
];

export function suitDef(id: string | null | undefined): SuitDef | undefined {
  return SUITS.find((s) => s.id === id);
}

// Player banners: patterns, never suit colours (colour means trump).
export const BANNERS: { a: string; b: string; pattern: 'stripes' | 'chevron' | 'dots' | 'half' | 'cross' | 'diag' }[] = [
  { a: '#5B3F6E', b: '#D8C9A3', pattern: 'stripes' },
  { a: '#7A6A9A', b: '#EDE6D3', pattern: 'chevron' },
  { a: '#4E4670', b: '#F2C14E', pattern: 'dots' },
  { a: '#8A5A3C', b: '#D8C9A3', pattern: 'half' },
  { a: '#3A4A5E', b: '#B9C3D6', pattern: 'cross' },
  { a: '#6B4A35', b: '#F2C14E', pattern: 'diag' },
];

export function bannerMap(index: number): { map: string[]; pal: Palette } {
  const d = BANNERS[index % BANNERS.length];
  const rows: string[] = [];
  for (let y = 0; y < 14; y++) {
    let r = '';
    for (let x = 0; x < 10; x++) {
      const notch = (y === 11 && x >= 4 && x <= 5) || (y === 12 && x >= 3 && x <= 6) || (y === 13 && x >= 2 && x <= 7);
      let c: string;
      if (notch) c = '.';
      else if (x === 0 || x === 9 || y === 0) c = 'K';
      else {
        let on = false;
        if (d.pattern === 'stripes') on = x % 3 === 1;
        if (d.pattern === 'chevron') on = ((y + Math.abs(x - 4.5)) | 0) % 4 < 2;
        if (d.pattern === 'dots') on = x % 3 === 2 && y % 3 === 2;
        if (d.pattern === 'half') on = x >= 5;
        if (d.pattern === 'cross') on = x === 4 || x === 5 || y === 5 || y === 6;
        if (d.pattern === 'diag') on = (x + y) % 4 < 2;
        c = on ? 'b' : 'a';
      }
      r += c;
    }
    rows.push(r);
  }
  return { map: rows, pal: { K: INK, a: d.a, b: d.b } };
}

/** Converts a character map into one SVG path per colour. */
export function toPaths(map: string[], pal: Palette): { d: string; fill: string }[] {
  const by: Record<string, string[]> = {};
  map.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (c === '.' || !(c in pal)) continue;
      (by[c] ||= []).push(`M${x} ${y}h1v1h-1z`);
    }
  });
  return Object.keys(by).map((k) => ({ d: by[k].join(''), fill: pal[k] }));
}

export const SPECIAL_PAL: Palette = { K: INK, D: '#3D3656', W: '#EDE6D3', C: '#B9C3D6', Y: '#F2C14E', O: '#E07A3A', G: '#5E7F4F', R: '#9E3B5A', P: '#C9B6E4' };

export const BOMB = [
  '......Y..',
  '.....K.Y.',
  '....K....',
  '..KKKK...',
  '.KDDDDK..',
  'KDWDDDDK.',
  'KDDDDDDK.',
  'KDDDDDDK.',
  '.KDDDDK..',
  '..KKKK...',
];

export const CLOUD = [
  '....KKKK....',
  '..KKWWWWKK..',
  '.KWWWWWWWWK.',
  'KWWWWWWWWWWK',
  'KWWWWWWWWWWK',
  '.KCCCCCCCCK.',
  '..KKKKKKKK..',
];

export const DRAGON = [
  '..KK......',
  '.KGGK..KK.',
  'KGYGGKKGGK',
  'KGGGGGGGK.',
  '.KKGGGGGK.',
  '...KGGGGK.',
  '..KGKKGK..',
  '..KK..KK..',
];

export const FAIRY = [
  'KK.....KK',
  'KPPK.KPPK',
  '.KPPKPPK.',
  '..KPYPK..',
  '.KPPKPPK.',
  'KPPK.KPPK',
  'KK.....KK',
];

export const SIGIL = [
  '...Y...',
  '..YYY..',
  'YYYYYYY',
  '.YYYYY.',
  '..YYY..',
  '.YY.YY.',
  'Y.....Y',
];

export const LOCK = [
  '..KKK..',
  '.K...K.',
  '.K...K.',
  'KKKKKKK',
  'KYYYYYK',
  'KYYKYYK',
  'KYYKYYK',
  'KKKKKKK',
];

export function specialSprite(id: string): string[] {
  if (id === 'bomb') return BOMB;
  if (id === 'cloud') return CLOUD;
  if (id === 'dragon') return DRAGON;
  if (id === 'fairy') return FAIRY;
  return SIGIL;
}
