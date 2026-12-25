// Flat reading view (0°): the open book lies square to the camera, with no −22° tilt.
// Kept in its own module so upstream reader files only need a live READ_PITCH binding.

import * as THREE from 'three';
import { DEG, READ_TILT, setReadPitch } from './reader-common.js';
import { roomLight } from './roomlight.js';

const KEY = 'folio.flat';
const _axis = new THREE.Vector3(1, 0, 0);

function prefOn() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function save(on) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* private mode */
  }
}

function paintKey() {
  const pitch = prefOn() ? 0 : READ_TILT;
  roomLight.keyDir.value.set(-0.6, 0.42, 0.72).normalize().applyAxisAngle(_axis, pitch);
}

export function isFlat() {
  return prefOn();
}

export function applyPitchFromPref() {
  setReadPitch(prefOn() ? 0 : READ_TILT);
  paintKey();
}

function refit() {
  const app = window.folio;
  if (!app) return;
  applyPitchFromPref();
  const r = app.reader;
  if (r) {
    r.fitCache = null;
    r.localBox = null;
    if (r.isOpen) {
      r.lightStale = true;
      r.resize();
    }
  }
  app.invalidate();
}

export function setFlat(on) {
  save(!!on);
  refit();
  syncUi();
  const app = window.folio;
  if (app && app.ui) app.ui.toast(on ? (window.folioT ? window.folioT('Flat view on') : 'Flat view on') : window.folioT ? window.folioT('Flat view off') : 'Flat view off', 1400);
}

export function toggleFlat() {
  setFlat(!prefOn());
}

function switchBtn(id) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'switch';
  b.id = id;
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-checked', String(prefOn()));
  b.setAttribute('aria-label', 'Flat view');
  b.title = 'Flat view';
  b.addEventListener('click', () => toggleFlat());
  return b;
}

function line(label, control) {
  const row = document.createElement('div');
  row.className = 'line';
  const span = document.createElement('span');
  span.textContent = label;
  row.append(span, control);
  return row;
}

function ensureLightRow() {
  const pop = document.getElementById('light-pop');
  if (!pop || document.getElementById('lp-flat')) return;
  const row = line('Flat view', switchBtn('lp-flat'));
  row.id = 'lp-flat-row';
  const page = document.getElementById('lp-page');
  if (page) page.after(row);
  else pop.append(row);
}

function ensureSettingsRows() {
  const pane = document.querySelector('#panel-body [data-pane="app"]');
  if (!pane || document.getElementById('st-flat-row')) return;
  const flat = line('Flat view', switchBtn('st-flat'));
  flat.id = 'st-flat-row';
  const lang = document.createElement('section');
  lang.id = 'st-lang-row';
  lang.innerHTML = `<div class="line"><span>Language</span><div class="seg" id="st-lang" role="radiogroup" aria-label="Language"><button type="button" role="radio" data-lang="zh-CN">简体中文</button><button type="button" role="radio" data-lang="en">English</button></div></div>`;
  pane.prepend(flat);
  pane.prepend(lang);
  lang.querySelector('#st-lang').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (!b) return;
    try {
      localStorage.setItem('folio.lang', b.dataset.lang);
    } catch {
      /* ignore */
    }
    location.reload();
  });
  syncLang();
}

function syncLang() {
  const box = document.getElementById('st-lang');
  if (!box) return;
  let lang = 'zh-CN';
  try {
    lang = localStorage.getItem('folio.lang') || 'zh-CN';
  } catch {
    /* ignore */
  }
  for (const b of box.querySelectorAll('[data-lang]')) b.setAttribute('aria-checked', String(b.dataset.lang === lang));
}

function syncUi() {
  for (const id of ['lp-flat', 'st-flat']) {
    const b = document.getElementById(id);
    if (b) b.setAttribute('aria-checked', String(prefOn()));
  }
  syncLang();
}

function ensureHelp() {
  const keys = document.querySelector('#panel-body .keys');
  if (!keys || keys.querySelector('[data-fork-flat]')) return;
  const kbd = document.createElement('kbd');
  kbd.dataset.forkFlat = '1';
  kbd.textContent = 'F';
  const span = document.createElement('span');
  span.dataset.forkFlat = '1';
  span.textContent = 'Flat view';
  keys.append(kbd, span);
}

function watchUi() {
  const tick = () => {
    ensureLightRow();
    ensureSettingsRows();
    ensureHelp();
    syncUi();
  };
  const mo = new MutationObserver(tick);
  mo.observe(document.body, { childList: true, subtree: true });
  tick();
}

function bindKeys() {
  window.addEventListener(
    'keydown',
    (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'f' && e.key !== 'F') return;
      e.preventDefault();
      toggleFlat();
    },
    true,
  );
}

function whenReady() {
  applyPitchFromPref();
  bindKeys();
  watchUi();
  const wait = () => {
    if (window.folio && window.folio.reader) {
      applyPitchFromPref();
      if (window.folio.reader.isOpen) refit();
      return;
    }
    requestAnimationFrame(wait);
  };
  wait();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenReady);
else whenReady();
