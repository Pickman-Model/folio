// Scroll reading is an independent, lazy, read-only view of the original stored PDF.
// Edit/erase annotations in the established 3D reader; no alternate annotation coordinate system.
import * as store from './store.js';
import { openBookPdf, renderPageToCanvas } from './pdfdoc.js';
import { drawStroke, strokeLook } from './ink.js';
import { notesOf } from './sticky-notes.js';
import { validMargins, pdfCount } from './v4-core.js';
import { pref, setPref, whenApp, watchDom } from './fork-kit.js';
import { setPageMode } from './page-layout.js';
import { setFlat, applyPitchFromPref } from './flat-view.js';
import { Reader } from './reader.js';
import { fromOf, spreadOf, onRight } from './leaves.js';

const tr=(cn,en)=>pref('folio.lang','zh-CN')==='en'?en:cn;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
function button(txt,fn){const b=el('button','btn',txt);b.type='button';b.onclick=fn;return b}
function option(v,l){const n=el('option','',l);n.value=v;return n}
let active=null;
export async function openScrollReader(meta,app=window.folio){
 if(!meta||active)return;
 const dialog=el('dialog','v4-scroll-reader'),head=el('header','v4-scroll-head'),controls=el('div','v4-controls');
 const title=el('strong','v4-scroll-title',meta.title||''),status=el('p','v4-muted',tr('正在打开…','Opening…'));
 const viewport=el('div','v4-scroll-pages');dialog.append(head,controls,status,viewport);
 let doc=null,closed=false,observer=null,revision=0,serial=Promise.resolve(),current=Math.max(1,Math.min(pdfCount(meta)||1,meta.v4Page||(app.reader.isOpen&&app.reader.meta.id===meta.id?app.reader.pageHere():2*(meta.spread||0)+fromOf(meta)-1))),pages=[],displayPages=[];
 let fit=meta.v4Reader?.fit==='page'?'page':'width',zoom=Number(meta.v4Reader?.zoom)||1;
 zoom=Math.max(.75,Math.min(2,zoom));let margins=validMargins(meta.v4Reader?.margins)||[0,0,0,0];
 let immersive=false,dirty=false,scrollT=null;
 let marks;
 active=dialog;
 function save(){
   if(!dirty)return;
   meta.v4Page=current;meta.openedAt=Date.now();meta.v4Reader={fit,zoom,margins:[...margins]};
   // Store place without changing an ongoing 3D reader's native geometry.
   if(!app.reader.isOpen||app.reader.meta.id!==meta.id){const inside=Math.min(meta.pages,current);meta.spread=spreadOf(fromOf(meta),inside);meta.side=onRight(fromOf(meta),inside)?1:0;}
   store.putBook(meta).catch(err=>{status.textContent=String(err.message||err);});
 }
 function closeAtPage(open3d=false){save();dialog.close();if(open3d){app.ui.closePanel();app.openBookById(meta.id,current);}}
 const focus=button(tr('沉浸','Focus'),()=>{immersive=!immersive;dialog.classList.toggle('v4-immersive',immersive);focus.textContent=immersive?tr('退出沉浸','Exit focus'):tr('沉浸','Focus');layout()});
 head.append(title,focus,button(tr('返回实体书页','Open physical page'),()=>closeAtPage(true)),button(tr('关闭','Close'),()=>closeAtPage()));
 const fitSelect=el('select');fitSelect.append(option('width',tr('适合宽度','Fit width')),option('page',tr('适合整页','Fit page')));fitSelect.value=fit;
 const zoomLabel=el('span','v4-muted',Math.round(zoom*100)+'%');
 const jump=el('input');jump.type='number';jump.min='1';jump.max=String(pdfCount(meta)||1);jump.value=String(current);jump.setAttribute('aria-label',tr('页码','Page'));
 const section=el('select');section.append(option('',tr('目录','Contents')));for(const o of meta.outline||[])if(o.page)section.append(option(String(o.page),'　'.repeat(Math.min(3,o.depth||0))+o.title));
 section.onchange=()=>{if(section.value)go(Number(section.value));};
 jump.onchange=()=>go(Number(jump.value));
 jump.onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();go(Number(jump.value));jump.blur();}};
 controls.append(fitSelect,button('−',()=>changeZoom(-.25)),zoomLabel,button('+',()=>changeZoom(.25)),jump,el('span','v4-muted','/ '+pdfCount(meta)),section,
  button(tr('裁边','Crop'),()=>{
   const text=window.prompt(tr('上、右、下、左裁剪百分比（每边 0–40，原文件不变）','Top, right, bottom, left crop percentages (0–40, original unchanged)'),margins.join(','));
   if(text===null)return;const nums=text.split(/[,，]/).map(x=>x.trim()===''?NaN:Number(x));if(!validMargins(nums)){status.textContent=tr('无效裁边范围','Invalid crop margins');return}
   margins=nums;dirty=true;layout();save();
  }),button(tr('复位裁边','Reset crop'),()=>{margins=[0,0,0,0];dirty=true;layout();save()}));
 fitSelect.onchange=()=>{fit=fitSelect.value;dirty=true;layout();save()};
 function changeZoom(delta){zoom=Math.min(2,Math.max(.75,zoom+delta));zoomLabel.textContent=Math.round(zoom*100)+'%';dirty=true;layout();save()}
 function go(n){
   if(!doc||!Number.isFinite(n))return;current=Math.round(Math.min(doc.numPages,Math.max(1,n)));jump.value=String(current);const page=pages[current-1];if(page)page.scrollIntoView({block:'start'});dirty=true;save();
 }
 function layout(){
   if(!doc||closed)return;revision++;observer?.disconnect();
   const top=pages[current-1];
   const aspect=meta.aspect||.72;const cropW=1-(margins[1]+margins[3])/100,cropH=1-(margins[0]+margins[2])/100;
   let w=Math.max(120,Math.min(viewport.clientWidth-38,1200))*zoom;
   if(fit==='page')w=Math.max(120,Math.min(viewport.clientWidth-38,(viewport.clientHeight-30)*aspect*cropW/cropH))*zoom;
   for(const p of pages){p.style.width=w+'px';p.style.height=(w/aspect*cropH/cropW)+'px';p.replaceChildren(el('span','v4-muted',tr('第 ','Page ')+p.dataset.page));p.dataset.rendered='';}
   observer=new IntersectionObserver(entries=>{
      for(const entry of entries){const p=entry.target;if(entry.isIntersecting){if(p.dataset.rendered)continue;const rev=revision;p.dataset.rendered='queued';serial=serial.catch(()=>{}).then(()=>render(p,rev));}else{
        p.dataset.rendered='';p.replaceChildren(el('span','v4-muted',tr('第 ','Page ')+p.dataset.page));
      }}
   },{root:viewport,rootMargin:'750px 0px',threshold:0});
   for(const p of pages)observer.observe(p);
   top?.scrollIntoView({block:'start'});
 }
 async function render(holder,rev){
    if(closed||rev!==revision||holder.dataset.rendered!=='queued')return;
    const n=Number(holder.dataset.page);try{
      const aspect=meta.aspect||.72;
      // Render in the same page box as the existing ink layer, with bounded pixel count.
      const cropW=1-(margins[1]+margins[3])/100;
      const W=Math.max(400,Math.min(2300,Math.round(holder.clientWidth*Math.min(devicePixelRatio||1,2)/cropW)));
      const H=Math.max(1,Math.min(3400,Math.round(W/aspect)));const WW=Math.round(H*aspect);
      const canvas=await renderPageToCanvas(doc,n,WW,H);
      if(closed||rev!==revision||holder.dataset.rendered!=='queued'){canvas.width=canvas.height=1;return}
      const ctx=canvas.getContext('2d');for(const s of marks.get(n)||[]){ctx.save();ctx.globalCompositeOperation=strokeLook(s).kind==='pen'?'source-over':'multiply';drawStroke(ctx,s,canvas.width,canvas.height);ctx.restore()}
      for(const note of notesOf(meta.id,meta).filter(x=>x.page===n)){
        ctx.fillStyle='#c7a14e';ctx.beginPath();ctx.arc(note.u*canvas.width,note.v*canvas.height,Math.max(8,canvas.width*.009),0,Math.PI*2);ctx.fill();
      }
      const left=Math.round(canvas.width*margins[3]/100),top=Math.round(canvas.height*margins[0]/100);
      const cw=Math.max(1,canvas.width-left-Math.round(canvas.width*margins[1]/100)),ch=Math.max(1,canvas.height-top-Math.round(canvas.height*margins[2]/100));
      let out=canvas;if(left||top||cw!==canvas.width||ch!==canvas.height){out=el('canvas');out.width=cw;out.height=ch;out.getContext('2d').drawImage(canvas,left,top,cw,ch,0,0,cw,ch);canvas.width=canvas.height=1}
      out.setAttribute('aria-label',tr('第 ','Page ')+n);holder.replaceChildren(out);holder.dataset.rendered='done';
    }catch(err){if(!closed&&rev===revision){holder.dataset.rendered='';holder.replaceChildren(el('p','v4-muted',String(err.message||err)));}}
 }
 function updateCurrent(){
   if(document.activeElement===jump)return;
   const box=viewport.getBoundingClientRect();const mid=box.top+box.height*.30;
   // Binary search by offset avoids inspecting hundreds of DOM rects on each scroll.
   let lo=0,hi=displayPages.length-1;
   while(lo<hi){const m=Math.floor((lo+hi)/2);if(displayPages[m].getBoundingClientRect().bottom<mid)lo=m+1;else hi=m;}
   if(pages.length){current=Number(displayPages[lo].dataset.page);if(document.activeElement!==jump)jump.value=String(current);dirty=true}
 }
 viewport.addEventListener('scroll',()=>{clearTimeout(scrollT);scrollT=setTimeout(()=>{updateCurrent();save()},180)},{passive:true});
 let resizeT;
 const resize=()=>{clearTimeout(resizeT);resizeT=setTimeout(layout,120)};
 window.addEventListener('resize',resize);
 dialog.addEventListener('close',()=>{closed=true;revision++;clearTimeout(scrollT);clearTimeout(resizeT);observer?.disconnect();window.removeEventListener('resize',resize);save();dialog.remove();active=null;serial.finally(()=>doc?.destroy()).catch(()=>{})},{once:true});
 document.body.append(dialog);dialog.showModal();
 try{
   const file=await store.getFile(meta.id);if(!file)throw Error(tr('原文件已缺失','Original PDF missing'));
   const opened=await openBookPdf(await file.arrayBuffer(),meta);if(closed){await opened.destroy();return}doc=opened;
   marks=app.reader.isOpen&&app.reader.meta.id===meta.id&&app.reader.ink?app.reader.ink.marks:await store.getMarks(meta.id);
   if(closed)return;
   jump.max=String(doc.numPages);current=Math.max(1,Math.min(doc.numPages,current));
   for(let n=1;n<=doc.numPages;n++){const p=el('section','v4-scroll-page');p.dataset.page=String(n);pages.push(p);}
   displayPages=meta.rtl?[...pages].reverse():pages;viewport.append(...displayPages);
   status.textContent=tr('滚动阅读 · 批注可查看，编辑请返回实体书页','Scroll reading · annotations visible; edit in physical book view');
   layout();dirty=true;save();
 }catch(err){if(!closed)status.textContent=String(err.message||err)}
}
export function bootV4Reader(){
 const original=Reader.prototype.open;
 Reader.prototype.open=function(entry,options){
   if(entry?.meta?.v4ReaderMode){const single=entry.meta.v4ReaderMode==='single';setPref('folio.pages',single?'single':'spread');setPref('folio.flat',single?'1':'0');applyPitchFromPref();}
   return original.call(this,entry,options);
 };
 whenApp(app=>{
  const inject=()=>{
   const bar=document.querySelector('#bar .cap:last-child');if(!bar||document.getElementById('v4-read-modes'))return;
   const group=el('div','v4-read-modes r');group.id='v4-read-modes';
   const modes=el('select');modes.setAttribute('aria-label',tr('阅读模式','Reading mode'));modes.append(option('',tr('阅读模式','Reading mode')),option('spread',tr('双页翻书','Book spread')),option('single',tr('单页平视','Single page')),option('scroll',tr('连续滚动','Scroll')));
   modes.onchange=()=>{const mode=modes.value;modes.value='';const r=app.reader;if(!r.isOpen)return;
      if(mode==='scroll'){openScrollReader(r.meta,app);return}
      setPageMode(mode);setFlat(mode==='single');r.meta.v4ReaderMode=mode;store.putBook(r.meta).catch(()=>{});
   };
   group.append(modes);bar.prepend(group);
  };inject();watchDom(inject);
 });
}
