// Top-bar chrome: custom tooltips, desktop title-bar safe areas. The website is unchanged until Electron is detected.

import { whenApp, watchDom } from './fork-kit.js';

const tip = { el: null, timer: 0, host: null };

function desktop() {
  return window.folioDesktop || null;
}

function markDesktop() {
  const desk = desktop();
  if (!desk) return;
  const root = document.documentElement;
  root.classList.add('folio-desktop');
  const plat = desk.platform === 'darwin' ? 'mac' : desk.platform === 'win32' ? 'win' : 'linux';
  root.classList.add('folio-' + plat);
}

function themePayload() {
  const dark = document.body.dataset.theme === 'dark' || document.body.dataset.theme === 'color' || document.body.hasAttribute('data-night');
  return dark ? { color: '#2a2722', symbolColor: '#f3efe6' } : { color: '#e6e3db', symbolColor: '#1a1917' };
}

function syncTitleBar() {
  const desk = desktop();
  if (desk && desk.setTitleBarTheme) desk.setTitleBarTheme(themePayload()).catch(() => {});
}

function ensureTip() {
  if (tip.el) return tip.el;
  const el = document.createElement('div');
  el.id = 'fork-tip';
  el.setAttribute('role', 'tooltip');
  el.hidden = true;
  document.body.append(el);
  tip.el = el;
  return el;
}

function hideTip() {
  clearTimeout(tip.timer);
  tip.timer = 0;
  tip.host = null;
  if (tip.el) tip.el.hidden = true;
}

function placeTip(host) {
  const el = ensureTip();
  const text = host.dataset.tip || host.getAttribute('aria-label') || '';
  if (!text) return hideTip();
  el.textContent = text;
  el.hidden = false;
  const box = host.getBoundingClientRect();
  const tw = el.offsetWidth;
  const th = el.offsetHeight;
  let left = box.left + box.width / 2 - tw / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
  let top = box.bottom + 8;
  if (top + th > window.innerHeight - 8) top = Math.max(8, box.top - th - 8);
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function showTip(host) {
  hideTip();
  tip.host = host;
  tip.timer = setTimeout(() => {
    if (tip.host === host) placeTip(host);
  }, 380);
}

function disarm(el) {
  if (!(el instanceof Element)) return;
  if (!el.closest('#bar')) return;
  const named = el.getAttribute('aria-label') || el.getAttribute('data-n') || el.getAttribute('title') || el.dataset.tip;
  if (el.hasAttribute('title')) {
    if (named) el.dataset.tip = named;
    el.removeAttribute('title');
  } else if (named && !el.dataset.tip) {
    el.dataset.tip = named;
  }
}

function bindHost(el) {
  if (!(el instanceof Element) || el.dataset.tipBound) return;
  if (!el.matches('#bar button, #bar .ib, #v4-read-mode-btn')) return;
  el.dataset.tipBound = '1';
  disarm(el);
  el.addEventListener('pointerenter', () => showTip(el));
  el.addEventListener('pointerleave', hideTip);
  el.addEventListener('focus', () => showTip(el));
  el.addEventListener('blur', hideTip);
  el.addEventListener('pointerdown', hideTip);
}

function scan() {
  for (const el of document.querySelectorAll('#bar [title], #bar button, #bar .ib, #v4-read-mode-btn')) {
    disarm(el);
    bindHost(el);
  }
}

export function bootForkChrome() {
  markDesktop();
  syncTitleBar();
  const themeWatch = new MutationObserver(syncTitleBar);
  themeWatch.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'data-night'] });
  whenApp(() => {
    scan();
    watchDom(scan);
    window.addEventListener('scroll', hideTip, true);
    window.addEventListener('resize', hideTip);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideTip();
    });
  });
}
