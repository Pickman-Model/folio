import * as store from './store.js';
import { openScrollReader } from './v4-reader.js';
import { allNotes, notesOf } from './sticky-notes.js';
import { highlightLines, exportMarkdown, exportLibraryMarkdown } from './md-export.js';
import { libraryFilter, readingProgress } from './v4-core.js';
import { pref, setPref, toast, whenApp, watchDom } from './fork-kit.js';

const zh=()=>pref('folio.lang','zh-CN')!=='en';
const tr=(cn,en)=>zh()?cn:en;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const button=(txt,fn,cls='btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
function option(value,label){const o=el('option','',label);o.value=value;return o;}
function modal(title){
  const dialog=el('dialog','v4-dialog v4-workspace');
  const head=el('header','v4-head');head.append(el('h2','',title),button(tr('关闭','Close'),()=>dialog.close()));
  dialog.append(head);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();return dialog;
}
function valueFor(m) {return m.v4Status||(!m.openedAt?'unread':readingProgress(m)>=100?'finished':'reading');}
function statusName(m){return {unread:tr('待读','To read'),reading:tr('在读','Reading'),finished:tr('已读','Finished')}[valueFor(m)]||'';}
async function editBook(meta,app,dialog,onChange) {
  const form=el('form','v4-edit');const field=(label,value)=>{const l=el('label','',label),input=el('input');input.value=value||'';l.append(input);form.append(l);return input};
  const title=field(tr('书名','Title'),meta.title),author=field(tr('作者','Author'),meta.author),tags=field(tr('标签（逗号分隔）','Tags (comma-separated)'),(meta.tags||[]).join(', '));
  const status=el('select');for(const [v,l] of [['unread',tr('待读','To read')],['reading',tr('在读','Reading')],['finished',tr('已读','Finished')]])status.append(option(v,l));status.value=valueFor(meta);
  const l=el('label','',tr('阅读状态','Status'));l.append(status);form.append(l);
  const cover=el('input');cover.type='file';cover.accept='image/png,image/jpeg,image/webp';
  const coverLabel=el('label','',tr('更换封面（可选图片）','Replace cover (optional image)'));coverLabel.append(cover);form.append(coverLabel);
  const note=el('p','v4-muted',tr('仅修改馆藏信息，原文件不变。','Only library metadata changes; original file stays intact.'));
  form.append(note);
  form.append(button(tr('保存','Save'),async()=>{
    if(!title.value.trim())return;
    try{
      const patch={title:title.value.trim(),author:author.value.trim(),tags:[...new Set(tags.value.split(/[,，]/).map(x=>x.trim()).filter(Boolean))],v4Status:status.value};
      if(cover.files[0]){
        const bmp=await createImageBitmap(cover.files[0]);
        try{const c=el('canvas');const scale=Math.min(1,1024/Math.max(bmp.width,bmp.height));c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
          const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(!blob)throw Error('Image encoding failed');await store.putCover(meta.id,blob);
        }finally{bmp.close()}
      }
      Object.assign(meta,patch);
      await app.updateMeta(meta,{retexture:true});form.remove();await onChange();
    }catch(err){note.textContent=String(err.message||err);}
  }),button(tr('取消','Cancel'),()=>form.remove()));dialog.append(form);
}
export function openLibrary(app=window.folio){
  const d=modal(tr('我的书架','My library'));const controls=el('div','v4-controls');
  const q=el('input');q.type='search';q.placeholder=tr('搜索书名、作者、标签与笔记','Search titles, authors, tags and notes');
  const shelf=el('select');shelf.append(option('all',tr('全部书架','All shelves')),option('',tr('未分类','Unfiled')));
  for(const s of app.shelves)shelf.append(option(s.id,s.name));
  const filter=el('select');for(const [v,l] of [['all',tr('全部','All')],['recent',tr('最近阅读','Recent')],['favorite',tr('收藏','Favorites')],['unread',tr('待读','To read')],['reading',tr('在读','Reading')],['finished',tr('已读','Finished')]])filter.append(option(v,l));
  let view=pref('folio.v4.libraryView','grid'),selected=new Set(),limit=60,sequence=0,urls=[]; const rows=el('div','v4-books');
  const releaseUrls=()=>{for(const url of urls)URL.revokeObjectURL(url);urls=[]};
  const info=el('p','v4-muted');const dest=el('select');dest.append(option('',tr('未分类','Unfiled')));for(const s of app.shelves)dest.append(option(s.id,s.name));
  const selectedCount=el('span','v4-muted');const batch=el('div','v4-controls v4-batch');
  const selectAll=button(tr('选中本页','Select visible'),()=>{for(const v of rows.querySelectorAll('[data-book-id]'))selected.add(v.dataset.bookId);render()});
  batch.append(selectAll,button(tr('清空选择','Clear'),()=>{selected.clear();render()}),dest,button(tr('移动所选','Move selected'),async()=>{
    if(!selected.size)return;
    for(const m of app.metas.filter(m=>selected.has(m.id)))await app.setBookShelf(m,dest.value||null);
    selected.clear();render();
  }),selectedCount);
  controls.append(q,shelf,filter,button(tr('网格','Grid'),()=>{view='grid';setPref('folio.v4.libraryView',view);render()}),button(tr('列表','List'),()=>{view='list';setPref('folio.v4.libraryView',view);render()}),button(tr('导入书籍','Import books'),()=>{d.close();app.pickFiles()}),button(tr('阅读笔记','Reading notes'),()=>{d.close();openNotes(app)}));
  d.append(controls,batch,info,rows);
  const more=button(tr('加载更多','Load more'),()=>{limit+=60;render()});d.append(more);
  const data=allNotes();
  // Index existing text-mark captions lazily; no full-document OCR or content upload.
  Promise.all(app.metas.map(async m=>{
    try{const marks=await store.getMarks(m.id);const excerpts=[...marks.values()].flat().filter(x=>x.t).map(x=>({text:x.t}));
      data[m.id]=[...(data[m.id]||[]),...excerpts];}catch{}
  })).then(()=>{if(d.open&&q.value)render()});
  async function render(){
    const seq=++sequence;releaseUrls();rows.replaceChildren();rows.dataset.view=view;
    const found=libraryFilter(app.metas,{query:q.value,shelf:shelf.value,mode:filter.value,notes:data});
    info.textContent=tr(`${found.length} 本书 · ${app.metas.length} 本馆藏`,`${found.length} / ${app.metas.length} books`);
    selectedCount.textContent=tr(`已选 ${selected.size} 本`,`${selected.size} selected`);
    more.hidden=found.length<=limit;
    for(const m of found.slice(0,limit)){
      const row=el('article','v4-book');row.dataset.bookId=m.id;
      const cover=el('img','v4-cover');cover.alt=m.title||'';cover.loading='lazy';
      store.getCover(m.id).then(blob=>{if(blob&&seq===sequence&&d.open){const url=URL.createObjectURL(blob);urls.push(url);cover.src=url}}).catch(()=>{});
      const label=el('div','v4-book-label');label.append(el('strong','',m.title||tr('无标题','Untitled')),el('span','v4-muted',m.author||''),el('small','',statusName(m)+' · '+readingProgress(m)+'%'),el('small','v4-muted',(m.tags||[]).join(' · ')));
      const ops=el('div','v4-book-ops');
      const check=el('input');check.type='checkbox';check.checked=selected.has(m.id);check.setAttribute('aria-label',tr('选择','Select')+' '+m.title);check.onchange=()=>{if(check.checked)selected.add(m.id);else selected.delete(m.id);selectedCount.textContent=tr(`已选 ${selected.size} 本`,`${selected.size} selected`)};
      ops.append(check,button(m.favorite?'★':'☆',async()=>{m.favorite=!m.favorite;await store.putBook(m);render()}),button(tr('阅读','Read'),()=>{d.close();app.ui.closePanel();app.openBookById(m.id,m.v4Page||undefined)}),button(tr('滚动','Scroll'),()=>{d.close();openScrollReader(m,app)}),button(tr('编辑','Edit'),()=>editBook(m,app,d,render)));
      row.append(cover,label,ops);rows.append(row);
    }
    if(!found.length)rows.append(el('p','v4-muted',tr('没有匹配书籍','No matching books')));
  }
  q.oninput=()=>{limit=60;render()};shelf.onchange=filter.onchange=()=>{limit=60;render()};d.addEventListener('close',()=>{sequence++;releaseUrls()});render();
}
export async function openNotes(app=window.folio){
  const d=modal(tr('阅读笔记','Reading notes')),controls=el('div','v4-controls');
  const q=el('input');q.type='search';q.placeholder=tr('搜索摘录、便签、标签','Search highlights, notes and tags');
  const book=el('select');book.append(option('all',tr('所有书籍','All books')));for(const m of app.metas)book.append(option(m.id,m.title));
  const type=el('select');type.append(option('all',tr('全部类型','All kinds')),option('note',tr('便签','Notes')),option('highlight',tr('摘录','Highlights')));
  const date=el('input');date.type='date';date.setAttribute('aria-label',tr('起始日期（仅有时间的便签）','From date (dated notes only)'));
  const list=el('div','v4-notes');const info=el('p','v4-muted',tr('正在读取笔记…','Reading notes…'));
  const exportBtn=button(tr('导出 Markdown','Export Markdown'),async()=>{exportBtn.disabled=true;try{if(book.value==='all')await exportLibraryMarkdown(app.metas);else await exportMarkdown(app.metas.find(x=>x.id===book.value));}finally{exportBtn.disabled=false}});
  controls.append(q,book,type,date,exportBtn);d.append(controls,info,list);
  const entries=[]; let done=false;let cap=150;
  const more=button(tr('加载更多','Load more'),()=>{cap+=150;render()});d.append(more);
  function render(){
    if(!d.open)return;list.replaceChildren();
    const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase(),query=norm(q.value);
    const visible=entries.filter(e=>(book.value==='all'||e.meta.id===book.value)&&(type.value==='all'||e.kind===type.value)&&(!date.value||e.updated&&e.updated.slice(0,10)>=date.value)&&norm([e.text,e.meta.title,e.meta.author,...(e.meta.tags||[])].join(' ')).includes(query));
    info.textContent=tr(`${visible.length} 条笔记`,`${visible.length} notes`)+(done?'':tr(' · 加载中',' · loading'));more.hidden=visible.length<=cap;
    for(const e of visible.slice(0,cap)){
      const item=el('article','v4-note');item.append(el('p','v4-note-text',e.text),el('small','v4-muted',`${e.meta.title} · p.${e.page}${e.updated?' · '+e.updated.slice(0,10):''}`),button(tr('打开原页','Open page'),()=>{d.close();app.ui.closePanel();app.openBookById(e.meta.id,e.page)}));list.append(item);
    }
  }
  q.oninput=book.onchange=type.onchange=date.onchange=render;
  for(const m of app.metas){
    if(!d.open)return;
    for(const n of notesOf(m.id,m))entries.push({...n,meta:m,kind:'note'});
    try{for(const h of await highlightLines(m,app.reader.isOpen&&app.reader.meta.id===m.id?app.reader:null))entries.push({...h,meta:m,kind:'highlight'})}catch{}
    render();
  }
  done=true;entries.sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));render();
}
export function bootV4Library(){
 whenApp(app=>{
  const bar=document.querySelector('#bar .cap');if(!bar||document.getElementById('v4-library'))return;
  const library=button(tr('书架','Library'),()=>openLibrary(app),'ib v4-nav');library.id='v4-library';library.setAttribute('aria-label',tr('网格与列表书架','Grid and list library'));library.dataset.tip=tr('网格与列表书架','Grid and list library');
  const notes=button(tr('笔记','Notes'),()=>openNotes(app),'ib v4-nav');notes.id='v4-notes';notes.setAttribute('aria-label',tr('笔记','Notes'));notes.dataset.tip=tr('阅读笔记','Reading notes');bar.append(library,notes);
  watchDom(()=>{
    const pane=document.querySelector('#panel-body [data-pane="app"]');if(!pane||pane.querySelector('#v4-about'))return;
    const desk=window.folioDesktop||null;
    const heading=el('h3','',desk?tr('Folio 桌面版','Folio desktop'):tr('Folio 网页版','Folio web'));
    const section=el('section');section.id='v4-about';
    section.append(heading,el('p','v4-muted',desk?tr('书籍与笔记保存在本机，可通过上方 WebDAV 或 Google Drive 与网页版同步。','Books and notes stay on this computer. Use WebDAV or Google Drive above to sync with the web app.'):tr('书籍与笔记保存在当前浏览器本地，可通过上方 WebDAV 或 Google Drive 与桌面端同步。','Books and notes stay in this browser. Use WebDAV or Google Drive above to sync with the desktop app.')));
    const storage=el('p','v4-muted',tr('正在读取存储状态…','Checking storage…'));section.append(storage);
    const cloud=pane.querySelector('#cloud-sync');
    const local=pane.querySelector('#st-local-data')||pane.querySelector('#st-storage')?.closest('section');
    const deskRow=pane.querySelector('#st-desktop')?.closest('section');
    const anchor=deskRow||local||cloud;
    if(anchor)anchor.after(section);else pane.append(section);
    if(desk&&typeof desk.getVersion==='function'){
      Promise.resolve(desk.getVersion()).then((version)=>{
        const v=String(version||'').trim();
        if(v&&v!=='0.0.0')heading.textContent='Folio v'+v;
      }).catch(()=>{});
    }
    Promise.all([navigator.storage?.estimate?.(),navigator.storage?.persisted?.()]).then(([est,persisted])=>{if(!est)return;storage.textContent=tr('本地已用约 ','Local storage ~')+Math.round((est.usage||0)/1048576)+' MB · '+(persisted?tr('已获得持久存储','Persistent storage granted'):tr('建议定期导出备份','Regular backup recommended'))}).catch(()=>{});
   });
 });
}
