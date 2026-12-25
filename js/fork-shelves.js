// Main-screen shelf switcher, move-to-shelf, and per-shelf looks. Uses Folio's native shelves / meta.shelf.

import { pref, setPref, t, toast, whenApp, watchDom } from './fork-kit.js';

const VIEW_KEY = 'folio.shelfView';
const LOOK_KEY = 'folio.shelfLook';

const LOOKS = [
  { key: 'default', accent: '#8a8175', backdrop: '', plank: '' },
  { key: 'work', accent: '#3d5a80', backdrop: '#d9e2ea', plank: 'painted' },
  { key: 'lit', accent: '#7a4b2a', backdrop: '#eadcc8', plank: 'oak' },
  { key: 'night', accent: '#4a453c', backdrop: '#2c2924', plank: 'painted' },
  { key: 'garden', accent: '#3f6b4a', backdrop: '#dce6d6', plank: 'oak' },
];

function viewId() {
  return pref(VIEW_KEY, 'all') || 'all';
}

function setViewId(id) {
  setPref(VIEW_KEY, id || 'all');
}

function looks() {
  try {
    return JSON.parse(pref(LOOK_KEY, '{}') || '{}') || {};
  } catch {
    return {};
  }
}

function saveLooks(v) {
  setPref(LOOK_KEY, JSON.stringify(v));
}

function lookOf(id) {
  const all = looks();
  return all[id] || { accent: LOOKS[0].accent, backdrop: '', plank: '' };
}

function applyLook(app, id) {
  const look = id && id !== 'all' ? lookOf(id) : null;
  if (look && look.backdrop) {
    app.palette.toPaint.set(look.backdrop);
    app.palette.paint.set(look.backdrop);
    app.invalidate();
  } else if (app.theme) {
    app.setTheme(app.reader.isOpen ? app.reader.entry && app.reader.entry.look : app.shelf.entries[app.shelf.selected] && app.shelf.entries[app.shelf.selected].look);
  }
  if (look && look.plank) app.setArrangement({ plank: look.plank });
}

async function showShelf(app, id) {
  setViewId(id);
  if (!id || id === 'all') {
    await app.setArrangement({ group: 'none' });
  } else {
    await app.setArrangement({ group: 'shelves' });
    const ri = app.shelf.rows.findIndex((r) => r.shelfId === id);
    if (ri >= 0) app.shelf.goToRow(ri);
  }
  applyLook(app, id);
  paintBar();
}

function bookCount(app, id) {
  if (!id || id === 'all') return app.metas.length;
  return app.metas.filter((m) => m.shelf === id).length;
}

function paintBar() {
  const app = window.folio;
  const bar = document.getElementById('fork-shelves');
  if (!app || !bar) return;
  const reading = app.reader && app.reader.isOpen;
  bar.hidden = !!reading;
  if (reading) return;
  const current = viewId();
  const bits = [];
  bits.push(`<button type="button" class="fork-shelf-pill${current === 'all' ? ' on' : ''}" data-shelf="all">${t('All')}<small>${bookCount(app, 'all')}</small></button>`);
  for (const s of app.shelves) {
    const look = lookOf(s.id);
    bits.push(
      `<button type="button" class="fork-shelf-pill${current === s.id ? ' on' : ''}" data-shelf="${s.id}" style="--accent:${look.accent || '#8a8175'}">${escapeHtml(s.name)}<small>${bookCount(app, s.id)}</small></button>`,
    );
  }
  bits.push(`<button type="button" class="fork-shelf-pill add" data-shelf-add>+ ${t('New shelf')}</button>`);
  if (bar.dataset.sig !== bits.join('')) {
    bar.innerHTML = bits.join('');
    bar.dataset.sig = bits.join('');
  }
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function ensureBar() {
  if (document.getElementById('fork-shelves')) return;
  const bar = document.createElement('nav');
  bar.id = 'fork-shelves';
  bar.setAttribute('aria-label', 'Shelves');
  document.body.append(bar);
  bar.addEventListener('click', async (e) => {
    const app = window.folio;
    if (!app) return;
    const add = e.target.closest('[data-shelf-add]');
    if (add) {
      const name = prompt(t('Name of the new shelf'), t('New shelf'));
      if (!name) return;
      const s = app.createShelf(name);
      await showShelf(app, s.id);
      return;
    }
    const pill = e.target.closest('[data-shelf]');
    if (!pill) return;
    if (pill.dataset.shelf !== 'all' && e.detail === 2) {
      shelfMenu(pill.dataset.shelf, pill.getBoundingClientRect());
      return;
    }
    await showShelf(app, pill.dataset.shelf);
  });
  bar.addEventListener('contextmenu', (e) => {
    const pill = e.target.closest('[data-shelf]');
    if (!pill || pill.dataset.shelf === 'all') return;
    e.preventDefault();
    shelfMenu(pill.dataset.shelf, pill.getBoundingClientRect());
  });
}

function closeMenus() {
  document.querySelectorAll('.fork-menu').forEach((n) => n.remove());
}

function shelfMenu(id, box) {
  closeMenus();
  const app = window.folio;
  const s = app.shelves.find((x) => x.id === id);
  if (!s) return;
  const menu = document.createElement('div');
  menu.className = 'fork-menu pop';
  menu.style.left = `${Math.max(8, box.left)}px`;
  menu.style.top = `${box.bottom + 6}px`;
  const look = lookOf(id);
  menu.innerHTML = `<button type="button" data-act="rename">${t('Rename shelf')}</button>
    <button type="button" data-act="delete">${t('Delete shelf')}</button>
    <div class="fork-looks">${LOOKS.map((L) => `<button type="button" class="fork-look${look.accent === L.accent ? ' on' : ''}" data-look="${L.key}" style="--accent:${L.accent}" title="${t(L.key)}"></button>`).join('')}</div>`;
  document.body.append(menu);
  menu.addEventListener('click', async (e) => {
    const lookBtn = e.target.closest('[data-look]');
    if (lookBtn) {
      const L = LOOKS.find((x) => x.key === lookBtn.dataset.look) || LOOKS[0];
      const all = looks();
      all[id] = { accent: L.accent, backdrop: L.backdrop, plank: L.plank };
      saveLooks(all);
      applyLook(app, viewId());
      paintBar();
      closeMenus();
      return;
    }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'rename') {
      const name = prompt(t('The shelf\'s name'), s.name);
      if (name) app.renameShelf(id, name);
    }
    if (act.dataset.act === 'delete') {
      if (confirm(t('Delete this shelf?'))) {
        await app.deleteShelf(id);
        if (viewId() === id) await showShelf(app, 'all');
      }
    }
    closeMenus();
    paintBar();
  });
}

function moveMenu(meta, x, y) {
  closeMenus();
  const app = window.folio;
  const menu = document.createElement('div');
  menu.className = 'fork-menu pop';
  menu.style.left = `${Math.min(window.innerWidth - 220, x)}px`;
  menu.style.top = `${Math.min(window.innerHeight - 240, y)}px`;
  const rows = [`<button type="button" data-move="">${t('On no shelf')}</button>`];
  for (const s of app.shelves) rows.push(`<button type="button" data-move="${s.id}">${escapeHtml(s.name)}</button>`);
  rows.push(`<button type="button" data-move="__new">${t('New shelf and move here')}</button>`);
  menu.innerHTML = `<div class="fork-menu-title">${t('Move to shelf')}</div>${rows.join('')}`;
  document.body.append(menu);
  menu.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-move]');
    if (!b) return;
    let id = b.dataset.move || null;
    if (id === '__new') {
      const name = prompt(t('Name of the new shelf'), t('New shelf'));
      if (!name) return closeMenus();
      id = app.createShelf(name).id;
    }
    await app.setBookShelf(meta, id || null);
    toast('Moved to shelf', 1400);
    closeMenus();
    paintBar();
  });
}

function bindCanvas() {
  const canvas = document.getElementById('stage');
  if (!canvas || canvas.dataset.forkShelf) return;
  canvas.dataset.forkShelf = '1';
  canvas.addEventListener('contextmenu', (e) => {
    const app = window.folio;
    if (!app || (app.reader && app.reader.isOpen)) return;
    const hit = app.shelf.pick(app.ndc(e.clientX, e.clientY));
    if (!hit || !hit.entry) return;
    e.preventDefault();
    moveMenu(hit.entry.meta, e.clientX, e.clientY);
  });
  window.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.fork-menu') && !e.target.closest('#fork-shelves')) closeMenus();
  });
}

function injectDetails() {
  const pane = document.querySelector('#panel-body');
  const sel = document.getElementById('f-shelf');
  if (!pane || !sel || document.getElementById('fork-move-shelf')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn';
  btn.id = 'fork-move-shelf';
  btn.textContent = t('Move to shelf');
  sel.after(btn);
  btn.addEventListener('click', () => {
    const app = window.folio;
    const meta = app && app.currentMeta && app.currentMeta();
    if (!meta) return;
    const box = btn.getBoundingClientRect();
    moveMenu(meta, box.left, box.bottom + 4);
  });
}

export function bootForkShelves() {
  whenApp((app) => {
    ensureBar();
    bindCanvas();
    watchDom(() => {
      ensureBar();
      paintBar();
      injectDetails();
    });
    for (const name of ['createShelf', 'renameShelf', 'deleteShelf', 'setBookShelf', 'relayout', 'arrange']) {
      if (typeof app[name] !== 'function' || app[name].__forkShelves) continue;
      const orig = app[name].bind(app);
      const wrapped = (...args) => {
        const out = orig(...args);
        Promise.resolve(out).finally(() => paintBar());
        return out;
      };
      wrapped.__forkShelves = true;
      app[name] = wrapped;
    }
    const want = viewId();
    if (want && want !== 'all' && app.shelves.some((s) => s.id === want)) showShelf(app, want);
    else paintBar();
  });
}
