// Shared helpers for this fork's modules. Upstream files stay untouched.

export const t = (s) => (typeof window !== 'undefined' && window.folioT ? window.folioT(s) : s);

export function pref(key, fallback = '') {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

export function setPref(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, String(value));
  } catch {
    /* private mode */
  }
}

export function toast(msg, ms = 2200, done = null) {
  const ui = window.folio && window.folio.ui;
  if (ui && ui.toast) ui.toast(t(msg), ms, done);
}

export function whenApp(fn) {
  const wait = () => {
    if (window.folio && window.folio.reader && window.folio.ui) return fn(window.folio);
    requestAnimationFrame(wait);
  };
  wait();
}

export function line(label, control) {
  const row = document.createElement('div');
  row.className = 'line';
  const span = document.createElement('span');
  span.textContent = label;
  row.append(span, control);
  return row;
}

export function switchBtn(id, on, label) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'switch';
  b.id = id;
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-checked', String(!!on));
  b.setAttribute('aria-label', label);
  b.title = label;
  return b;
}

export function seg(id, options, current) {
  const box = document.createElement('div');
  box.className = 'seg';
  box.id = id;
  box.setAttribute('role', 'radiogroup');
  for (const [value, label] of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.value = value;
    b.textContent = label;
    b.setAttribute('aria-checked', String(value === current));
    box.append(b);
  }
  return box;
}

export function chips(id, options, current) {
  const box = document.createElement('div');
  box.className = 'fork-chips';
  box.id = id;
  box.setAttribute('role', 'radiogroup');
  for (const [value, label] of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.value = value;
    b.textContent = label;
    b.setAttribute('aria-checked', String(value === current));
    box.append(b);
  }
  return box;
}

export function watchDom(fn) {
  const tick = () => {
    try {
      fn();
    } catch (err) {
      console.warn('fork ui', err);
    }
  };
  const mo = new MutationObserver(tick);
  mo.observe(document.body, { childList: true, subtree: true });
  tick();
  return mo;
}

export function typingTarget(e) {
  const tag = (e.target && e.target.tagName) || '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
}

export function downloadBlob(blob, name) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function bytesLabel(n) {
  if (!n && n !== 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function timeLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString();
}
