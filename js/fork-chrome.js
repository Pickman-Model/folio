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

function hexColor(value, fallback) {
  const raw = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(raw)) return raw.length === 9 ? raw.slice(0, 7) : raw;
  const m = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) return fallback;
  return '#' + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('');
}

function channel(hex, shift) {
  return ((parseInt(hex.slice(1), 16) >> shift) & 255) / 255;
}
function linear(c) {
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  return 0.2126 * linear(channel(hex, 16)) + 0.7152 * linear(channel(hex, 8)) + 0.0722 * linear(channel(hex, 0));
}
function contrastRatio(a, b) {
  const L1 = luminance(a);
  const L2 = luminance(b);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}
function symbolFor(bg, fg) {
  if (/^#[0-9a-fA-F]{6}$/.test(fg) && contrastRatio(bg, fg) >= 3) return fg;
  return luminance(bg) < 0.42 ? '#f4f4f0' : '#1a1917';
}

function themePayload() {
  const dark = document.body.dataset.theme === 'dark' || document.body.dataset.theme === 'color' || document.body.hasAttribute('data-night');
  const fallback = dark ? { color: '#000000', symbolColor: '#f4f4f0' } : { color: '#e6e3db', symbolColor: '#1a1917' };
  const style = getComputedStyle(document.body);
  const color = hexColor(style.getPropertyValue('--bg') || document.body.style.getPropertyValue('--bg'), fallback.color);
  const fg = hexColor(style.getPropertyValue('--fg') || document.body.style.getPropertyValue('--fg'), fallback.symbolColor);
  return {
    dark,
    color,
    background: color,
    overlay: '#00000000',
    symbolColor: symbolFor(color, fg),
  };
}

let titleBarTimer = 0;
function syncTitleBar() {
  const desk = desktop();
  if (desk && desk.setTitleBarTheme) desk.setTitleBarTheme(themePayload()).catch(() => {});
}
function queueTitleBar() {
  clearTimeout(titleBarTimer);
  titleBarTimer = setTimeout(syncTitleBar, 40);
}

function ensureTitlebarProbe() {
  let probe = document.getElementById('fork-titlebar-probe');
  if (probe) return probe;
  probe = document.createElement('div');
  probe.id = 'fork-titlebar-probe';
  probe.setAttribute('aria-hidden', 'true');
  document.documentElement.append(probe);
  return probe;
}

function titlebarHeight() {
  const root = document.documentElement;
  if (!root.classList.contains('folio-desktop')) return 0;
  if (root.classList.contains('folio-mac')) return 28;
  const probe = ensureTitlebarProbe();
  return Math.max(40, probe.offsetHeight || 0);
}

function syncChromeInsets() {
  const root = document.documentElement;
  if (!root.classList.contains('folio-desktop')) return;
  const height = titlebarHeight();
  root.style.setProperty('--folio-titlebar-h', `${height}px`);
  root.style.setProperty('--folio-chrome-top', `${height + 8}px`);
}

function chromeTop() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--folio-chrome-top');
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

let clampQueued = false;
function clampFloating() {
  if (!document.documentElement.classList.contains('folio-desktop')) return;
  const minTop = chromeTop();
  if (!(minTop > 0)) return;
  const nodes = document.querySelectorAll('.pop:not([hidden]), .v4-read-mode-menu:not([hidden]), #fork-tip:not([hidden]), #note-edit, #finder:not([hidden])');
  for (const el of nodes) {
    if (!(el instanceof HTMLElement) || el.hidden) continue;
    const top = parseFloat(el.style.top);
    if (Number.isFinite(top) && top < minTop) el.style.top = `${Math.round(minTop)}px`;
  }
}
function scheduleClamp() {
  if (clampQueued) return;
  clampQueued = true;
  requestAnimationFrame(() => {
    clampQueued = false;
    clampFloating();
  });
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
  syncChromeInsets();
  syncTitleBar();
  const themeWatch = new MutationObserver(queueTitleBar);
  themeWatch.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'data-night', 'style'] });
  whenApp(() => {
    scan();
    watchDom(() => {
      scan();
      scheduleClamp();
    });
    window.addEventListener('scroll', hideTip, true);
    window.addEventListener('resize', () => {
      hideTip();
      syncChromeInsets();
      scheduleClamp();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideTip();
    });
    const floatWatch = new MutationObserver(scheduleClamp);
    floatWatch.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    scheduleClamp();
  });
}
