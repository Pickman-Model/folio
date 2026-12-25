// Single-page / two-page spread on top of the existing solo view. Original 3D spreads stay intact.

import { Reader } from './reader.js';
import { FLAG } from './markers.js';
import { pref, setPref, t, toast, whenApp, watchDom, line, switchBtn } from './fork-kit.js';

const KEY = 'folio.pages';

export function pageMode() {
  return pref(KEY, 'spread') === 'single' ? 'single' : 'spread';
}

export function isSinglePage() {
  return pageMode() === 'single';
}

function forceSingle(view) {
  const { app, d } = view;
  if (!app || !d) return;
  const W = app.width - 16;
  const H = app.height - 18;
  let z = 1;
  let up = 0;
  for (let i = 0; i < 6; i++) {
    const p = view.pageAt(1, z);
    up = view.flagsUp ? (FLAG.H - FLAG.STUCK + 0.15) * (d.Hc / 22.6) * p.cm : 0;
    z *= Math.min(W / Math.max(p.w, 1), (H - up) / Math.max(p.h, 1));
  }
  view.alone = Math.min(Math.max(z, 1.02), 4);
  view.flagRoom = up;
  view.both = false;
  view.side = view.sideOf(view.s, view.side);
  view.setRest();
}

function wrapView() {
  const measure = Reader.prototype.measureView;
  Reader.prototype.measureView = function () {
    measure.call(this);
    if (isSinglePage() && this.phase === 'reading') forceSingle(this);
  };
}

function refit() {
  const r = window.folio && window.folio.reader;
  if (!r || !r.isOpen) return;
  r.fitCache = null;
  r.localBox = null;
  r.resize();
  r.home();
}

export function setPageMode(mode) {
  setPref(KEY, mode === 'single' ? 'single' : 'spread');
  refit();
  syncUi();
  toast(mode === 'single' ? 'Single page' : 'Two-page spread', 1400);
}

export function togglePageMode() {
  setPageMode(isSinglePage() ? 'spread' : 'single');
}

function syncUi() {
  for (const id of ['lp-single', 'st-single']) {
    const b = document.getElementById(id);
    if (b) b.setAttribute('aria-checked', String(isSinglePage()));
  }
}

function inject() {
  const pop = document.getElementById('light-pop');
  if (pop && !document.getElementById('lp-single')) {
    const row = line('Single page', switchBtn('lp-single', isSinglePage(), 'Single page'));
    row.id = 'lp-single-row';
    const after = document.getElementById('lp-flat-row') || document.getElementById('lp-page');
    if (after) after.after(row);
    else pop.append(row);
    row.querySelector('button').addEventListener('click', togglePageMode);
  }
  const pane = document.querySelector('#panel-body [data-pane="app"]');
  if (pane && !document.getElementById('st-single-row')) {
    const row = line('Single page', switchBtn('st-single', isSinglePage(), 'Single page'));
    row.id = 'st-single-row';
    const flat = document.getElementById('st-flat-row');
    if (flat) flat.after(row);
    else pane.prepend(row);
    row.querySelector('button').addEventListener('click', togglePageMode);
  }
  syncUi();
}

export function bootPageLayout() {
  wrapView();
  whenApp(() => {
    watchDom(inject);
    const r = window.folio.reader;
    if (r && r.isOpen) refit();
  });
}

// Keep Reader in the graph so mixins are applied before we wrap View.
void Reader;
