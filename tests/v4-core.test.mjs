import {test} from 'node:test';
import assert from 'node:assert/strict';
import {portableSettings, mergeStrokes, mergeNotes, previewRestore, libraryFilter, readingProgress, validMargins, versionedName} from '../js/v4-core.js';
import {zip, unzip} from '../js/zip.js';

test('backup removes credential and connection settings even from a legacy archive',()=>{
  const settings = {'folio.lang':'zh-CN','folio.webdav.pass':'SENTINEL','folio.webdav.remember':'1','folio.gdrive.client':'id','folio.future.token':'private','folio.notes.b1':'[]','folio.sort':'recent'};
  assert.deepEqual(portableSettings(settings),{'folio.lang':'zh-CN','folio.notes.b1':'[]','folio.sort':'recent'});
});
test('merge preserves distinct marks on the same page and is idempotent',()=>{
  const a={tool:'pen',pts:[0,0,.1,.1]}, b={tool:'pen',pts:[.2,.2,.3,.3]};
  assert.deepEqual(mergeStrokes([a],[a,b]),[a,b]);
  assert.deepEqual(mergeStrokes([a,b],[a,b]),[a,b]);
});
test('note edit and deletion win over older backup',()=>{
  const old={id:'x',page:1,text:'old',updated:'2026-01-01T00:00:00Z'};
  const edit={...old,text:'new',updated:'2026-01-02T00:00:00Z'};
  const deleted={id:'x',deleted:true,updated:'2026-01-03T00:00:00Z'};
  assert.deepEqual(mergeNotes([old],[edit]),[edit]);
  assert.deepEqual(mergeNotes([deleted],[old]),[deleted]);
  assert.deepEqual(mergeNotes([edit],[deleted]),[deleted]);
});
test('preview distinguishes matching books, new books, and source-only missing PDFs',()=>{
  const lib={books:[{id:'a',fingerprint:'f',file:'a.pdf'},{id:'b',file:'b.pdf'},{id:'c',made:{src:'c.md'}}],marks:{a:[[1,[{}]]]},settings:{'folio.notes.a':'[{"id":"n"}]'}};
  const p=previewRestore(lib,new Map([['b.pdf',new Blob(['pdf'])],['c.md',new Blob(['markdown'])]]),[{id:'local',fingerprint:'f'}]);
  assert.deepEqual([p.added,p.joined,p.missing,p.annotations,p.notes],[1,1,1,1,1]);
});
test('metadata and notes are searchable and smart shelf filter is independent',()=>{
  const books=[{id:'a',title:'显微 拉曼',tags:['科研'],favorite:true},{id:'b',title:'English',openedAt:1,pages:10,spread:2}];
  assert.deepEqual(libraryFilter(books,{query:'显微拉曼',mode:'favorite'}).map(x=>x.id),['a']);
  assert.deepEqual(libraryFilter(books,{query:'中文便签',mode:'all',notes:{b:[{text:'中文便签'}]}}).map(x=>x.id),['b']);
  assert.equal(readingProgress({pages:10,spread:3,openedAt:1}),60);
});
test('manual crop never allows invalid or excessive margins',()=>{
  assert.deepEqual(validMargins([10,10,10,10]),[10,10,10,10]);
  assert.equal(validMargins([50,0,50,0]),null);
  assert.equal(validMargins([NaN,0,0,0]),null);
});
test('versioned snapshot names preserve original extension',()=>{
  assert.equal(versionedName('Folio/folio-backup.zip',new Date('2026-12-26T00:00:00.000Z'),'abc'),'Folio/folio-backup-20261226T000000Z-abc.zip');
});
test('corrupt stored payload is rejected by verified unzip',async()=>{
  const blob=await zip([{name:'data.txt',blob:new Blob(['hello'])}]);
  const bytes=new Uint8Array(await blob.arrayBuffer()); bytes[38]^=1; // 30-byte header + 8-byte name
  await assert.rejects(()=>unzip(new Blob([bytes]),{verify:true}),/checksum/i);
});

test('recent shelf excludes unread, and RTL progress follows reading direction',()=>{
 assert.deepEqual(libraryFilter([{id:'a'},{id:'b',openedAt:10}],{mode:'recent'}).map(m=>m.id),['b']);
 assert.equal(readingProgress({pages:10,v4Page:8,rtl:true,openedAt:1}),30);
});
test('ZIP directory count mismatch is rejected before import',async()=>{
 const b=await zip([{name:'a',blob:new Blob(['x'])}]);
 const bytes=new Uint8Array(await b.arrayBuffer());new DataView(bytes.buffer).setUint16(bytes.length-22+10,2,true);
 await assert.rejects(()=>unzip(new Blob([bytes]),{verify:true}),/directory entry count/i);
});
test('Chinese paragraph choices change actual typesetting geometry, not only labels',async()=>{
 const {lookFor}=await import('../js/type/styles.js');
 const story={han:true,blocks:[]};
 const indent=lookFor({style:'novel',zhParagraph:'indent'},story);
 const spaced=lookFor({style:'novel',zhParagraph:'spaced'},story);
 const compact=lookFor({style:'novel',zhParagraph:'compact'},story);
 assert.equal(indent.indent,2);assert.equal(spaced.indent,0);assert.ok(spaced.apart>0);
 assert.equal(compact.indent,0);assert.equal(compact.apart,0);
});

test('PDF page identity survives reversal, external cover, and roundtrip',async()=>{
 const {pdfCount,notesInOrder,rebasePage}=await import('../js/v4-core.js');
 const normal={pages:6}, reverse={pages:5,turned:6,rtl:true};
 assert.equal(pdfCount(reverse),6);
 assert.equal(rebasePage(2,normal,reverse),5);
 assert.equal(rebasePage(5,reverse,normal),2);
 const raw=[{id:'a',page:2,text:'physical 2'},{id:'b',page:5,text:'physical 5'},{id:'d',deleted:true}];
 const mapped=notesInOrder(raw,normal,reverse);
 assert.deepEqual(mapped.map(n=>[n.id,n.page,n.sourcePage]),[['a',5,2],['b',2,5],['d',undefined,undefined]]);
 assert.deepEqual(notesInOrder(mapped,reverse,normal).map(n=>n.page),[2,5,undefined]);
 assert.equal(rebasePage(9,normal,reverse),null);
 assert.equal(rebasePage(2,normal,{pages:7}),null);
});

test('previous study typesetting preset remains selectable',async()=>{
 const {lookFor}=await import('../js/type/styles.js');
 const look=lookFor({style:'study'},{han:true,blocks:[]});
 assert.equal(look.id,'study');
 assert.deepEqual(look.page,[148,215]);
});

test('web and desktop Google Drive share one folder and backup name',async()=>{
  const {readFile}=await import('node:fs/promises');
  const src=await readFile(new URL('../js/cloud-sync.js', import.meta.url),'utf8');
  assert.match(src,/folder: 'Folio'/);
  assert.match(src,/latest: 'folio-backup.zip'/);
  assert.match(src,/history: 'folio-backup-'/);
  assert.equal(src.includes("name: 'folio-backup.zip'"),false);
  const web=await readFile(new URL('../js/google-web-oauth.js', import.meta.url),'utf8');
  assert.match(web,/FOLIO_GOOGLE_WEB_CLIENT_ID/);
  assert.equal(/CLIENT_SECRET|client_secret/.test(web),false);
});

test('typeset note coordinates require exactly the same rendered PDF bytes',async()=>{
 const {samePdf}=await import('../js/v4-core.js');
 assert.equal(await samePdf(new Blob(['page A']),new Blob(['page A'])),true);
 assert.equal(await samePdf(new Blob(['page A']),new Blob(['page B'])),false);
 assert.equal(await samePdf(new Blob(['page A']),null),false);
});
