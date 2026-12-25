// Sticky notes on a page: pin, edit, delete. Stored locally by book, page and relative place.

import { openBackup } from './backup.js';
import { pref, setPref, t, toast, whenApp, watchDom, typingTarget } from './fork-kit.js';

const PREFIX = 'folio.notes.';
let placing = false;
let layer = null;
let editing = null;

function bookId() {
  const r = window.folio && window.folio.reader;
  return r && r.isOpen && r.meta ? r.meta.id : null;
}

function keyOf(id) {
  return PREFIX + id;
}

export function notesOf(id) {
  try {
    const raw = localStorage.getItem(keyOf(id));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveNotes(id, list) {
  setPref(keyOf(id), JSON.stringify(list));
}

export function allNotes() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = notesOf(k.slice(PREFIX.length));
    }
  } catch {
    /* ignore */
  }
  return out;
}

function snapshotMetas(list) {
  return (list || []).map((m) => ({
    id: m.id,
    fingerprint: m.fingerprint,
    size: m.size,
    title: m.title,
    pages: m.pages,
  }));
}

/** Map a backup book onto the copy already in this library (fingerprint, then id+size, then a newly added twin). */
function localIdForBackupBook(was, localMetas, beforeIds) {
  if (!was || !localMetas || !localMetas.length) return null;
  if (was.fingerprint) {
    const byPrint = localMetas.find((m) => m.fingerprint && m.fingerprint === was.fingerprint);
    if (byPrint) return byPrint.id;
  }
  const byIdSize = localMetas.find((m) => m.id === was.id && m.size === was.size);
  if (byIdSize) return byIdSize.id;
  if (beforeIds && !beforeIds.has(was.id)) {
    const added = localMetas.find((m) => m.id === was.id);
    if (added) return added.id;
  }
  const pool = beforeIds ? localMetas.filter((m) => !beforeIds.has(m.id)) : localMetas;
  const twin = pool.find((m) => m.size === was.size && m.pages === was.pages && (m.title || '') === (was.title || ''));
  return twin ? twin.id : null;
}

function backupIdMap(lib, localMetas, beforeMetas) {
  const map = new Map();
  const beforeIds = beforeMetas && beforeMetas.length ? new Set(beforeMetas.map((m) => m.id)) : null;
  for (const was of (lib && lib.books) || []) {
    if (!was || !was.id) continue;
    const localId = localIdForBackupBook(was, localMetas, beforeIds);
    if (localId) map.set(was.id, localId);
  }
  return map;
}

function mergeNoteList(id, incoming) {
  const have = notesOf(id);
  const seen = new Set(have.map((n) => n && n.id).filter(Boolean));
  for (const n of incoming) {
    if (n && n.id && !seen.has(n.id)) {
      have.push(n);
      seen.add(n.id);
    }
  }
  saveNotes(id, have);
  return have;
}

export function mergeNotesFromSettings(settings, lib = null, localMetas = null, beforeMetas = null) {
  if (!settings) return;
  const metas = localMetas || snapshotMetas(window.folio && window.folio.metas);
  const idMap = backupIdMap(lib, metas, beforeMetas);
  const liveIds = new Set(metas.map((m) => m.id));
  for (const [k, v] of Object.entries(settings)) {
    if (!k.startsWith(PREFIX) || !v) continue;
    try {
      const incoming = JSON.parse(v);
      if (!Array.isArray(incoming)) continue;
      const oldId = k.slice(PREFIX.length);
      const id = idMap.get(oldId) || oldId;
      mergeNoteList(id, incoming);
      // Notes restored under a previous backup id should follow the local book, unless that id still belongs to another book.
      if (id !== oldId && !liveIds.has(oldId)) {
        const leftover = notesOf(oldId);
        if (leftover.length) mergeNoteList(id, leftover);
        try {
          localStorage.removeItem(keyOf(oldId));
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* skip */
    }
  }
}

function uid() {
  return `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function ensureLayer() {
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = 'note-layer';
  document.body.append(layer);
  return layer;
}

function closeEditor() {
  const box = document.getElementById('note-edit');
  if (box) box.remove();
  editing = null;
}

function openEditor(note, x, y) {
  closeEditor();
  editing = note.id;
  const box = document.createElement('div');
  box.id = 'note-edit';
  box.innerHTML = `<textarea aria-label="${t('Note')}" rows="5"></textarea>
    <div class="note-edit-bar">
      <button type="button" class="btn" data-act="del">${t('Delete note')}</button>
      <button type="button" class="btn main" data-act="save">${t('Save note')}</button>
    </div>`;
  document.body.append(box);
  const ta = box.querySelector('textarea');
  ta.value = note.text || '';
  const left = Math.min(window.innerWidth - 260, Math.max(12, x));
  const top = Math.min(window.innerHeight - 180, Math.max(12, y));
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
  ta.focus();
  box.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]');
    if (!act) return;
    const id = bookId();
    if (!id) return;
    const list = notesOf(id);
    const i = list.findIndex((n) => n.id === note.id);
    if (act.dataset.act === 'del') {
      if (i >= 0) list.splice(i, 1);
      saveNotes(id, list);
      closeEditor();
      paint();
      toast('Note deleted', 1400);
      return;
    }
    if (i >= 0) {
      list[i] = { ...list[i], text: ta.value.trim(), updated: new Date().toISOString() };
      saveNotes(id, list);
    }
    closeEditor();
    paint();
    toast('Note saved', 1400);
  });
}

function paint() {
  const root = ensureLayer();
  const r = window.folio && window.folio.reader;
  root.replaceChildren();
  if (!r || !r.isOpen || r.phase !== 'reading') {
    root.hidden = true;
    return;
  }
  root.hidden = false;
  const id = r.meta.id;
  const pages = new Set(Object.values(r.spreadPages()).filter(Boolean));
  for (const note of notesOf(id)) {
    if (!pages.has(note.page)) continue;
    const px = r.pagePx(note.page, note.u, note.v);
    if (!px) continue;
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'note-pin';
    pin.style.left = `${px[0]}px`;
    pin.style.top = `${px[1]}px`;
    pin.title = note.text || t('Note');
    pin.setAttribute('aria-label', t('Note'));
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditor(note, px[0] + 12, px[1] + 12);
    });
    root.append(pin);
  }
}

function addAt(page, u, v) {
  const id = bookId();
  if (!id) return;
  const list = notesOf(id);
  const note = { id: uid(), page, u: +u.toFixed(4), v: +v.toFixed(4), text: '', updated: new Date().toISOString() };
  list.push(note);
  saveNotes(id, list);
  placing = false;
  syncTool();
  paint();
  const px = window.folio.reader.pagePx(page, u, v) || [window.innerWidth / 2, window.innerHeight / 2];
  openEditor(note, px[0] + 12, px[1] + 12);
}

function syncTool() {
  const b = document.getElementById('rb-note');
  if (b) b.setAttribute('aria-pressed', String(placing));
  document.body.classList.toggle('note-placing', placing);
}

function injectTool() {
  const tray = document.querySelector('#tray .tray-more');
  if (tray && !document.getElementById('rb-note')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ib';
    b.id = 'rb-note';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Note');
    b.title = 'Note';
    b.textContent = '✎';
    b.addEventListener('click', () => {
      placing = !placing;
      syncTool();
      toast(placing ? 'Tap the page to add a note' : 'Note tool off', 1600);
    });
    tray.append(b);
  }
  const picked = document.getElementById('picked');
  if (picked && !picked.querySelector('[data-act="note"]')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ib';
    b.dataset.act = 'note';
    b.setAttribute('aria-label', 'Note');
    b.title = 'Note';
    b.textContent = '✎';
    picked.append(b);
    b.addEventListener('click', () => {
      const r = window.folio.reader;
      if (!r.picked) return;
      const box = r.pickedBox();
      const page = r.picked.page;
      r.dropPicked();
      if (!box) return;
      const hit = r.spotOn(page, (box.l + box.r) / 2, (box.t + box.b) / 2);
      if (hit) addAt(page, hit[0], hit[1]);
    });
  }
}

function bindCanvas() {
  const canvas = document.getElementById('stage');
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!placing) return;
      const r = window.folio && window.folio.reader;
      if (!r || !r.isOpen) return;
      const hit = r.hitPage && r.hitPage(e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      const at = r.spotOn ? r.spotOn(hit.page, e.clientX, e.clientY) : [hit.u, hit.v];
      addAt(hit.page, at[0], at[1]);
    },
    true,
  );
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (placing || editing)) {
      placing = false;
      syncTool();
      closeEditor();
    }
  });
}

function wrapBackupRestore() {
  const app = window.folio;
  const orig = app.bringBack.bind(app);
  app.bringBack = async (file) => {
    let lib = null;
    let settings = null;
    const before = snapshotMetas(app.metas);
    try {
      const opened = await openBackup(file.slice ? file.slice() : file);
      lib = opened && opened.lib;
      settings = lib && lib.settings;
    } catch {
      /* original path will toast */
    }
    const result = await orig(file);
    mergeNotesFromSettings(settings, lib, snapshotMetas(app.metas), before);
    paint();
    return result;
  };
}

export function bootStickyNotes() {
  whenApp(() => {
    wrapBackupRestore();
    injectTool();
    bindCanvas();
    watchDom(() => {
      injectTool();
    });
    let painting = false;
    const loop = () => {
      if (!painting) {
        painting = true;
        try {
          paint();
        } catch (err) {
          console.warn('notes', err);
        }
        painting = false;
      }
      setTimeout(loop, 90);
    };
    loop();
  });
}

void pref;
void typingTarget;
