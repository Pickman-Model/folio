import {readTo} from './leaves.js';
// Pure V4 policies: no account, file-system or DOM side effects. Keep portable reader preferences explicitly allowlisted.
const PORTABLE = new Set([
  'lang','flat','pages','pageTone','pdfCrop','shelfLook','shelfView','shelves','uiFont','displayFont','zhFont','zhLead','zhParagraph',
  'binding','candle.min','ink.v1','light.v1','paper.v1','type.v1','throughStrong','wearLiving','sort','group','reverse','plank','theme',
  'v4.libraryView','v4.readerMode','v4.fit'
]);
export function portableSettings(settings={}) {
  return Object.fromEntries(Object.entries(settings).filter(([key,val])=>{
    if (typeof val!=='string' || !key.startsWith('folio.')) return false;
    const k=key.slice(6);
    return PORTABLE.has(k) || /^notes\.[A-Za-z0-9_-]+$/.test(k);
  }));
}
function canonical(x) {
  if (Array.isArray(x)) return '['+x.map(canonical).join(',')+']';
  if (x && typeof x==='object') return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
export function mergeStrokes(local=[],incoming=[]) {
  const result=[...local], seen=new Set(local.map(canonical));
  for (const s of incoming) { const k=canonical(s); if (!seen.has(k)){seen.add(k);result.push(s);} }
  return result;
}
export function mergeNotes(local=[],incoming=[]) {
  const result=new Map();
  for(const n of [...local,...incoming]) {
    if(!n || typeof n.id!=='string') continue;
    const old=result.get(n.id);
    // Equal timestamps prefer a deletion; otherwise preserve the local revision.
    if(!old || String(n.updated||'')>String(old.updated||'') ||
       (n.updated===old.updated && n.deleted && !old.deleted)) result.set(n.id,n);
  }
  return [...result.values()];
}
export function matchBook(was,metas) {
  return (was.fingerprint && metas.find(m=>m.fingerprint===was.fingerprint)) ||
    metas.find(m=>m.id===was.id && Number.isFinite(m.size) && m.size>0 && m.size===was.size && (!m.fingerprint || !was.fingerprint || m.fingerprint===was.fingerprint));
}
export function previewRestore(lib,parts,metas=[]) {
  const r={added:0,joined:0,missing:0,missingTitles:[],conflicts:0,annotations:0,notes:0};
  for(const was of lib.books||[]) {
    const mine=matchBook(was,metas);
    if(mine){r.joined++;if(mine.pages!==was.pages||!!mine.text!==!!was.text||(mine.text&&was.text&&(mine.text.style!==was.text.style||canonical(mine.text.choice||{})!==canonical(was.text.choice||{}))))r.conflicts++;}
    else if(was.file && parts.has(was.file))r.added++;
    else {r.missing++;r.missingTitles.push(was.title||was.id);}
  }
  for(const pages of Object.values(lib.marks||{})) if(Array.isArray(pages)) for(const [,s] of pages) if(Array.isArray(s))r.annotations+=s.length;
  for(const [k,v] of Object.entries(lib.settings||{})) if(k.startsWith('folio.notes.')){
    try {r.notes+=JSON.parse(v).filter(n=>!n.deleted).length;}catch{}
  }
  return r;
}
const fold=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export function readingProgress(m){
  if(!m.openedAt || !(m.pages>0))return 0;
  return Math.max(0,Math.min(100,Math.round(((m.v4Page?(m.rtl?m.pages-m.v4Page+1:m.v4Page):readTo(m))/m.pages)*100)));
}
export function libraryFilter(metas,{query='',shelf='all',mode='all',notes={}}={}){
  const q=fold(query);
  return metas.filter(m=>{
    if(shelf!=='all'&&(m.shelf||'')!==shelf)return false;
    const progress=readingProgress(m);
    if(mode==='favorite'&&!m.favorite)return false;
    if(mode==='recent'&&!m.openedAt)return false;
    if(mode==='unread'&&m.openedAt&&!m.v4Status)return false;
    if(mode==='unread'&&m.v4Status&&m.v4Status!=='unread')return false;
    if(mode==='reading'&&(m.v4Status?m.v4Status!=='reading':!m.openedAt||progress>=100))return false;
    if(mode==='finished'&&(m.v4Status?m.v4Status!=='finished':progress<100))return false;
    return !q || fold([m.title,m.author,m.fileName,m.shelfName,...(m.tags||[]),...(notes[m.id]||[]).filter(n=>!n.deleted).map(n=>n.text)].join(' ')).includes(q);
  }).sort((a,b)=>mode==='recent'?(b.openedAt||0)-(a.openedAt||0):0);
}
export function validMargins(vals){
  if(!Array.isArray(vals)||vals.length!==4||vals.some(v=>!Number.isFinite(v)||v<0||v>40)||vals[0]+vals[2]>=60||vals[1]+vals[3]>=60)return null;
  return vals;
}
export function versionedName(path,date=new Date(),suffix=''){
  const stamp=date.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  return path.replace(/\.zip$/i,'')+'-'+stamp+(suffix?'-'+suffix:'')+'.zip';
}
