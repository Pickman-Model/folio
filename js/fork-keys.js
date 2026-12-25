// Extra reading keys that do not collide with Folio's own: J/K turn pages.
// Help lists every active shortcut and uses Ctrl on Windows/Linux, ⌘ on macOS.

import { Reader } from './reader.js';
import { whenApp, watchDom } from './fork-kit.js';

const MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '') || /Mac OS/.test(navigator.userAgent || '');
const MOD = MAC ? '⌘' : 'Ctrl';

function bind() {
  const orig = Reader.prototype.key;
  Reader.prototype.key = function (e) {
    const k = e.key;
    if (k === 'j' || k === 'J') {
      this.next();
      return true;
    }
    if (k === 'k' || k === 'K') {
      this.prev();
      return true;
    }
    return orig.call(this, e);
  };
}

function help() {
  const keys = document.querySelector('#panel-body .keys');
  if (!keys) return;
  for (const kbd of keys.querySelectorAll('kbd')) {
    const next = kbd.textContent.replace(/⌘/g, MOD).replace(/\bCtrl\b/g, MOD);
    if (kbd.textContent !== next) kbd.textContent = next;
  }
  if (keys.querySelector('[data-fork-help]')) return;
  const have = new Set([...keys.querySelectorAll('span')].map((s) => s.textContent.trim()));
  const add = (key, label) => {
    if (have.has(label) || have.has(label === 'Flat view' ? '纯平视角' : label)) return;
    const kbd = document.createElement('kbd');
    kbd.dataset.forkHelp = '1';
    kbd.dataset.forkJk = '1';
    kbd.textContent = key;
    const span = document.createElement('span');
    span.dataset.forkHelp = '1';
    span.dataset.forkJk = '1';
    span.textContent = label;
    keys.append(kbd, span);
    have.add(label);
  };
  add('J K', 'Next or previous page');
  add('F', 'Flat view');
  add('/', 'Search');
  add(MOD + ' F', 'Search');
  add('Space', 'Next page');
  add('Home End', 'First or last page');
  add('Pages', 'Jump to a page');
  add('Light and room', 'Single page');
  add('Note', 'Sticky notes');
  if (!keys.querySelector('[data-fork-help]')) {
    const mark = document.createElement('span');
    mark.dataset.forkHelp = '1';
    mark.hidden = true;
    keys.append(mark);
  }
}

export function bootForkKeys() {
  bind();
  whenApp(() => watchDom(help));
}
