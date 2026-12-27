import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const port=8765;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore'});
const errors=[];
let browser;
try{
 await delay(700);
 browser=await chromium.launch({executablePath:process.env.FOLIO_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1360,height:850},acceptDownloads:true});
 const page=await ctx.newPage();
 page.on('pageerror',err=>errors.push(err.message));
 page.on('dialog',d=>{if(d.type()==='confirm')d.accept();else if(d.type()==='prompt')d.accept('5,5,5,5');else d.dismiss()});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765')?r.continue():r.abort());
 await page.goto(`http://127.0.0.1:${port}/?dev`);
 await page.waitForFunction(()=>window.folio?.ui&&document.getElementById('v4-library'),null,{timeout:30000});
 await page.evaluate(async()=>{
   const {PDFDocument,StandardFonts}=await import('/vendor/pdf-lib/pdf-lib.esm.min.js');
   const doc=await PDFDocument.create();doc.setTitle('Research PDF');const font=await doc.embedFont(StandardFonts.Helvetica);
   for(let i=1;i<=8;i++){const p=doc.addPage([595,842]);p.drawText('Raman science fixture page '+i,{x:80,y:700,size:18,font});p.drawText('Reference line 520.7 inverse centimetres',{x:80,y:650,size:14,font})}
   const bytes=await doc.save();
   const {zip}=await import('/js/zip.js');
   const epub=await zip([
     {name:'mimetype',blob:new Blob(['application/epub+zip'])},
     {name:'META-INF/container.xml',blob:new Blob(['<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'])},
     {name:'content.opf',blob:new Blob(['<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>中文电子书</dc:title><dc:language>zh-CN</dc:language><dc:identifier id="id">fixture</dc:identifier></metadata><manifest><item id="c" href="chapter.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c"/></spine></package>'])},
     {name:'chapter.xhtml',blob:new Blob(['<html xmlns="http://www.w3.org/1999/xhtml"><head><title>测试</title></head><body><h1>第一章</h1><p>'+('中文阅读和段落排版。'.repeat(40))+'</p><p>第二段。</p></body></html>'])}
   ]);
   const pdfFile=new File([bytes],'Research PDF.pdf',{type:'application/pdf'});
   window.__testPDF=pdfFile;
   await window.folio.addFiles([pdfFile,new File([epub],'中文电子书.epub',{type:'application/epub+zip'}),new File(['# 中文学习笔记\n\n'+('显微拉曼实验记录。'.repeat(50))],'中文学习.md',{type:'text/markdown'})]);
 });
 await page.waitForFunction(()=>window.folio.metas.length===3,null,{timeout:90000});
 console.log('PASS: actual PDF, Chinese EPUB and Markdown import');
 const restored=await page.evaluate(async()=>{
   const app=window.folio,store=await import('/js/store.js');const b=app.metas.find(m=>m.title==='Research PDF');
   localStorage.setItem('folio.webdav.pass','PRIVATE_SENTINEL');localStorage.setItem('folio.webdav.remember','1');
   localStorage.setItem('folio.notes.'+b.id,JSON.stringify([{id:'n1',page:2,u:.3,v:.4,text:'中文唯一测试便签',updated:'2026-12-26T01:00:00Z'}]));
   const a={tool:'yellow',pts:[.2,.15,.5,.15],w:.02,t:'Raman excerpt'};
   const c={tool:'pen',pts:[.2,.5,.4,.5],w:.01};
   await store.putMarks(b.id,2,[a]);
   const backup=await import('/js/backup.js');const archive=await backup.makeBackup(app.metas);
   const opened=await backup.openBackup(archive);
   if(opened.lib.settings['folio.webdav.pass']!==undefined||opened.lib.settings['folio.webdav.remember']!==undefined)throw Error('secret exported');
   opened.lib.marks[b.id]=[[2,[a,c]]];
   // Existing library merge with a legacy credential setting must not overwrite local credential.
   opened.lib.settings['folio.webdav.pass']='LEGACY_BAD';
   opened.lib.settings['folio.notes.'+b.id]=JSON.stringify([{id:'n1',page:2,u:.3,v:.4,text:'中文唯一测试便签更新',updated:'2026-12-26T02:00:00Z'}]);
   await backup.restoreBackup(opened,app.metas);
   await backup.restoreBackup(opened,app.metas);
   const actualMarks=(await store.getMarks(b.id)).get(2);
   const actualNotes=JSON.parse(localStorage.getItem('folio.notes.'+b.id));
   window.__testBackupBytes=Array.from(new Uint8Array(await archive.arrayBuffer()));
   return {books:opened.lib.books.length,marks:actualMarks.length,note:actualNotes[0].text,credential:localStorage.getItem('folio.webdav.pass'),id:b.id};
 });
 assert.equal(restored.books,3);assert.equal(restored.marks,2);assert.equal(restored.note,'中文唯一测试便签更新');assert.equal(restored.credential,'PRIVATE_SENTINEL');
 console.log('PASS: archive includes 3 books, password excluded, legacy password not restored, marks merged idempotently');
 await page.click('#v4-library');
 await page.locator('dialog input[type=search]').fill('中文唯一测试便签更新');
 await page.waitForFunction(()=>document.querySelectorAll('.v4-book').length===1);
 await page.locator('.v4-book button', {hasText:'☆'}).click();
 await page.locator('dialog input[type=search]').fill('');
 await page.locator('dialog').getByText('列表',{exact:true}).click();
 assert.equal(await page.locator('.v4-books').getAttribute('data-view'),'list');
 await page.locator('dialog select').nth(1).selectOption('favorite');
 assert.equal(await page.locator('.v4-book').count(),1);
 await page.locator('dialog select').nth(1).selectOption('all');
 await page.locator('dialog').getByText('网格',{exact:true}).click();
 await page.screenshot({path:process.env.FOLIO_SCREENSHOT_DIR?process.env.FOLIO_SCREENSHOT_DIR+'/library.png':'/tmp/folio-v4-library.png'});
 console.log('PASS: notes search, favorite filter, grid/list');
 await page.locator('.v4-book').filter({hasText:'Research PDF'}).getByRole('button',{name:'滚动',exact:true}).click();
 await page.waitForSelector('.v4-scroll-page canvas',{timeout:30000});
 await page.locator('.v4-scroll-reader input[type=number]').fill('4');
 await page.locator('.v4-scroll-reader input[type=number]').press('Tab');
 await page.waitForFunction(()=>document.querySelector('.v4-scroll-page[data-page="4"] canvas'));
 await page.locator('.v4-scroll-reader').getByRole('button',{name:'裁边',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.v4-scroll-page[data-page="4"] canvas'));
 await page.screenshot({path:process.env.FOLIO_SCREENSHOT_DIR?process.env.FOLIO_SCREENSHOT_DIR+'/reader.png':'/tmp/folio-v4-reader.png'});
 await page.locator('.v4-scroll-reader').getByRole('button',{name:'关闭',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('.v4-scroll-reader'));
 console.log('PASS: lazy scroll view, exact page jump and manual crop');
 await page.click('#v4-notes');
 await page.waitForFunction(()=>document.querySelector('.v4-note-text')?.textContent?.includes('中文唯一测试便签更新')||[...document.querySelectorAll('.v4-note-text')].some(x=>x.textContent.includes('中文唯一测试便签更新')));
 const download=page.waitForEvent('download');
 await page.locator('dialog').getByRole('button',{name:'导出 Markdown'}).click();
 const md=await download;const stream=await md.createReadStream();let content='';for await(const chunk of stream)content+=chunk;
 assert.ok(content.includes('中文唯一测试便签更新'));assert.ok(content.includes('Raman excerpt'));
 await page.locator('dialog').getByRole('button',{name:'关闭',exact:true}).click();
 console.log('PASS: full-library Markdown export, actual excerpt and note');
 // Fresh context, restore the original archive; no real books or credentials used.
 const bytes=await page.evaluate(()=>window.__testBackupBytes);
 const fresh=await browser.newContext({viewport:{width:1100,height:720}});
 const target=await fresh.newPage();target.on('pageerror',e=>errors.push(e.message));target.on('dialog',d=>d.accept());await target.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765')?r.continue():r.abort());
 await target.goto(`http://127.0.0.1:${port}/?dev`);await target.waitForFunction(()=>window.folio?.ui);
 await target.evaluate(async b=>{await window.folio.bringBack(new File([new Uint8Array(b)],'fixture-backup.zip',{type:'application/zip'}))},bytes).catch(()=>{});
 await target.waitForFunction(()=>window.folio?.metas?.length===3,null,{timeout:60000});
 const check=await target.evaluate(()=>({credential:localStorage.getItem('folio.webdav.pass'),notes:Object.keys(localStorage).filter(x=>x.startsWith('folio.notes.')).map(x=>localStorage.getItem(x))}));
 assert.equal(check.credential,null);assert.ok(check.notes.some(n=>n.includes('中文唯一测试便签')));
 console.log('PASS: clean-profile restore includes all three books and correct note');
 // Confirm page reload persistence, with a narrower mobile viewport.
 await target.setViewportSize({width:420,height:780});
 await target.reload();await target.waitForFunction(()=>window.folio?.metas?.length===3);await target.click('#v4-library');
 assert.equal(await target.locator('.v4-book').count(),3);
 console.log('PASS: reload and narrow viewport library');
 assert.deepEqual(errors,[]);console.log('PASS: no uncaught browser errors');
}finally{await browser?.close();server.kill();}

// Keep the existing read-only CI workflow; run the V4.1 directional identity regression as part of its browser suite.
await import('./v41-reversal.mjs');
