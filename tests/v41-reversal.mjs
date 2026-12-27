import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin='http://127.0.0.1:8767';
const server=spawn('python3',['-m','http.server','8767','--bind','127.0.0.1'],{stdio:'ignore'});
let browser;
try{
 await delay(700);
 browser=await chromium.launch({executablePath:process.env.FOLIO_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await page.goto(origin+'/?dev');await page.waitForFunction(()=>window.folio?.ui);
 await page.evaluate(async()=>{
  const {PDFDocument,StandardFonts,rgb}=await import('/vendor/pdf-lib/pdf-lib.esm.min.js');
  const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);pdf.setTitle('Identity Fixture');
  for(let i=1;i<=6;i++){const p=pdf.addPage([400,600]);p.drawRectangle({x:0,y:0,width:400,height:600,color:i===2?rgb(1,.2,.2):i===5?rgb(.2,.2,1):rgb(.9,.9,.9)});p.drawText('PHYSICAL PAGE '+i,{x:50,y:390,font,size:18});}
  window.__fixture=new File([await pdf.save()],'Identity Fixture.pdf',{type:'application/pdf'});await folio.addFiles([window.__fixture]);
 });
 await page.waitForFunction(()=>folio.metas.length===1,{},{timeout:60000});
 const actual=await page.evaluate(async()=>{
  const store=await import('/js/store.js'), {notesOf}=await import('/js/sticky-notes.js'), {openBookPdf}=await import('/js/pdfdoc.js'), {markdownFor}=await import('/js/md-export.js');
  const b=folio.metas[0]; b.v4Page=2; b.openedAt=Date.now(); b.cut=1;b.from=1;b.spread=1;b.bookmarks=[1];b.flagNames={1:'BOOKMARK PHYSICAL 2'};await store.putBook(b);
  const records=[{id:'a',page:2,u:.3,v:.4,text:'NOTE PHYSICAL 2',updated:'2026-12-27T01:00:00Z'},{id:'b',page:5,u:.6,v:.5,text:'NOTE PHYSICAL 5',updated:'2026-12-27T01:00:00Z'}];
  localStorage.setItem('folio.notes.'+b.id,JSON.stringify(records));
  await store.putMarks(b.id,2,[{tool:'yellow',pts:[.2,.3,.4,.3],w:.02,t:'INK PHYSICAL 2'}]);
  await folio.turnBook(b.id);
  const m=folio.metas[0],notes=notesOf(m.id,m),marks=await store.getMarks(m.id);
  const doc=await openBookPdf(await (await store.getFile(m.id)).arrayBuffer(),m);
  const text=(await (await doc.getPage(5)).getTextContent()).items.map(x=>x.str).join(' ');await doc.destroy();
  const md=await markdownFor(m);const {pagesAt,fromOf}=await import('/js/leaves.js');

  return {turned:m.turned, v4Page:m.v4Page,notes:notes.map(n=>[n.id,n.page,n.sourcePage]),ink:marks.get(5)?.[0]?.t, text,md,bookmark:Object.values(m.flagNames||{}),bookmarkPages:pagesAt(fromOf(m),m.pages,m.bookmarks[0])};
 });
 assert.equal(actual.turned,6);assert.equal(actual.v4Page,5);assert.deepEqual(actual.notes,[['a',5,2],['b',2,5]]);assert.equal(actual.ink,'INK PHYSICAL 2');assert.ok(actual.text.includes('PHYSICAL PAGE 2'));assert.ok(actual.md.includes('p. 5: NOTE PHYSICAL 2'));assert.deepEqual(actual.bookmark,['BOOKMARK PHYSICAL 2']);assert.ok(Object.values(actual.bookmarkPages).includes(5));
 console.log('PASS: reversal preserves original PDF page, note, ink, saved place, Markdown');
 await page.click('#v4-library');await page.locator('.v4-book').getByRole('button',{name:'滚动',exact:true}).click();
 await page.locator('.v4-scroll-reader input[type=number]').fill('5');await page.locator('.v4-scroll-reader input[type=number]').press('Tab');
 await page.waitForFunction(()=>document.querySelector('.v4-scroll-page[data-page="5"] canvas'),null,{timeout:30000});
 const pixels=await page.evaluate(()=>{const c=document.querySelector('.v4-scroll-page[data-page="5"] canvas');return [...c.getContext('2d').getImageData(3,3,1,1).data]});
 assert.ok(pixels[0]>pixels[2]*2,JSON.stringify(pixels));
 await page.locator('.v4-scroll-reader').getByRole('button',{name:'关闭',exact:true}).click();
 console.log('PASS: actual scroll canvas uses the same labelled physical page');
 await page.reload();await page.waitForFunction(()=>folio.metas?.length===1);
 assert.deepEqual(await page.evaluate(async()=>{const {notesOf}=await import('/js/sticky-notes.js');return notesOf(folio.metas[0].id).map(n=>n.page)}),[5,2]);
 const bytes=await page.evaluate(async()=>{const {makeBackup}=await import('/js/backup.js');return Array.from(new Uint8Array(await (await makeBackup(folio.metas)).arrayBuffer()))});
 const original=await page.evaluate(async()=>{const s=await import('/js/store.js');return Array.from(new Uint8Array(await (await s.getFile(folio.metas[0].id)).arrayBuffer()))});
 const other=await browser.newContext({viewport:{width:1280,height:800}});const target=await other.newPage();target.on('pageerror',e=>errors.push(e.message));
 await target.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());await target.goto(origin+'/?dev');await target.waitForFunction(()=>folio?.ui);
 await target.evaluate(async bytes=>{await folio.addFiles([new File([new Uint8Array(bytes)],'Identity Fixture.pdf',{type:'application/pdf'})]);},original);await target.waitForFunction(()=>folio.metas.length===1,null,{timeout:60000});
 const result=await target.evaluate(async bytes=>{
  const back=await import('/js/backup.js'),store=await import('/js/store.js'), {notesOf}=await import('/js/sticky-notes.js');
  const m=folio.metas[0];const input=await back.openBackup(new File([new Uint8Array(bytes)],'b.zip'));const id=input.lib.books[0].id;
  const a=await back.restoreBackup(input,folio.metas);await back.restoreBackup(input,folio.metas);
  return {distinct:id!==m.id,joined:a.joined,conflicts:a.conflicts,notes:notesOf(m.id,m).map(n=>[n.id,n.page,n.sourcePage]),ink:(await store.getMarks(m.id)).get(2)?.map(n=>n.t),turned:!!m.turned};
 },bytes);
 assert.equal(result.distinct,true);assert.equal(result.joined,1);assert.deepEqual(result.conflicts,[]);assert.deepEqual(result.notes,[['a',2,2],['b',5,5]]);assert.deepEqual(result.ink,['INK PHYSICAL 2']);assert.equal(result.turned,false);
 console.log('PASS: reload and opposite-order restore to independently imported PDF, idempotent ink and notes');
 assert.deepEqual(errors,[]);
} finally {await browser?.close();server.kill()}
