// PDF page extras: crop pale margins, and eye-care / night page colour. Toolbar UI is left alone.

import { Reader } from './reader.js';
import { InkLayer } from './ink.js';
import { pref, setPref, toast, whenApp, watchDom, line, switchBtn, seg } from './fork-kit.js';

const CROP_KEY = 'folio.pdfCrop';
const TONE_KEY = 'folio.pageTone';
const cropCache = new Map();

export function cropOn() {
  return pref(CROP_KEY, '0') === '1';
}

export function pageTone() {
  const v = pref(TONE_KEY, 'original');
  return v === 'sepia' || v === 'night' ? v : 'original';
}

function lum(d, i) {
  return 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
}

function detectCrop(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 40 || h < 40) return null;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { data } = ctx.getImageData(0, 0, w, h);
  const sample = (x, y) => {
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2], lum(data, i)];
  };
  const corners = [sample(2, 2), sample(w - 3, 2), sample(2, h - 3), sample(w - 3, h - 3)];
  const bg = corners.reduce((a, c) => a + c[3], 0) / 4;
  if (bg < 168) return null;
  const pale = (x, y) => {
    const i = (y * w + x) * 4;
    const L = lum(data, i);
    return L > bg - 18 && Math.abs(data[i] - data[i + 1]) < 18 && Math.abs(data[i + 1] - data[i + 2]) < 18;
  };
  const rowPale = (y, x0, x1) => {
    let n = 0;
    let dark = 0;
    for (let x = x0; x < x1; x += 3) {
      n++;
      if (!pale(x, y)) dark++;
    }
    return dark / n < 0.012;
  };
  const colPale = (x, y0, y1) => {
    let n = 0;
    let dark = 0;
    for (let y = y0; y < y1; y += 3) {
      n++;
      if (!pale(x, y)) dark++;
    }
    return dark / n < 0.012;
  };
  let top = 0;
  let bot = h - 1;
  let left = 0;
  let right = w - 1;
  const maxY = Math.floor(h * 0.16);
  const maxX = Math.floor(w * 0.16);
  while (top < maxY && rowPale(top, 0, w)) top++;
  while (h - 1 - bot < maxY && rowPale(bot, 0, w)) bot--;
  while (left < maxX && colPale(left, top, bot)) left++;
  while (w - 1 - right < maxX && colPale(right, top, bot)) right--;
  const padX = Math.round(w * 0.018);
  const padY = Math.round(h * 0.018);
  left = Math.max(0, left - padX);
  right = Math.min(w - 1, right + padX);
  top = Math.max(0, top - padY);
  bot = Math.min(h - 1, bot + padY);
  const cw = right - left + 1;
  const ch = bot - top + 1;
  if (cw < w * 0.72 || ch < h * 0.72) return null;
  if (left < 4 && top < 4 && w - 1 - right < 4 && h - 1 - bot < 4) return null;
  // keep page numbers / running heads: if a thin dark band sits in the cropped margin, back off
  const bandHasInk = (x0, y0, x1, y1) => {
    let ink = 0;
    let n = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      n++;
      if (!pale(x, y)) ink++;
    }
    return n && ink / n > 0.01;
  };
  if (top > 8 && bandHasInk(left, 0, right, top)) top = Math.max(0, Math.round(top * 0.35));
  if (h - 1 - bot > 8 && bandHasInk(left, bot, right, h)) bot = Math.min(h - 1, bot + Math.round((h - 1 - bot) * 0.65));
  return { x0: left / w, y0: top / h, x1: (right + 1) / w, y1: (bot + 1) / h, px: { left, top, right, bot } };
}

function cropPixels(canvas, box) {
  const w = canvas.width;
  const h = canvas.height;
  // Always scale from normalized ratios so a cached box still fits a later zoom / re-render.
  if (box && Number.isFinite(box.x0) && Number.isFinite(box.y0) && Number.isFinite(box.x1) && Number.isFinite(box.y1)) {
    const left = Math.max(0, Math.min(w - 1, Math.round(box.x0 * w)));
    const top = Math.max(0, Math.min(h - 1, Math.round(box.y0 * h)));
    const right = Math.max(left, Math.min(w - 1, Math.round(box.x1 * w) - 1));
    const bot = Math.max(top, Math.min(h - 1, Math.round(box.y1 * h) - 1));
    return { left, top, right, bot };
  }
  return box && box.px ? box.px : { left: 0, top: 0, right: w - 1, bot: h - 1 };
}

function cropCanvas(canvas, box) {
  const { left, top, right, bot } = cropPixels(canvas, box);
  const sw = right - left + 1;
  const sh = bot - top + 1;
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height;
  out.typed = canvas.typed;
  out.words = canvas.words;
  out.native = canvas.native;
  out.inStrips = canvas.inStrips;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, left, top, sw, sh, 0, 0, out.width, out.height);
  return out;
}

function paintTone(canvas, tone) {
  if (tone === 'original') return canvas;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  if (tone === 'sepia') {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      d[i] = Math.min(255, r * 0.96 + 18);
      d[i + 1] = Math.min(255, g * 0.9 + 12);
      d[i + 2] = Math.min(255, b * 0.72);
    }
  } else {
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 232 - d[i] * 0.82;
      d[i + 1] = 226 - d[i + 1] * 0.8;
      d[i + 2] = 214 - d[i + 2] * 0.74;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function bookId(reader) {
  const r = reader || (window.folio && window.folio.reader);
  return r && r.meta ? r.meta.id : '';
}

function skipEnhance(reader) {
  return !!(reader && reader.lexicon);
}

function lexiconInk(ink) {
  const reader = window.folio && window.folio.lexicon && window.folio.lexicon.reader;
  return !!(reader && reader.ink === ink);
}

export function cropBox(page) {
  if (!cropOn()) return null;
  return cropCache.get(`${bookId()}|${page}`) || null;
}

/** Cropping is off, or this page has already been measured. */
export function cropKnown(page) {
  if (!cropOn()) return true;
  return cropCache.has(`${bookId()}|${page}`);
}

function asCanvas(image) {
  if (!image) return image;
  if (image.getContext) return image;
  if (!image.data || !image.width || !image.height) return image;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const pixels = image.data instanceof Uint8ClampedArray ? image.data : new Uint8ClampedArray(image.data);
  canvas.getContext('2d').putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
  canvas.typed = image.typed;
  canvas.words = image.words;
  canvas.native = image.native;
  canvas.piece = image.piece;
  canvas.took = image.took;
  canvas.inStrips = true;
  return canvas;
}

function cropScale(page) {
  const box = cropBox(page);
  if (!box) return null;
  return {
    box,
    x: Math.max(0.05, box.x1 - box.x0),
    y: Math.max(0.05, box.y1 - box.y0),
  };
}

/** Map a close-up request from the cropped page back onto the original PDF page. */
export function closeUpRequest(page, W, H, part) {
  const crop = cropScale(page);
  if (!crop || !part) return { W, H, part };
  return {
    W: Math.max(16, Math.round(W / crop.x)),
    H: Math.max(16, Math.round(H / crop.y)),
    part: {
      x0: crop.box.x0 + part.x0 * crop.x,
      y0: crop.box.y0 + part.y0 * crop.y,
      x1: crop.box.x0 + part.x1 * crop.x,
      y1: crop.box.y0 + part.y1 * crop.y,
    },
  };
}

function displayPiece(page, piece) {
  const crop = cropScale(page);
  if (!crop || !piece) return piece;
  return {
    x0: (piece.x0 - crop.box.x0) / crop.x,
    y0: (piece.y0 - crop.box.y0) / crop.y,
    x1: (piece.x1 - crop.box.x0) / crop.x,
    y1: (piece.y1 - crop.box.y0) / crop.y,
  };
}

/** Put a close-up piece into the same crop and page colour as the page under it. */
export function finishCloseUp(page, image) {
  if (!image) return image;
  const piece = displayPiece(page, image.piece);
  const tone = pageTone();
  if (tone === 'original') {
    if (!piece || piece === image.piece) return image;
    if (image.getContext) {
      image.piece = piece;
      return image;
    }
    return { ...image, piece };
  }
  const canvas = asCanvas(image);
  if (!canvas || !canvas.getContext) return image;
  paintTone(canvas, tone);
  canvas.piece = piece;
  canvas.typed = image.typed;
  canvas.words = image.words;
  canvas.native = image.native;
  return canvas;
}

function toDisplay(page, u, v) {
  const c = cropBox(page);
  if (!c) return [u, v];
  const w = Math.max(0.05, c.x1 - c.x0);
  const h = Math.max(0.05, c.y1 - c.y0);
  return [(u - c.x0) / w, (v - c.y0) / h];
}

function toOriginal(page, u, v) {
  const c = cropBox(page);
  if (!c) return [u, v];
  return [c.x0 + u * (c.x1 - c.x0), c.y0 + v * (c.y1 - c.y0)];
}

function mapStroke(s, page) {
  const c = cropBox(page);
  if (!c || !s || !s.pts) return s;
  const pts = s.pts.slice();
  for (let i = 0; i < pts.length; i += 2) {
    pts[i] = (pts[i] - c.x0) / (c.x1 - c.x0);
    pts[i + 1] = (pts[i + 1] - c.y0) / (c.y1 - c.y0);
  }
  return { ...s, pts, w: s.w / Math.max(0.2, c.x1 - c.x0) };
}

function processCanvas(page, canvas, reader) {
  if (skipEnhance(reader)) return canvas;
  const crop = cropOn();
  const tone = pageTone();
  if (!crop && tone === 'original') return canvas;
  canvas = asCanvas(canvas);
  if (!canvas || !canvas.getContext) return canvas;
  let box = null;
  if (crop) {
    const key = `${bookId(reader)}|${page}`;
    if (cropCache.has(key)) box = cropCache.get(key) || null;
    else {
      box = detectCrop(canvas);
      cropCache.set(key, box || false);
    }
  }
  let out = box ? cropCanvas(canvas, box) : canvas;
  if (tone !== 'original') {
    if (out === canvas) {
      out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      out.typed = canvas.typed;
      out.words = canvas.words;
      out.native = canvas.native;
      out.inStrips = canvas.inStrips;
      out.getContext('2d').drawImage(canvas, 0, 0);
    }
    paintTone(out, tone);
  }
  return out;
}

function rerender() {
  const r = window.folio && window.folio.reader;
  if (!r || !r.isOpen) return;
  cropCache.clear();
  if (r.closeup) r.closeup.clear();
  if (r.pages) {
    for (const rec of r.pages.values()) {
      if (rec.tex) rec.tex.dispose();
      rec.tex = null;
      rec.h = 0;
      rec.pending = 0;
      rec.fetched = false;
    }
  }
  r.kept = cropOn() ? new Map() : r.kept;
  r.prefetchSpread(r.s, 1);
  if (r.ink) for (const p of r.ink.pagesWithMarks()) r.ink.invalidate(p);
  window.folio.invalidate();
}

function wrapReader() {
  const show = Reader.prototype.showPage;
  Reader.prototype.showPage = function (n, canvas, height) {
    return show.call(this, n, processCanvas(n, canvas, this), height);
  };
  const pagePx = Reader.prototype.pagePx;
  Reader.prototype.pagePx = function (page, u, v) {
    if (skipEnhance(this)) return pagePx.call(this, page, u, v);
    const [uu, vv] = toDisplay(page, u, v);
    return pagePx.call(this, page, uu, vv);
  };
  const hitPage = Reader.prototype.hitPage;
  Reader.prototype.hitPage = function (x, y) {
    const hit = hitPage.call(this, x, y);
    if (!hit || skipEnhance(this)) return hit;
    const [u, v] = toOriginal(hit.page, hit.u, hit.v);
    return { ...hit, u, v };
  };
  const spotOn = Reader.prototype.spotOn;
  Reader.prototype.spotOn = function (page, x, y) {
    if (skipEnhance(this)) return spotOn.call(this, page, x, y);
    const hit = this.hitPage(x, y);
    if (hit && hit.page === page) return [hit.u, hit.v];
    const got = spotOn.call(this, page, x, y);
    return got ? toOriginal(page, got[0], got[1]) : got;
  };
  const request = Reader.prototype.requestPage;
  Reader.prototype.requestPage = function (n, priority, height) {
    if (!skipEnhance(this) && (cropOn() || pageTone() !== 'original') && this.kept) this.kept.delete(n);
    return request.call(this, n, priority, height);
  };
}

function wrapInk() {
  const redraw = InkLayer.prototype.redraw;
  InkLayer.prototype.redraw = function (page) {
    if (lexiconInk(this) || !cropBox(page)) return redraw.call(this, page);
    const marks = this.marks.get(page);
    const live = this.live;
    const finds = this.finds.get(page);
    if (marks) this.marks.set(page, marks.map((s) => mapStroke(s, page)));
    if (live && live.page === page) this.live = { ...live, stroke: mapStroke(live.stroke, page), pred: live.pred };
    if (finds) {
      this.finds.set(
        page,
        finds.map((f) => {
          const a = toDisplay(page, f.x0 ?? f.l ?? 0, f.y0 ?? f.t ?? 0);
          const b = toDisplay(page, f.x1 ?? f.r ?? 0, f.y1 ?? f.b ?? 0);
          return { ...f, x0: a[0], y0: a[1], x1: b[0], y1: b[1], l: a[0], t: a[1], r: b[0], b: b[1] };
        }),
      );
    }
    try {
      redraw.call(this, page);
    } finally {
      if (marks) this.marks.set(page, marks);
      if (live && live.page === page) this.live = live;
      if (finds) this.finds.set(page, finds);
    }
  };
  const redrawRect = InkLayer.prototype.redrawRect;
  InkLayer.prototype.redrawRect = function (page, l, r) {
    if (lexiconInk(this) || !cropBox(page)) return redrawRect.call(this, page, l, r);
    this.redraw(page);
  };
}

export function setCrop(on) {
  setPref(CROP_KEY, on ? '1' : '0');
  rerender();
  syncUi();
  toast(on ? 'Crop margins on' : 'Crop margins off', 1400);
}

export function setTone(tone) {
  setPref(TONE_KEY, tone);
  rerender();
  syncUi();
}

function syncUi() {
  for (const id of ['lp-crop', 'st-crop']) {
    const b = document.getElementById(id);
    if (b) b.setAttribute('aria-checked', String(cropOn()));
  }
  for (const id of ['lp-tone', 'st-tone']) {
    const box = document.getElementById(id);
    if (!box) continue;
    for (const b of box.querySelectorAll('[data-value]')) b.setAttribute('aria-checked', String(b.dataset.value === pageTone()));
  }
}

function toneSeg(id) {
  const box = seg(
    id,
    [
      ['original', 'Original'],
      ['sepia', 'Sepia'],
      ['night', 'Night'],
    ],
    pageTone(),
  );
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-value]');
    if (b) setTone(b.dataset.value);
  });
  return box;
}

function inject() {
  const pop = document.getElementById('light-pop');
  if (pop && !document.getElementById('lp-crop')) {
    const crop = line('Crop PDF margins', switchBtn('lp-crop', cropOn(), 'Crop PDF margins'));
    crop.id = 'lp-crop-row';
    crop.querySelector('button').addEventListener('click', () => setCrop(!cropOn()));
    const tone = line('Page colour', toneSeg('lp-tone'));
    tone.id = 'lp-tone-row';
    const after = document.getElementById('lp-single-row') || document.getElementById('lp-flat-row') || document.getElementById('lp-page');
    if (after) {
      after.after(crop);
      crop.after(tone);
    } else pop.append(crop, tone);
  }
  const pane = document.querySelector('#panel-body [data-pane="app"]');
  if (pane && !document.getElementById('st-crop-row')) {
    const crop = line('Crop PDF margins', switchBtn('st-crop', cropOn(), 'Crop PDF margins'));
    crop.id = 'st-crop-row';
    crop.querySelector('button').addEventListener('click', () => setCrop(!cropOn()));
    const tone = line('Page colour', toneSeg('st-tone'));
    tone.id = 'st-tone-row';
    pane.append(crop, tone);
  }
  syncUi();
}

export function bootPdfEnhance() {
  wrapReader();
  wrapInk();
  whenApp(() => watchDom(inject));
}
