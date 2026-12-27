// Export the current book's bookmarks, highlights and sticky notes as Markdown.

import { flagsOf } from './markers.js';
import { notesOn } from './textmarks.js';
import * as store from './store.js';
import { wordsUnder } from './words.js';
import { openBookPdf } from './pdfdoc.js';
import { readPage } from './text.js';
import { notesOf } from './sticky-notes.js';
import { downloadBlob, t, toast, whenApp, watchDom } from './fork-kit.js';

function colorName(c) {
  if (!c) return '';
  const [r, g, b] = c;
  if (r > 200 && g > 180 && b < 160) return 'yellow';
  if (r > 200 && g < 180) return 'pink';
  if (g > r && g > b) return 'green';
  if (b > r && b > g) return 'blue';
  return `rgb(${r},${g},${b})`;
}

export async function highlightLines(meta, reader=null) {
  const marks = reader && reader.isOpen && reader.meta.id === meta.id && reader.ink ? reader.ink.marks : await store.getMarks(meta.id);
  const lines = [];
  const pages = [...marks.keys()].sort((a, b) => a - b);
  let doc=null;
  try { for (const page of pages) {
    const strokes = marks.get(page) || [];
    const groups = notesOn(strokes, meta.aspect||0.7);
    for (const g of groups.filter((x) => x.color)) {
      let text = (g.strokes || []).map((s) => s.t).filter(Boolean).join(' ');
      if (!text && reader && reader.text) {
        const packed = reader.text.words(page, null);
        if (packed) text = (g.strokes || []).map((s) => wordsUnder(packed, s)).filter(Boolean).join(' ');
      }
      if (!text) {
        try {
          if(!doc){const file=await store.getFile(meta.id);if(file)doc=await openBookPdf(await file.arrayBuffer(),meta);}
          if(doc){const packed=await readPage(doc,page,meta.aspect||0.7);text=(g.strokes||[]).map(s=>wordsUnder(packed,s)).filter(Boolean).join(' ');}
        }catch{}
      }
      if (!text) text = t('(no words)');
      lines.push({ page, color: colorName(g.color), text });
    }
  } } finally { if(doc) await doc.destroy(); }
  return lines;
}

export async function markdownFor(meta) {
  const app = window.folio;
  if(!meta)return '';
  const reader = app.reader.isOpen && app.reader.meta.id === meta.id ? app.reader : null;
  const flags = flagsOf(meta);
  const highs = await highlightLines(meta, reader);
  const notes = notesOf(meta.id,meta).slice().sort((a, b) => a.page - b.page || a.v - b.v);
  const title = meta.title || 'Folio';
  const md = [];
  md.push(`# ${title}`);
  if (meta.author) md.push(`*${meta.author}*`);
  if(meta.fileName)md.push(`Source: ${meta.fileName}`);
  if(meta.tags?.length)md.push(`Tags: ${meta.tags.join(', ')}`);
  md.push('');
  md.push(`## ${t('Bookmarks')}`);
  if (!flags.length) md.push(`- ${t('None')}`);
  else for (const f of flags) md.push(`- p. ${f.label || f.page}${f.name ? ` — ${f.name}` : ''}`);
  md.push('');
  md.push(`## ${t('Highlights')}`);
  if (!highs.length) md.push(`- ${t('None')}`);
  else for (const h of highs) md.push(`- p. ${h.page}${h.color ? ` (${h.color})` : ''}: ${h.text}`);
  md.push('');
  md.push(`## ${t('Notes')}`);
  if (!notes.length) md.push(`- ${t('None')}`);
  else for (const n of notes) md.push(`- p. ${n.page}: ${n.text || t('(empty note)')}`);
  md.push('');
  return md.join('\n');
}

export async function exportMarkdown(meta=null) {
 const app=window.folio;meta=meta||(app.reader.isOpen?app.reader.meta:app.currentMeta());
 if(!meta)return toast('Open a book first',2000);
 const title=meta.title||'Folio';
 const blob=new Blob([await markdownFor(meta)],{type:'text/markdown;charset=utf-8'});
  const name = `${title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'folio'}-notes.md`;
  downloadBlob(blob, name);
  toast('Notes exported', 1800);
}

export async function exportLibraryMarkdown(metas) {
 const chunks=[];
 for(const meta of metas)chunks.push(await markdownFor(meta));
 downloadBlob(new Blob([chunks.join('\n\n---\n\n')],{type:'text/markdown;charset=utf-8'}),'Folio-library-notes.md');
 toast('Notes exported',1800);
}

function button() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.id = 'export-md';
  b.textContent = t('Export notes (Markdown)');
  b.addEventListener('click', () => exportMarkdown());
  return b;
}

function inject() {
  const reading = document.querySelector('#panel-body [data-pane="reading"]');
  if (reading && !reading.querySelector('#export-md-row') && !reading.querySelector('#export-md')) {
    const row = document.createElement('section');
    row.id = 'export-md-row';
    row.append(button());
    reading.prepend(row);
  }
  const notes = document.querySelector('#panel-body [data-pane="notes"]');
  // The notes button id is rewritten to #export-md-notes, so look for that (and the row) rather than #export-md.
  if (notes && !notes.querySelector('#export-md-row-notes') && !notes.querySelector('#export-md-notes')) {
    const row = document.createElement('div');
    row.className = 'line';
    row.id = 'export-md-row-notes';
    const b = button();
    b.id = 'export-md-notes';
    row.append(b);
    notes.prepend(row);
  }
  const book = document.querySelector('#panel-body [data-pane="book"]');
  if (book && !book.querySelector('#export-md-book-row') && !book.querySelector('#export-md-book')) {
    const row = document.createElement('section');
    row.id = 'export-md-book-row';
    const b = button();
    b.id = 'export-md-book';
    row.append(b);
    book.append(row);
  }
}

export function bootMdExport() {
  whenApp(() => watchDom(inject));
}
