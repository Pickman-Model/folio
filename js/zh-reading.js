// Chinese reading: fonts, line spacing, copy cleanup, and search normalisation.
// Text books are typeset PDFs, so font/lead changes re-set the open text book.

import { BookText } from './text.js';
import { Reader } from './reader.js';
import { pref, setPref, t, toast, whenApp, watchDom, line, chips, seg } from './fork-kit.js';
import { FONT_CDN, loadFontCss } from './fork-fonts.js';
import { keepChoice, newChoice } from './textbook.js';
import { fill } from './ui-common.js';

const FONT_KEY = 'folio.zhFont';
const LEAD_KEY = 'folio.zhLead';
const PARAGRAPH_KEY='folio.zhParagraph';
const HAN = /[\u3000-\u303f\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;

const FONTS = {
  system: {
    label: 'System default',
    local: ['PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', 'Source Han Sans SC', 'Songti SC', 'SimSun'],
    cdn: null,
    style: null,
  },
  serif: {
    label: 'Source Han Serif',
    local: ['Source Han Serif SC', 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun'],
    cdn: 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;600&display=swap',
    family: 'Noto Serif SC',
    style: 'shanghai',
  },
  sans: {
    label: 'Source Han Sans',
    local: ['Source Han Sans SC', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei'],
    cdn: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;600&display=swap',
    family: 'Noto Sans SC',
    style: 'modern',
  },
  kai: {
    label: 'LXGW WenKai',
    local: ['LXGW WenKai', 'Kaiti SC', 'STKaiti', 'KaiTi'],
    cdn: 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/style.css',
    family: 'LXGW WenKai',
    style: 'song',
  },
  puhui: {
    label: 'Alibaba PuHuiTi',
    local: ['Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 3.0 55 Regular', 'AlibabaPuHuiTi', 'PingFang SC', 'Microsoft YaHei'],
    cdn: FONT_CDN.puhui,
    family: 'Alibaba PuHuiTi 3.0 55 Regular',
    style: 'modern',
  },
};

const LEAD_STEPS = [0.9, 1, 1.12, 1.26];
const leadLabel = (step) => `${LEAD_STEPS[Math.min(3, Math.max(0, step))].toFixed(2)}×`;

const FULLWIDTH = {
  '，': ',',
  '。': '.',
  '、': ',',
  '；': ';',
  '：': ':',
  '！': '!',
  '？': '?',
  '（': '(',
  '）': ')',
  '【': '[',
  '】': ']',
  '「': '"',
  '」': '"',
  '『': '"',
  '』': '"',
  '《': '<',
  '》': '>',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '—': '-',
  '–': '-',
  '．': '.',
  '／': '/',
};

export function zhFont() {
  const v = pref(FONT_KEY, 'system');
  return FONTS[v] ? v : 'system';
}

export function zhLead() {
  const n = Number(pref(LEAD_KEY, '1'));
  return Number.isFinite(n) ? Math.min(3, Math.max(0, n)) : 1;
}

function localAvailable(name) {
  try {
    return document.fonts && document.fonts.check(`16px "${name}"`);
  } catch {
    return false;
  }
}

function loadCss(href) {
  return loadFontCss(href, 'zh-read');
}

export async function applyZhFont() {
  const spec = FONTS[zhFont()];
  const stack = [];
  for (const name of spec.local) {
    if (localAvailable(name) || spec.local.indexOf(name) === spec.local.length - 1) stack.push(`"${name}"`);
  }
  if (spec.cdn && spec.family && !spec.local.some(localAvailable)) {
    const ok = await loadCss(spec.cdn);
    if (ok) stack.unshift(`"${spec.family}"`);
  }
  const fallback = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';
  document.documentElement.style.setProperty('--zh-read', `${stack.join(', ')}, ${fallback}`);
  document.documentElement.dataset.zhFont = zhFont();
}

export function tidyChineseCopy(text) {
  const s = String(text || '');
  if (!s) return s;
  const han = (s.match(new RegExp(CJK, 'g')) || []).length;
  if (han < 2 || han < s.replace(/\s/g, '').length * 0.25) return s;
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ' || c === '\u00a0' || c === '\u3000') {
      const prev = out[out.length - 1] || '';
      let j = i + 1;
      while (j < s.length && /[ \u00a0\u3000]/.test(s[j])) j++;
      const next = s[j] || '';
      const prevHan = HAN.test(prev);
      const nextHan = HAN.test(next);
      const prevLat = /[A-Za-z0-9]/.test(prev);
      const nextLat = /[A-Za-z0-9]/.test(next);
      if (prevHan && nextHan) {
        i = j - 1;
        continue;
      }
      if ((prevHan && nextLat) || (prevLat && nextHan) || (prevLat && nextLat)) {
        if (out[out.length - 1] !== ' ') out += ' ';
        i = j - 1;
        continue;
      }
      i = j - 1;
      continue;
    }
    out += c;
  }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function foldZh(s) {
  let out = '';
  const raw = String(s || '').normalize('NFKC');
  for (const c of raw) {
    const x = FULLWIDTH[c] || c;
    if (/\s/.test(x)) continue;
    out += x.toLowerCase();
  }
  return out;
}

function wrapSearch() {
  const orig = BookText.prototype.find;
  BookText.prototype.find = function (q, most = 2000) {
    const query = String(q || '');
    const zh = HAN.test(query) || /[，。、；：！？]/.test(query);
    if (!zh) return orig.call(this, q, most);
    const needle = foldZh(query);
    const out = [];
    if (!needle || !this.pages) return out;
    for (let n = 1; n <= this.done && out.length < most; n++) {
      const s = this.pages[n - 1];
      if (s == null) continue;
      const map = [];
      let folded = '';
      for (let i = 0; i < s.length; ) {
        const cp = String.fromCodePoint(s.codePointAt(i));
        const piece = foldZh(cp);
        for (let k = 0; k < piece.length; k++) map.push(i);
        folded += piece;
        i += cp.length;
      }
      for (let i = folded.indexOf(needle); i >= 0 && out.length < most; i = folded.indexOf(needle, i + needle.length)) {
        const a = map[i];
        const last = map[i + needle.length - 1];
        let b = last + String.fromCodePoint(s.codePointAt(last)).length;
        out.push({ n, a, b });
      }
    }
    return out;
  };
}

function wrapCopy() {
  const picked = Reader.prototype.pickedText;
  Reader.prototype.pickedText = function () {
    return tidyChineseCopy(picked.call(this));
  };
}

async function applyToOpenTextBook() {
  const app = window.folio;
  const meta = app && ((app.reader.isOpen && app.reader.meta) || app.currentMeta && app.currentMeta());
  if (!meta || !meta.text) return;
  const spec = FONTS[zhFont()];
  const choice = { ...(meta.text.choice || {}), lead: zhLead(),zhParagraph:pref(PARAGRAPH_KEY,'indent') };
  if (spec.style) choice.style = spec.style;
  try {
    toast('Setting the book again…', 8000);
    await app.resetText(meta.id, choice);
    toast('Type updated', 1600);
  } catch (err) {
    toast(err.message || 'Could not change the type', 5000);
    console.warn(err);
  }
}

function fontControls(id = 'zh-font') {
  const wrap = document.createElement('section');
  wrap.id = 'zh-type-row';
  const current = zhFont();
  const fonts = chips(
    id,
    Object.entries(FONTS).map(([k, v]) => [k, v.label]),
    current,
  );
  fonts.setAttribute('aria-label', 'Chinese typeface');
  const lead = document.createElement('input');
  lead.type = 'range';
  lead.id = id === 'zh-font' ? 'zh-lead' : 'zh-lead-settings';
  lead.min = '0';
  lead.max = '3';
  lead.step = '1';
  lead.value = String(zhLead());
  lead.setAttribute('aria-label', 'Chinese line spacing');
  fill(lead);
  const leadValue = document.createElement('span');
  leadValue.className = 'zh-lead-value';
  leadValue.textContent = leadLabel(zhLead());
  const leadRow = line('Chinese line spacing', leadValue);
  leadRow.classList.add('zh-lead-head');
  const leadBlock = document.createElement('div');
  leadBlock.className = 'zh-lead-block';
  leadBlock.append(leadRow, lead);
  const para = seg(
    id === 'zh-font' ? 'zh-para' : 'zh-para-settings',
    [
      ['indent', 'First-line indent'],
      ['spaced', 'Paragraph spacing'],
      ['compact', 'Compact'],
    ],
    pref(PARAGRAPH_KEY, 'indent'),
  );
  para.setAttribute('aria-label', 'Paragraph style');
  const paraBlock = document.createElement('div');
  paraBlock.className = 'zh-para-block';
  const paraLabel = document.createElement('div');
  paraLabel.className = 'fork-font-label';
  paraLabel.textContent = 'Paragraph style';
  paraBlock.append(paraLabel, para);
  para.addEventListener('click', (e) => {
    const b = e.target.closest('[data-value]');
    if (!b) return;
    setPref(PARAGRAPH_KEY, b.dataset.value);
    for (const x of para.querySelectorAll('[data-value]')) x.setAttribute('aria-checked', String(x.dataset.value === b.dataset.value));
    keepChoice({ ...newChoice(), zhParagraph: b.dataset.value });
    applyToOpenTextBook();
  });
  wrap.append(line('Chinese typeface', fonts), leadBlock, paraBlock);
  fonts.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-value]');
    if (!b) return;
    setPref(FONT_KEY, b.dataset.value);
    for (const x of fonts.querySelectorAll('[data-value]')) x.setAttribute('aria-checked', String(x.dataset.value === b.dataset.value));
    await applyZhFont();
    const meta = window.folio && window.folio.reader.isOpen ? window.folio.reader.meta : window.folio && window.folio.currentMeta && window.folio.currentMeta();
    if (meta && meta.text) applyToOpenTextBook();
  });
  const syncLead = () => {
    fill(lead);
    leadValue.textContent = leadLabel(Number(lead.value));
  };
  lead.addEventListener('input', syncLead);
  lead.addEventListener('change', () => {
    syncLead();
    setPref(LEAD_KEY, lead.value);
    const meta = window.folio && window.folio.reader.isOpen ? window.folio.reader.meta : window.folio && window.folio.currentMeta && window.folio.currentMeta();
    if (meta && meta.text) applyToOpenTextBook();
  });
  return wrap;
}

function injectUi() {
  const typePane = document.querySelector('#panel-body [data-pane="now"]');
  if (typePane && !document.getElementById('zh-type-row')) typePane.append(fontControls());
  const settings = document.querySelector('#panel-body [data-pane="app"]');
  if (settings && !document.getElementById('zh-settings-row')) {
    const box = fontControls('zh-font-settings');
    box.id = 'zh-settings-row';
    const lang = document.getElementById('st-lang-row');
    if (lang) lang.after(box);
    else settings.prepend(box);
  }
}

export function bootZhReading() {
  wrapSearch();
  wrapCopy();
  applyZhFont();
  whenApp(() => {
    watchDom(injectUi);
  });
}
