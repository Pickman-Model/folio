// UI, display and reading webfonts. Loaded asynchronously; system faces stay in the stack so offline use never blocks.

import { FONTS as BOOK_FONTS } from './textures.js';
import { pref, setPref, whenApp, watchDom, line, chips } from './fork-kit.js';

export const FONT_CDN = {
  puhui: 'https://cdn.jsdelivr.net/npm/shed-fonts@1.0.5/AlibabaPuHuiTi-3/AlibabaPuHuiTi-3-55-Regular/result.css',
  puhuiMed: 'https://cdn.jsdelivr.net/npm/shed-fonts@1.0.5/AlibabaPuHuiTi-3/AlibabaPuHuiTi-3-65-Medium/result.css',
  smiley: 'https://cdn.jsdelivr.net/npm/@chinese-fonts/dyh@3.0.0/dist/SmileySans-Oblique/result.css',
  ding: 'https://cdn.jsdelivr.net/npm/cn-fontsource-ding-talk-jin-bu-ti-regular@1.0.3/font.css',
};

const UI_KEY = 'folio.uiFont';
const DISPLAY_KEY = 'folio.displayFont';
const FALLBACK_UI = '"PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans SC", sans-serif';
const FALLBACK_DISPLAY = '"Folio Display", "Folio Serif", "Songti SC", "STSong", "SimSun", "Noto Serif SC", Georgia, serif';

const UI_FONTS = {
  puhui: {
    label: 'Alibaba PuHuiTi',
    family: '"Alibaba PuHuiTi 3.0 55 Regular", "Alibaba PuHuiTi 3.0", "AlibabaPuHuiTi"',
    css: [FONT_CDN.puhui, FONT_CDN.puhuiMed],
  },
  system: {
    label: 'System default',
    family: '-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI"',
    css: [],
  },
};

const DISPLAY_FONTS = {
  default: { label: 'Default', family: FALLBACK_DISPLAY, css: [] },
  smiley: { label: 'Smiley Sans', family: '"Smiley Sans Oblique", "Smiley Sans"', css: [FONT_CDN.smiley] },
  ding: { label: 'DingTalk JinBuTi', family: '"DingTalk JinBuTi"', css: [FONT_CDN.ding] },
  puhui: { label: 'Alibaba PuHuiTi', family: '"Alibaba PuHuiTi 3.0 55 Regular", "Alibaba PuHuiTi 3.0"', css: [FONT_CDN.puhui] },
};

const BOOK_SERIF = BOOK_FONTS.serif;
const BOOK_CAPS = BOOK_FONTS.caps;

export function loadFontCss(href, tag = 'fork') {
  return new Promise((resolve) => {
    if (!href) return resolve(false);
    // The Electron shell only allows its own stylesheets; keep the system fallbacks there.
    if (typeof location !== 'undefined' && location.protocol === 'app:') return resolve(false);
    if ([...document.querySelectorAll('link[data-fork-font]')].some((l) => l.href === href || l.getAttribute('href') === href)) return resolve(true);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.forkFont = tag;
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      resolve(ok);
    };
    link.onload = () => finish(true);
    link.onerror = () => finish(false);
    document.head.append(link);
    setTimeout(() => finish(false), 8000);
  });
}

function lang() {
  try {
    return localStorage.getItem('folio.lang') || 'zh-CN';
  } catch {
    return 'zh-CN';
  }
}

export function uiFont() {
  const v = pref(UI_KEY, '');
  if (UI_FONTS[v]) return v;
  return lang() === 'zh-CN' ? 'puhui' : 'system';
}

export function displayFont() {
  const v = pref(DISPLAY_KEY, 'default');
  return DISPLAY_FONTS[v] ? v : 'default';
}

function loadFaces(list) {
  for (const href of list) loadFontCss(href, 'display');
}

export function applyUiFont() {
  const spec = UI_FONTS[uiFont()];
  loadFaces(spec.css);
  const stack = `${spec.family}, ${FALLBACK_UI}`;
  document.documentElement.style.setProperty('--ui', stack);
  document.documentElement.dataset.uiFont = uiFont();
}

export function applyDisplayFont() {
  const spec = DISPLAY_FONTS[displayFont()];
  loadFaces(spec.css);
  const stack = `${spec.family}, ${FALLBACK_DISPLAY}`;
  window.folioTitleFaces = displayFont() === 'default' ? '' : stack;
  window.folioTitleScale = 0.64; // ~36% smaller than the original shelf heading
  if (displayFont() === 'default') {
    BOOK_FONTS.serif = BOOK_SERIF;
    BOOK_FONTS.caps = BOOK_CAPS;
  } else {
    BOOK_FONTS.serif = `${spec.family}, ${BOOK_SERIF}`;
    BOOK_FONTS.caps = `${spec.family}, ${BOOK_CAPS}`;
  }
  document.documentElement.dataset.displayFont = displayFont();
  const ready = spec.css.length
    ? Promise.all(spec.css.map((href) => loadFontCss(href, 'display'))).then(() => document.fonts && document.fonts.ready)
    : Promise.resolve();
  ready.then(() => refreshBookArt()).catch(() => refreshBookArt());
}

export function refreshBookArt() {
  const app = window.folio;
  if (!app || !app.shelf) return;
  try {
    if (app.shelf.all) {
      for (const e of app.shelf.all.values()) if (e.meta) app.shelf.refreshEntry(e.meta);
    }
    if (app.titles) {
      app.titles.most = -1;
      for (const t of app.titles.list) app.titles.drop(t);
      app.titles.layout();
      app.titles.p = -1;
    }
    app.invalidate && app.invalidate();
  } catch (err) {
    console.warn('refresh book art', err);
  }
}

function chipRow(id, label, options, current, onPick) {
  const box = chips(id, options, current);
  box.setAttribute('aria-label', label);
  const row = document.createElement('section');
  row.className = 'fork-font-block';
  const h = document.createElement('div');
  h.className = 'fork-font-label';
  h.textContent = label;
  row.append(h, box);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-value]');
    if (!b) return;
    for (const x of box.querySelectorAll('[data-value]')) x.setAttribute('aria-checked', String(x.dataset.value === b.dataset.value));
    onPick(b.dataset.value);
  });
  return row;
}

function inject() {
  const pane = document.querySelector('#panel-body [data-pane="app"]');
  if (!pane) return;
  if (!document.getElementById('st-ui-font-row')) {
    const row = chipRow(
      'st-ui-font',
      'Interface typeface',
      Object.entries(UI_FONTS).map(([k, v]) => [k, v.label]),
      uiFont(),
      (v) => {
        setPref(UI_KEY, v);
        applyUiFont();
      },
    );
    row.id = 'st-ui-font-row';
    const langRow = document.getElementById('st-lang-row');
    if (langRow) langRow.after(row);
    else pane.prepend(row);
  }
  if (!document.getElementById('st-display-font-row')) {
    const row = chipRow(
      'st-display-font',
      'Display / Title font',
      Object.entries(DISPLAY_FONTS).map(([k, v]) => [k, v.label]),
      displayFont(),
      (v) => {
        setPref(DISPLAY_KEY, v);
        applyDisplayFont();
      },
    );
    row.id = 'st-display-font-row';
    const after = document.getElementById('zh-settings-row') || document.getElementById('st-ui-font-row');
    if (after) after.after(row);
    else pane.prepend(row);
  }
}

export function bootForkFonts() {
  applyUiFont();
  applyDisplayFont();
  whenApp(() => {
    let panelOpen = null;
    watchDom(() => {
      inject();
      const panel = document.getElementById('panel');
      const open = !!(panel && !panel.hidden);
      if (panelOpen !== open && window.folio && window.folio.titles) {
        panelOpen = open;
        window.folio.titles.layout();
        window.folio.invalidate && window.folio.invalidate();
      }
      const display = document.getElementById('st-display-font-row');
      const zh = document.getElementById('zh-settings-row');
      if (display && zh && zh.nextElementSibling !== display) zh.after(display);
    });
  });
}
