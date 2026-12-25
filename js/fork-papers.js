// Extra Chinese and eye-care papers, plus language-aware preview swatches.

import { PAPER_ORDER, PAPER_TYPES, registerPaper } from './paper.js';
import { PaperMaps } from './papermaps.js';
import { whenApp, watchDom } from './fork-kit.js';

const ALIAS = {
  daolin: 'wove',
  xuan: 'antique',
  zhuzhi: 'laid',
  yangpi: 'parchment',
  inknight: 'news',
};

if (PAPER_TYPES.antique) PAPER_TYPES.antique.label = 'Antique paper';

const SWATCH = {
  wove: '#e9e8e4',
  bright: '#eff2f6',
  antique: '#ede4d3',
  laid: '#f1e7d3',
  bible: '#eff0f2',
  news: '#d8d7d3',
  coated: '#f0f2f5',
  daolin: '#f3ead6',
  xuan: '#f4efe4',
  zhuzhi: '#e6d3a8',
  yangpi: '#d4b888',
  inknight: '#4a453c',
};

registerPaper(
  'daolin',
  {
    label: 'Daolin paper',
    note: 'Warm ivory woodfree book paper, smooth and easy on the eye.',
    gsm: 80,
    range: [60, 110],
    bulk: 1.38,
    opacity: 0.95,
    E: 1.05,
    m: 1,
    tint: '#f3ead6',
    shade: 0.42,
    surface: 0.62,
    tooth: 0.2,
    cockle: 0.035,
    roughness: 0.84,
    sheen: 0.16,
    ink: [0.012, 0.5, 0.003, 0.022, 0.08, 0.5, 0.28],
    lignin: 0.32,
  },
  {
    sheet: { near: 12.4, far: 7.2, cloud: 0.52, slopeNear: 0.016, slopeFar: 0.0011, flecks: false },
    printed: { soak: [1.6, 0.02], gain: [0.0006, 0.22] },
    pile: 0.84,
  },
);

registerPaper(
  'xuan',
  {
    label: 'Xuan paper',
    note: 'Soft rice paper: light, fibrous, warm white, with a gentle tooth.',
    gsm: 32,
    range: [22, 50],
    bulk: 2.15,
    opacity: 0.84,
    E: 0.62,
    m: 0.4,
    tint: '#f4efe4',
    shade: 0.38,
    surface: 0.82,
    tooth: 0.48,
    cockle: 0.07,
    roughness: 0.91,
    sheen: 0.08,
    ink: [0.02, 0.7, 0.008, 0.034, 0.38, 0.92, 0.1],
    lignin: 0.4,
  },
  {
    sheet: { near: 58.2, far: 72.4, cloud: 0.82, slopeNear: 0.07, slopeFar: 0.011, flecks: true },
    printed: { soak: [4.2, 0.04], press: 0.004, gain: [0.0018, 0.8] },
    pile: 0.7,
  },
);

registerPaper(
  'zhuzhi',
  {
    label: 'Thread bamboo',
    note: 'Classic thread-bound bamboo paper: light tan, fine laid grain.',
    gsm: 40,
    range: [28, 62],
    bulk: 1.92,
    opacity: 0.88,
    E: 0.74,
    m: 0.5,
    tint: '#e6d3a8',
    shade: 0.68,
    surface: 0.78,
    tooth: 0.4,
    cockle: 0.055,
    roughness: 0.89,
    sheen: 0.11,
    ink: [0.016, 0.62, 0.006, 0.03, 0.28, 0.82, 0.12],
    lignin: 0.48,
    laid: 1,
  },
  {
    sheet: { near: 54.1, far: 70.2, cloud: 1.05, slopeNear: 0.062, slopeFar: 0.0088, flecks: true },
    printed: { soak: [3.4, 0.03], press: 0.004, gain: [0.0016, 0.7] },
    pile: 0.72,
  },
);

registerPaper(
  'yangpi',
  {
    label: 'Parchment paper',
    note: 'Heavier kraft-like parchment: richer tooth and a warm amber tint.',
    gsm: 150,
    range: [110, 220],
    bulk: 1.05,
    opacity: 0.96,
    E: 1.25,
    m: 1.7,
    tint: '#d4b888',
    shade: 0.78,
    surface: 0.8,
    tooth: 0.52,
    cockle: 0.12,
    roughness: 0.8,
    sheen: 0.12,
    ink: [0.018, 0.58, 0.004, 0.028, 0.16, 0.72, 0.2],
    lignin: 0.28,
    skin: true,
  },
  {
    sheet: { near: 8.47, far: 75.53, cloud: 0.658, slopeNear: 0.0116, slopeFar: 0.0127, flecks: false, mean: '#d4b888' },
    printed: { soak: [0, 0], gain: [0.0005, 0.3] },
    pile: 0.72,
  },
);

registerPaper(
  'inknight',
  {
    label: 'Ink night',
    note: 'Low-contrast warm charcoal paper for comfortable night reading.',
    gsm: 90,
    range: [70, 120],
    bulk: 1.55,
    opacity: 0.97,
    E: 1,
    m: 1.05,
    tint: '#4a453c',
    shade: 0.5,
    surface: 0.7,
    tooth: 0.28,
    cockle: 0.04,
    roughness: 0.88,
    sheen: 0.1,
    ink: [0.01, 0.4, 0.003, 0.02, 0.12, 0.5, 0.2],
    lignin: 0.35,
  },
  {
    sheet: { near: 28.4, far: 16.8, cloud: 0.9, slopeNear: 0.042, slopeFar: 0.0024, flecks: true },
    printed: { soak: [5, 0.1], gain: [0.0012, 0.5] },
    pile: 0.42,
  },
);

const origPicture = PaperMaps.prototype.picture;
PaperMaps.prototype.picture = function (type) {
  const alias = ALIAS[type];
  if (!alias) return origPicture.call(this, type);
  return origPicture.call(this, alias).then((img) => img);
};

function isZh() {
  return (document.documentElement.lang || '').toLowerCase().startsWith('zh');
}

function sampleLines() {
  return isZh() ? ['清风徐来，', '水波不兴。', '诵明月之诗'] : ['occasion,', 'equally in', 'and just,'];
}

function paintSwatch(el, type) {
  const pic = el.querySelector('.pic');
  if (!pic) return;
  const tint = SWATCH[type] || (PAPER_TYPES[type] && PAPER_TYPES[type].tint) || '#e9e8e4';
  const dark = type === 'inknight';
  const c = document.createElement('canvas');
  c.width = 168;
  c.height = 150;
  const x = c.getContext('2d');
  x.fillStyle = tint;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = dark ? 'rgba(232,224,210,0.18)' : 'rgba(80,60,30,0.06)';
  for (let i = 0; i < 80; i++) x.fillRect((i * 37) % 168, (i * 53) % 150, 1.2, 8);
  x.fillStyle = dark ? '#e8e0d2' : '#3a342c';
  x.font = isZh() ? '15px "Alibaba PuHuiTi 3.0 55 Regular", "Songti SC", serif' : '15px Georgia, serif';
  sampleLines().forEach((line, i) => x.fillText(line, 12, 38 + i * 28));
  pic.style.backgroundImage = `url(${c.toDataURL('image/png')})`;
  pic.style.backgroundSize = 'cover';
  pic.style.backgroundPosition = 'center';
  pic.dataset.forkSwatch = type + (isZh() ? ':zh' : ':en');
}

function restylePapers() {
  for (const host of document.querySelectorAll('.papers')) {
    for (const btn of host.querySelectorAll('[data-ptype]')) {
      const type = btn.dataset.ptype;
      const pic = btn.querySelector('.pic');
      if (!pic) continue;
      const key = type + (isZh() ? ':zh' : ':en');
      const custom = !['wove', 'bright', 'antique', 'laid', 'bible', 'news', 'coated'].includes(type);
      if (!custom && !isZh()) {
        if (pic.dataset.forkSwatch) {
          pic.dataset.forkSwatch = '';
        }
        continue;
      }
      if (pic.dataset.forkSwatch === key) continue;
      paintSwatch(btn, type);
    }
  }
}

export function bootForkPapers() {
  void PAPER_ORDER;
  whenApp(() => watchDom(restylePapers));
}
