// Room decoration sprites: paintings, the cat, the bat, desk clutter,
// and the generated cobblestone wall tile.

import { INK, type Palette } from './sprites';

// ---- Paintings (16 x 12) ----

export const PAINT_PAL: Palette = {
  K: INK,
  n: '#1B2340', s: '#2E3F6E', m: '#EDE6D3', x: '#7A7F8C', X: '#4B4F5C', c: '#E8DCC0',
  g: '#4E7A4A', d: '#2F4F33', b: '#6B4A35', B: '#3E2A20', w: '#3B6E9E', W: '#9CC3D9',
  o: '#D9853B', y: '#E8B931', r: '#A8473C', p: '#6E4C85', P: '#3B2A4A', f: '#E0A884', t: '#3E8E8A', h: '#B9C3D6',
};

export const PAINTINGS: { name: string; map: string[] }[] = [
  { name: 'Moonlit mountains', map: [
    'nnnnnnnnnnnmmnnn', 'nnnnnnnnnnmmmmnn', 'nnhnnnnnnnmmmmnn', 'nnnnnnnnnnnmmnnn',
    'nnnnnxnnnnnnnnhn', 'nnnnxcxnnnnnxnnn', 'nnnxxcxxnnnxcxnn', 'nnxxxxxxxnxxxxxn',
    'nxXxxxxxXxxxXxxx', 'XXXXdXXXXXdXXXXX', 'ddddgddddgdddgdd', 'gggggggggggggggg'] },
  { name: 'Ship in a storm', map: [
    'sssssssssssssXss', 'sssssssbsssssXXs', 'ssssssccbssssXss', 'sssssccccbssssss',
    'ssssccccccbsssss', 'sssssssbssssssss', 'sssbbbbbbbbbbsss', 'ssssBbbbbbbbBsss',
    'wwwWwwwwwwwwWwww', 'wwWWwwwwWwwwwwWw', 'wwwwwwWwwwwwwwww', 'wwwwwwwwwwwwwwww'] },
  { name: 'The red dragon', map: [
    'oooooooooooooooo', 'ooooooooooooyyoo', 'oooorrrooooyyyyo', 'ooorrrrrrooooyyo',
    'oorrKrrrrrroooog', 'oorrrrrrrrrrooog', 'oooorrroorrrroog', 'oooooooooorrrrdg',
    'ooooooooorrrrdgg', 'ddoooooorrrddggg', 'gdddooodddgggggg', 'gggggggggggggggg'] },
  { name: 'Castle on the hill', map: [
    'ssssssssssssssss', 'ssmsssssssssshss', 'ssssxsxsssxsxsss', 'ssssxxxsssxxxsss',
    'ssssxyxsssxyxsss', 'ssssxxxxxxxxxsss', 'ssssxxxyxyxxxsss', 'ssssxxxxxxxxxsss',
    'sssXxxxbbbxxxXss', 'ssgXxxxbbbxxxXgs', 'ggggggggggggggdg', 'dggggdgggggggggg'] },
  { name: 'Great-great-grandwizard', map: [
    'PPPPPPPPPPPPPPPP', 'PPPPPPPKKPPPPPPP', 'PPPPPPKXXKPPPPPP', 'PPPPPKXXXXKPPPPP',
    'PPPKKKKKKKKKKPPP', 'PPPPKffffffKPPPP', 'PPPPKfKffKfKPPPP', 'PPPPKffrffffKPPP',
    'PPPPKcffffcKPPPP', 'PPPPKccccccKPPPP', 'PPPKpKccccKpKPPP', 'PPKppKKccKKppKPP'] },
  { name: 'Still life with cards', map: [
    'PPPPPPPPPPPPPPPP', 'PPPPPPPPPPPyPPPP', 'PPPPPPPPPPyoyPPP', 'PPPPPPPPPPPyPPPP',
    'PPcccPPPPPPKPPPP', 'PPcrcccPPPcccPPP', 'PPcccrcPPPcccPPP', 'PPPPcccPPPcccPPP',
    'PPPPPPPPPPcccPPP', 'bbbbbbbbbbbbbbbb', 'BBBBBBBBBBBBBBBB', 'bbbbbbbbbbbbbbbb'] },
  { name: 'Forest at night', map: [
    'nnnnnnnnmmnnnnnn', 'nnhnnnnnmmnnnnhn', 'nnnndnnnnnnndnnn', 'nnnddnnndnnnddnn',
    'nnddddnddnnddddn', 'nddddddddnddddd n'.replace(' ', ''), 'nnddddnddddnddnn', 'nddddddddddddddn',
    'ddddbddddbdddbdd', 'nnnnbnnnnbnnnbnn', 'dgggbggggbgggbgg', 'gggggggggggggggg'] },
  { name: 'The sea serpent', map: [
    'ssssssssssssssss', 'sssssssssssmmsss', 'ssssssssssssmsss', 'ssssssssssssssss',
    'sssstttsssssssss', 'sssttKtssssttsss', 'sssttssssssttttss'.slice(0, 16), 'wwwttwwwwwttwwttw'.slice(0, 16),
    'wwwttwwWwttwwwww', 'wWwwwwwwwwwwWwww', 'wwwwWwwwwwwwwwww', 'wwwwwwwwwwwwwwww'] },
];

// Eyes for the ancestor portrait: look left, then right.
export const ANCESTOR_EYES_LEFT = ['', '', '', '', '', '', '.....Kf.Kf......'];
export const ANCESTOR_EYES_RIGHT = ['', '', '', '', '', '', '......fK.fK.....'];

// ---- The cat (11 x 11), rim-lit on its left side ----

export const CAT_PAL: Palette = { K: '#15101F', k: '#4A3F66', Y: '#F2C14E', n: '#E07A9A' };

export const CAT = [
  '.k...k.....',
  '.kK.kK.....',
  '.kKKKK.....',
  '.kKKKK.....',
  '.kKKKK.....',
  '..kKK......',
  '.kKKKK.....',
  'kKKKKKK....',
  'kKKKKKK....',
  'kKKKKKKKK..',
  '.kK.kK.....',
];
export const CAT_EYES = ['', '', '', '..Y.Y......'];
export const CAT_TAIL_A = ['', '', '', '', '', '', '.........K.', '.........K.', '........K..'];
export const CAT_TAIL_B = ['', '', '', '', '', '..........K', '.........K.', '........K..', '........K..'];
export const CAT_PUFF = ['k.k.k......', '', '', '', '', '', 'k.....k....', '.......k...', 'k......k...'];

// ---- Bat (9 x 4), two wing frames ----

export const BAT_PAL: Palette = { K: '#0E0B16', r: '#E07A3A' };
export const BAT_UP = ['K.......K', 'KK.KrK.KK', '.KKKKKKK.', '...K.K...'];
export const BAT_DOWN = ['.........', '...KrK...', '.KKKKKKK.', 'KK.K.K.KK'];

// ---- Desk clutter ----

export const CLUTTER_PAL: Palette = {
  K: INK, g: '#B9C3D6', t: '#4FB3A9', T: '#2E7A72', p: '#D97BA6', P: '#9E4A73', a: '#E8A93E', A: '#A86E1E',
  c: '#C9B6E4', C: '#7E68A8', w: '#EDE6D3', b: '#5B3F6E', B: '#3B2A4A', y: '#F2C14E', s: '#8A6A1F', o: '#D9662B', O: '#9E4220',
};

export const POTION_TEAL = ['..KK..', '..gg..', '.KggK.', 'KttttK', 'KtwttK', 'KttTTK', 'KtTTTK', '.KKKK.'];
export const POTION_PINK = ['.KK.', '.gg.', 'KppK', 'KwpK', 'KpPK', 'KPPK', '.KK.'];
export const CRYSTAL_BALL = ['..KKKK..', '.KccccK.', 'KcwccccK', 'KcwcccCK', 'KccccCCK', '.KCCCCK.', '.KyyyyK.', 'KsssssssK'.slice(0, 8)];
export const FLOAT_BOOK = ['.KKKKKKKK.', 'KbbbbbbbbK', 'KbbbyybbbK', 'KbbyyyybbK', 'KbbbyybbbK', 'KbbbbbbbbK', 'KwwwwwwwwK', '.KKKKKKKK.'];
export const OPEN_BOOK = ['..KKKK..KKKK..', '.KccccKKccccK.', 'KcCCCcKKcCCCcK', 'KccccyKKyccccK', 'KcCCccKKcCCCcK', 'KccccCKKcCcccK', 'KbbbbbKKbbbbbK', '.KKKKKKKKKKKK.'];
export const PUMPKIN = ['....KK....', '....TK....', '.KKKKKKKK.', 'KooOooOooK', 'KoyOooOyoK', 'KooOooOooK', 'KoyyOOyyoK', '.KKKKKKKK.'];
export const STORM_CLOUD = ['...KKKK.....', '.KKggggKK...', 'KggggggggKKK', 'KgggggggggggK'.slice(0, 12), '.KKKKKKKKKK.'];

// ---- Candles that burn down ----

export function candleMap(progress: number): string[] {
  const wax = Math.max(1, Math.round(7 * (1 - Math.min(1, Math.max(0, progress))) ));
  const body = Array.from({ length: wax }, (_, i) => (i === 2 && wax > 3 ? '.WWWWW' : '.WWWW.'));
  return ['......', '......', '......', '......', '..K...', ...body, 'KKKKKK', '.KKKK.'];
}

// ---- Cobblestone wall tile, generated once as an SVG data URI ----

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}

export function cobbleTile(): string {
  const W = 32, H = 24; // tile size in pixels
  const rand = rng(7);
  const stones = ['#3A3D49', '#434754', '#33363F', '#484C57', '#3B4840', '#393F4B', '#41455A', '#323C37'];
  const rects: string[] = [`<rect width="${W}" height="${H}" fill="#17141E"/>`];
  const rows = [0, 5, 11, 17];
  const heights = [5, 6, 6, 7];
  rows.forEach((y, ri) => {
    const h = heights[ri];
    let x = -Math.floor(rand() * 6);
    while (x < W) {
      const w = 5 + Math.floor(rand() * 5);
      const col = stones[Math.floor(rand() * stones.length)];
      for (const off of [0, -W, W]) {
        const sx = x + off;
        if (sx + w <= 0 || sx >= W) continue;
        // stone body (leaving a 1px mortar gap), lit top-left, shaded bottom-right
        rects.push(`<rect x="${sx + 1}" y="${y + 1}" width="${w - 1}" height="${h - 1}" fill="${col}"/>`);
        rects.push(`<rect x="${sx + 1}" y="${y + 1}" width="${w - 2}" height="1" fill="#ffffff" fill-opacity="0.10"/>`);
        rects.push(`<rect x="${sx + 1}" y="${y + h - 1}" width="${w - 1}" height="1" fill="#000000" fill-opacity="0.25"/>`);
        rects.push(`<rect x="${sx + w - 1}" y="${y + 1}" width="1" height="${h - 1}" fill="#000000" fill-opacity="0.18"/>`);
      }
      x += w;
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const COBBLE = cobbleTile();

// ---- Grandfather clock (13 x 46) ----

export const CLOCK_PAL: Palette = { K: INK, w: '#4A3226', W: '#6B4A35', d: '#2E1F18', g: '#C99A2E', f: '#EDE6D3', s: '#1B1626' };

export const CLOCK = [
  '...KKKKKKK...',
  '..KWWWWWWWK..',
  '.KWwwwwwwwWK.',
  'KWwwKKKKKwwWK',
  'KwwKfffffKwwK',
  'KwKfffffffKwK',
  'KwKfffffffKwK',
  'KwKfffffffKwK',
  'KwKfffffffKwK',
  'KwKfffffffKwK',
  'KwwKfffffKwwK',
  'KwwwKKKKKwwwK',
  'KgggggggggggK',
  '.KwwwwwwwwwK.',
  '.KwKKKKKKKwK.',
  ...Array(19).fill('.KwKsssssKwK.'),
  '.KwKKKKKKKwK.',
  '.KwwwwwwwwwK.',
  'KgggggggggggK',
  'KwwwwwwwwwwwK',
  'KwWWWWWWWWWwK',
  'KwWwwwwwwwWwK',
  'KwWwwwwwwwWwK',
  'KwWWWWWWWWWwK',
  'KwwwwwwwwwwwK',
  'KKKKKKKKKKKKK',
  '.Kd.......dK.',
  '.KK.......KK.',
];
