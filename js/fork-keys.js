// Extra reading keys that do not collide with Folio's own: J/K turn pages.
// +, =, -, 0 and B already work in the reader; they are listed in Help.

import { Reader } from './reader.js';
import { whenApp, watchDom } from './fork-kit.js';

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
  if (!keys || keys.querySelector('[data-fork-jk]')) return;
  const add = (key, label) => {
    const kbd = document.createElement('kbd');
    kbd.dataset.forkJk = '1';
    kbd.textContent = key;
    const span = document.createElement('span');
    span.dataset.forkJk = '1';
    span.textContent = label;
    keys.append(kbd, span);
  };
  add('J K', 'Next or previous page');
  add('/', 'Search');
}

export function bootForkKeys() {
  bind();
  whenApp(() => watchDom(help));
}
