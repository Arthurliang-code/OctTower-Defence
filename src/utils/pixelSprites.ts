// Authentic 16-bit JRPG pixel-art sprite matrices rendered to cached offscreen canvases.
// Each character is 12x14 or 16x16 pixels with distinct silhouettes, cloaks, headgear, and weapons.

type Palette = Record<string, string>;

interface SpriteBlueprint {
  grid: string[];
  palette: Palette;
}

const HERO_BLUEPRINTS: Record<string, SpriteBlueprint> = {
  warrior: {
    palette: {
      '.': '',
      K: '#12131a', // dark outline
      H: '#4a3022', // hair
      S: '#f1c29b', // skin
      R: '#b92c2c', // crimson cape
      r: '#7f1d1d', // dark cape
      A: '#94a3b8', // steel armor
      a: '#cbd5e1', // highlight steel
      G: '#e5b95c', // gold trim
      B: '#e2e8f0', // sword blade
    },
    grid: [
      '....KKKK....',
      '...KHHHHK..B',
      '..KHHHHHHKB.',
      '..KHSSSSKBB.',
      '..KSSSSSKB..',
      '.KRKGGGGKG..',
      'KRRKAAAAK...',
      'KRRKaAAaK...',
      'KrRKAGGAk...',
      'KrRKAAAAK...',
      '.K.KAAKAK...',
      '...KAAKAK...',
      '...KGGKGG...',
      '...KKKKKK...',
    ],
  },
  scholar: {
    palette: {
      '.': '',
      K: '#10121c',
      N: '#1e3a6d', // navy hood/robe
      n: '#14264a',
      G: '#e5b95c', // gold trim
      S: '#f1c29b', // face
      W: '#e2e8f0', // white beard
      F: '#fb923c', // fire spark
      I: '#38bdf8', // ice spark
      T: '#7c4a26', // tome
    },
    grid: [
      '....KKKK....',
      '...KNNNNK.F.',
      '..KNNGNNK.I.',
      '..KNSSSSK...',
      '..KNWWWWK...',
      '.KNNNWWNNK..',
      '.KNNGGGNNKT.',
      '.KNNNNNNKTTK',
      '.KnnNGNnnKTK',
      '.KnnNNNNnK..',
      '.KnnNNNNnK..',
      '..KKGKKGK...',
      '...K..K.....',
      '..KK..KK....',
    ],
  },
  hunter: {
    palette: {
      '.': '',
      K: '#111612',
      H: '#6b4226', // brown hair
      S: '#f1c29b',
      E: '#2f7a42', // forest tunic
      e: '#1d4d2a',
      L: '#8c5a32', // leather/bow
      A: '#7dd3fc', // glowing arrow tip
      G: '#d9b566',
    },
    grid: [
      '....KKKK....',
      '...KHHHHK.L.',
      '..KHEEEHK..L',
      '..KHSSSSK..L',
      '..KSSSSSK.AL',
      '.KEEEEEEK..L',
      'KEeEGGGeKL.L',
      'KEeEEEEeK..L',
      '.KeELLLeK.L.',
      '..KEEEEEk...',
      '..KeEKKeK...',
      '..KLLKKLK...',
      '..KLLKKLK...',
      '..KKKKKKK...',
    ],
  },
  cleric: {
    palette: {
      '.': '',
      K: '#17151c',
      Y: '#f6d57a', // blonde hair / gold
      W: '#f8fafc', // ivory robe
      w: '#cbd5e1',
      S: '#f7d1b4',
      G: '#e5b95c', // lantern gold
      L: '#fef08a', // lantern glow
      R: '#dc2626', // ruby clasp
    },
    grid: [
      '...KKKKKK.G.',
      '..KYYYYYYGLG',
      '..KYWWWWYGLG',
      '..KWSSSSWKG.',
      '..KWSRRSWKG.',
      '.KWWWGWWWKG.',
      '.KWWWGWWWKG.',
      '.KwwWGWwwKG.',
      '.KWWWWWWWKG.',
      '.KwwWGWwwKG.',
      '.KWWWWWWWKG.',
      '..KGGGGGGK..',
      '...K..K.....',
      '..KK..KK....',
    ],
  },
  thief: {
    palette: {
      '.': '',
      K: '#0f1018',
      H: '#cbd5e1', // silver hair
      S: '#f1c29b',
      P: '#5b3c88', // violet scarf
      D: '#2a2d3d', // dark tunic
      d: '#1b1d28',
      B: '#e2e8f0', // twin daggers
      G: '#c084fc',
    },
    grid: [
      '....KKKK....',
      '...KHHHHK...',
      '..KHHHHHHK..',
      '..KHSSSSK...',
      '..KPPPPPPK..',
      '.KPPDDDDPKB.',
      'BKDDDDDDKBB.',
      '.KddDGGdK...',
      '..KDDDDDK...',
      '..KdDKKdK...',
      '..KdDKKdK...',
      '..KDDKKDK...',
      '..K..KK.K...',
      '.KK.....KK..',
    ],
  },
  apothecary: {
    palette: {
      '.': '',
      K: '#10181a',
      H: '#eab308', // golden hair
      S: '#f1c29b',
      T: '#1d7a78', // teal tunic
      t: '#134e4a',
      W: '#e2e8f0', // satchel/apron
      I: '#38bdf8', // potion glow
      P: '#4ade80', // herb
    },
    grid: [
      '....KKKK....',
      '...KHHHHK...',
      '..KHHHHHHK..',
      '..KHSSSSK...',
      '..KSSSSSK.I.',
      '.KTTTTTTKIIK',
      '.KTTWWTTKIPK',
      '.KttWWttKIIK',
      '.KTTTTTTK.K.',
      '..KTTTTK....',
      '..KtTKKtK...',
      '..KTTKKTK...',
      '..KWWKKWK...',
      '..KKKKKKK...',
    ],
  },
  dancer: {
    palette: {
      '.': '',
      K: '#180f18',
      H: '#271722', // dark flowing hair
      S: '#f2c4a2',
      M: '#be185d', // crimson-rose silk
      m: '#831843',
      G: '#f5d27a', // gold jewelry
      P: '#f472b6', // pink ribbon
    },
    grid: [
      '....KKKK....',
      '...KHHHHK.P.',
      '..KHHGHHKPP.',
      '..KHSSSSK.P.',
      '.KHHSSSSKP..',
      '.KHKGGGGK...',
      '..KMMMMMK...',
      '..KMGGGMK...',
      '.KMMmMmMMK..',
      '.KMmMMMmMK..',
      '..KmMKKmK...',
      '...KSKKSK...',
      '...KGKKGK...',
      '...KKKKKK...',
    ],
  },
  merchant: {
    palette: {
      '.': '',
      K: '#171410',
      C: '#d97706', // merchant hat/coat
      c: '#92400e',
      S: '#f6cba9',
      W: '#fef3c7', // feather / shirt
      G: '#facc15', // gold coin / lightning
      B: '#2563eb', // blue kerchief
    },
    grid: [
      '...KKKKKK...',
      '..KCCCCCCKW.',
      '.KCCCCCCCCK.',
      '..KHSSSSK...',
      '..KBBBBBKG..',
      '.KCCWWWWCKG.',
      '.KCCWGGWCKG.',
      '.KccCCCCcK..',
      '.KCCCCCCCK..',
      '..KccKKcK...',
      '..KCCKKCK...',
      '..KccKKcK...',
      '..KKKKKKK...',
      '............',
    ],
  },
  starseer: {
    palette: {
      '.': '',
      K: '#0e1022',
      H: '#e0e7ff', // starlight hair
      S: '#f5d5be',
      B: '#1d2d6b', // astral mantle
      b: '#111a44',
      G: '#f5d27a', // celestial gold
      C: '#7dd3fc', // starlight crystal
    },
    grid: [
      '...KKGGKK.C.',
      '..KHHHHHHKC.',
      '..KHSSSSKCG.',
      '..KHSSSSK.G.',
      '.KBBGGBBBKG.',
      'KBBBCCBBBKG.',
      'KBbBGGbBBKG.',
      '.KBBBBBBBKG.',
      '.KbbGGBbbKG.',
      '.KBBBBBBBK..',
      '.KbbGGBbbK..',
      '..KGGGGGGK..',
      '...K..K.....',
      '..KK..KK....',
    ],
  },
  runelord: {
    palette: {
      '.': '',
      K: '#110f16',
      A: '#334155', // dark rune armor
      a: '#64748b',
      F: '#f97316', // flame rune
      L: '#fde047', // lightning rune
      R: '#991b1b', // royal cape
      G: '#e5b95c',
    },
    grid: [
      '...KKKKKK.F.',
      '..KAAFFAAKL.',
      '..KAAAAAAKFL',
      '..KAGLLGAKL.',
      '.KRKAAAAKF..',
      'KRRKaFFaK...',
      'KRRKAGGAk...',
      'KRRKAAAAK...',
      '.KRKaLLaK...',
      '..KAAKKAK...',
      '..KAAKKAK...',
      '..KGGKKGK...',
      '..KKKKKKK...',
      '............',
    ],
  },
};

const ENEMY_BLUEPRINTS: Record<string, SpriteBlueprint> = {
  goblin: {
    palette: {
      '.': '',
      K: '#121610',
      G: '#5ea342',
      g: '#3b6e28',
      R: '#ef4444',
      L: '#784a28',
      W: '#cbd5e1',
    },
    grid: [
      '............',
      '..K..KK..K..',
      '.KGGKGGKGGK.',
      '..KGGGGGGK..',
      '..KGRGGRGK..',
      '...KggggK.W.',
      '..KLLLLLLKW.',
      '.KLLgLLgLK..',
      '..KLLLLLK...',
      '..KgGKKgK...',
      '..KLLKKLK...',
      '..KKKKKKK...',
    ],
  },
  wolf: {
    palette: {
      '.': '',
      K: '#10131a',
      F: '#64748b',
      f: '#334155',
      W: '#e2e8f0',
      R: '#fbbf24',
    },
    grid: [
      '............',
      '............',
      '..KK....K...',
      '.KFFK..KFK..',
      'KFFFFKKFFFK.',
      'KFRFFFFFFFK.',
      'KWWFFFFFFfK.',
      '.KKffffffFK.',
      '..KffKKffK..',
      '..KFK..KFK..',
      '..KK....KK..',
      '............',
    ],
  },
  knight: {
    palette: {
      '.': '',
      K: '#111318',
      A: '#64748b',
      a: '#94a3b8',
      R: '#dc2626',
      G: '#d97706',
      D: '#1e293b',
    },
    grid: [
      '....KKKK....',
      '...KRRRRK...',
      '..KAAAAAAK..',
      '..KADDDDAK..',
      '..KADRRDAK..',
      '.KGGAAAAAGK.',
      'KGAAaAAaAAGK',
      'KGAAAGGAAAGK',
      '.KGGAAAAAGK.',
      '..KAAKKAAK..',
      '..KAAKKAAK..',
      '..KKKKKKK...',
    ],
  },
  frost_mage: {
    palette: {
      '.': '',
      K: '#0c1524',
      B: '#0284c7',
      b: '#0c4a6e',
      I: '#bae6fd',
      C: '#38bdf8',
    },
    grid: [
      '....KKKK....',
      '...KBBBBK...',
      '..KBIBBBBK..',
      '..KBKKKBBK.C',
      '..KBICIBBKIC',
      '.KBBBBBBBBK.',
      '.KBbBIIBbBK.',
      '.KBBBBBBBBK.',
      '.KbbBBBBbbK.',
      '..KBbKKbBK..',
      '..KIIKKIIK..',
      '..KKKKKKKK..',
    ],
  },
  golem: {
    palette: {
      '.': '',
      K: '#0d141c',
      S: '#475569',
      s: '#334155',
      C: '#38bdf8',
      L: '#94a3b8',
    },
    grid: [
      '..KKKKKKKK..',
      '.KLLLLLLLLK.',
      'KLLSSSSSSLLK',
      'KLSKCCCKCSLK',
      'KLSSSSSSSSSK',
      'KSSsCCCsSSSK',
      'KSSsCCCsSSSK',
      'KssssssssssK',
      '.KSSS..SSSK.',
      '.KSSK..KSSK.',
      '.KssK..KssK.',
      '.KKKK..KKKK.',
    ],
  },
  wyrm: {
    palette: {
      '.': '',
      K: '#1c120c',
      O: '#d97706',
      o: '#92400e',
      Y: '#fde047',
      R: '#ef4444',
    },
    grid: [
      '.....KK.....',
      '....KYYK....',
      '...KOOOOOK..',
      '..KORKOOOK..',
      '.KOOOOOOooK.',
      'KOOYYOOOooOK',
      'KoOOOOOOoooK',
      '.KooOOooOOK.',
      '..KKooKKooK.',
      '..KYK..KYK..',
      '..KK....KK..',
      '............',
    ],
  },
  shadow_assassin: {
    palette: {
      '.': '',
      K: '#090910',
      P: '#581c87',
      p: '#3b0764',
      E: '#f43f5e',
      B: '#cbd5e1',
    },
    grid: [
      '....KKKK....',
      '...KPPPPK...',
      '..KPKEKEPK..',
      '..KPPPPPPK..',
      '.KppPPPPppK.',
      'BKppPPPPppKB',
      '.KPPPPPPPPK.',
      '..KppKKppK..',
      '..KpPKKpPK..',
      '..KPPKKPPK..',
      '..KK....KK..',
      '............',
    ],
  },
  boss_overlord: {
    palette: {
      '.': '',
      K: '#0a080e',
      G: '#f59e0b',
      R: '#991b1b',
      r: '#dc2626',
      D: '#1e1b2e',
      P: '#7e22ce',
      E: '#fde047',
    },
    grid: [
      '.K..KGGK..K.',
      'KGKKGGGGKKGK',
      '.KDDDDDDDDK.',
      '.KDKEKKEKDK.',
      'KRRDDDDDDRRK',
      'KRrDPGGPDrRK',
      'KRrDPGGPDrRK',
      'KRRDDDDDDRRK',
      '.KRDDPPDDRK.',
      '..KDDKKDDK..',
      '..KGGKKGGK..',
      '..KKKKKKKK..',
    ],
  },
};

const spriteCache = new Map<string, HTMLCanvasElement>();

function renderBlueprint(bp: SpriteBlueprint, scale = 4, flipX = false): HTMLCanvasElement {
  const rows = bp.grid.length;
  const cols = bp.grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let y = 0; y < rows; y++) {
    const row = bp.grid[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      const color = bp.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawX = flipX ? cols - 1 - x : x;
      ctx.fillRect(drawX * scale, y * scale, scale, scale);
    }
  }
  return canvas;
}

export function getHeroSpriteCanvas(heroId: string, scale = 4, flipX = false): HTMLCanvasElement {
  const key = `hero_${heroId}_${scale}_${flipX ? 'L' : 'R'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const bp = HERO_BLUEPRINTS[heroId] || HERO_BLUEPRINTS.warrior;
  const canvas = renderBlueprint(bp, scale, flipX);
  spriteCache.set(key, canvas);
  return canvas;
}

export function getEnemySpriteCanvas(spriteId: string, scale = 3, flipX = false): HTMLCanvasElement {
  const key = `enemy_${spriteId}_${scale}_${flipX ? 'L' : 'R'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const bp = ENEMY_BLUEPRINTS[spriteId] || ENEMY_BLUEPRINTS.goblin;
  const canvas = renderBlueprint(bp, scale, flipX);
  spriteCache.set(key, canvas);
  return canvas;
}

export function getHeroSpriteDataUrl(heroId: string, scale = 6): string {
  const canvas = getHeroSpriteCanvas(heroId, scale, false);
  return canvas.toDataURL();
}

const RELIC_BLUEPRINTS: Record<string, SpriteBlueprint> = {
  lantern: {
    palette: {
      '.': '',
      K: '#12100d',
      G: '#d99f42',
      g: '#8f6020',
      L: '#fef08a',
      W: '#fffbeb',
      F: '#f59e0b',
    },
    grid: [
      '....KKKK....',
      '...KGGGGK...',
      '....KggK....',
      '..KKGGGGKK..',
      '.KGKLLLLKGK.',
      '.KGKLWWLKGK.',
      '.KGKLFFLKGK.',
      '.KGKLLLLKGK.',
      '.KGGGGGGGGK.',
      '..KggggggK..',
      '...KGGGGK...',
      '....KKKK....',
    ],
  },
  feather: {
    palette: {
      '.': '',
      K: '#0e1718',
      W: '#ecfeff',
      C: '#67e8f9',
      E: '#34d399',
      e: '#059669',
      G: '#f5d27a',
    },
    grid: [
      '.......KKK..',
      '.....KKWWWK.',
      '....KWWCCWK.',
      '...KWCCCEWK.',
      '..KWCCEEeK..',
      '..KCCEEeK...',
      '.KCEEEeK....',
      '.KEEEeK.....',
      '.KGeeK......',
      '..KGK.......',
      '.KGK........',
      '.KK.........',
    ],
  },
  amulet: {
    palette: {
      '.': '',
      K: '#12101a',
      G: '#e5b95c',
      g: '#9a7128',
      B: '#38bdf8',
      b: '#0369a1',
      W: '#e0f2fe',
    },
    grid: [
      '...KKKKKK...',
      '..KGGKKGGK..',
      '..KGK..KGK..',
      '...KKGGKK...',
      '..KGGGGGGK..',
      '.KGKBBBBKGK.',
      '.KGKBWWBKGK.',
      '.KGKBbbBKGK.',
      '..KGGbbGGK..',
      '...KGGGGK...',
      '....KggK....',
      '.....KK.....',
    ],
  },
  crest: {
    palette: {
      '.': '',
      K: '#110f1b',
      G: '#f5d27a',
      g: '#b47f28',
      P: '#c084fc',
      B: '#7dd3fc',
      W: '#fffbeb',
    },
    grid: [
      '.....KK.....',
      '....KGGK....',
      '..KKGWWGKK..',
      '.KGGPWWPGGK.',
      '.KGPBWWBPGK.',
      'KGGWWWWWGGGK',
      '.KGPBWWBPGK.',
      '.KGGPWWPGGK.',
      '..KKGggGKK..',
      '....KggK....',
      '....KGGK....',
      '.....KK.....',
    ],
  },
  sword: {
    palette: {
      '.': '',
      K: '#12131a',
      B: '#e2e8f0',
      b: '#94a3b8',
      G: '#e5b95c',
      H: '#78350f',
    },
    grid: [
      '.........KK.',
      '........KBK.',
      '.......KBBK.',
      '......KBBbK.',
      '.....KBBbK..',
      '....KBBbK...',
      '..KKBBbK....',
      '..KGGGK.....',
      '...KHGK.....',
      '..KHK.K.....',
      '.KGK........',
      '.KK.........',
    ],
  },
};

export function getRelicSpriteDataUrl(iconKey: string, scale = 7): string {
  const key = `relic_${iconKey}_${scale}`;
  const cached = spriteCache.get(key);
  if (cached) return cached.toDataURL();
  const bp = RELIC_BLUEPRINTS[iconKey] || RELIC_BLUEPRINTS.sword;
  const canvas = renderBlueprint(bp, scale, false);
  spriteCache.set(key, canvas);
  return canvas.toDataURL();
}

