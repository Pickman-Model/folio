import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const {chromium}=createRequire(import.meta.url)('playwright');
const port=8766,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore'});
let browser;
try{
 await delay(700);
 browser=await chromium.launch({executablePath:process.env.FOLIO_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await page.goto(origin+'/');
 await page.waitForFunction(()=>window.folio?.ui&&navigator.serviceWorker.controller,null,{timeout:120000});
 const cache=await page.evaluate(async()=>{
  const keys=await caches.keys();const name=keys.find(n=>n.startsWith('folio-'));
  const c=await caches.open(name);
  const requests=await c.keys();
  return {name,count:requests.length,hasReader:!!await c.match(new URL('js/v4-reader.js',location.href)),hasPdfLib:!!await c.match(new URL('vendor/pdf-lib/pdf-lib.esm.min.js',location.href)),hasCMaps:requests.some(x=>x.url.endsWith('.bcmap'))};
 });
 assert.ok(cache.hasReader&&cache.hasPdfLib&&cache.hasCMaps);assert.ok(cache.count>=350);console.log('PASS: complete offline cache',cache.count);
 await page.evaluate(async()=>{
  const {PDFDocument,StandardFonts}=await import('/vendor/pdf-lib/pdf-lib.esm.min.js');const pdf=await PDFDocument.create();pdf.setTitle('Long fixture');const font=await pdf.embedFont(StandardFonts.Helvetica);
  for(let i=1;i<=90;i++){const p=pdf.addPage([595,842]);p.drawText('Research document page '+i,{x:80,y:650,size:18,font})}
  await window.folio.addFiles([new File([await pdf.save()],'Long fixture.pdf',{type:'application/pdf'})]);
 });
 await page.waitForFunction(()=>window.folio.metas.length===1,null,{timeout:60000});
 await ctx.setOffline(true);await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.folio?.metas?.length===1,null,{timeout:60000});
 await page.click('#v4-library');await page.locator('.v4-book').getByRole('button',{name:'滚动',exact:true}).click();
 await page.waitForSelector('.v4-scroll-page canvas',{timeout:30000});
 assert.equal(await page.locator('.v4-scroll-page').count(),90);
 await page.locator('.v4-scroll-reader input[type=number]').fill('80');
 await page.locator('.v4-scroll-reader input[type=number]').press('Enter');
 await page.waitForFunction(()=>document.querySelector('.v4-scroll-reader input[type=number]')?.value==='80'&&document.querySelector('.v4-scroll-page[data-page="80"] canvas'),null,{timeout:30000});
 assert.ok(await page.locator('.v4-scroll-page canvas').count()<15);
 await page.locator('.v4-scroll-reader').getByRole('button',{name:'沉浸',exact:true}).click();
 assert.equal(await page.locator('.v4-scroll-reader>.v4-controls').isVisible(),false);
 await page.locator('.v4-scroll-reader').getByRole('button',{name:'退出沉浸',exact:true}).click();
 assert.equal(await page.locator('.v4-scroll-reader>.v4-controls').isVisible(),true);
 await page.locator('.v4-scroll-reader').getByRole('button',{name:'关闭',exact:true}).click();
 console.log('PASS: reload offline, open a stored 90-page PDF and jump to page 80 with bounded active canvases');
 assert.deepEqual(errors,[]);console.log('PASS: no uncaught errors in offline mode');
} finally {await browser?.close();server.kill()}
