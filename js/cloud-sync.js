// Cloud backup: WebDAV and Google Drive. Reuses Folio's ZIP backup; no secrets live in the repo.

import { makeBackup } from './backup.js';
import { versionedName } from './v4-core.js';
import { bytesLabel, pref, setPref, t, timeLabel, toast, whenApp, watchDom } from './fork-kit.js';
import { FOLIO_GOOGLE_WEB_CLIENT_ID } from './google-web-oauth.js';

// Shared by the website and the desktop app: same folder, latest ZIP, and history names.
export const DRIVE_LAYOUT = {
  folder: 'Folio',
  latest: 'folio-backup.zip',
  history: 'folio-backup-',
};

const DAV = {
  url: 'folio.webdav.url',
  user: 'folio.webdav.user',
  pass: 'folio.webdav.pass',
  path: 'folio.webdav.path',
  remember: 'folio.webdav.remember',
};
const GD = { client: 'folio.gdrive.client' };
const sessionPass = { value: '' };
let driveToken = '';

function desktopGoogle() {
  return window.folioDesktop && window.folioDesktop.google ? window.folioDesktop.google : null;
}

function bundledWebClient() {
  return String(FOLIO_GOOGLE_WEB_CLIENT_ID || '').trim();
}

function webClientId() {
  return pref(GD.client, '').trim() || bundledWebClient();
}

function davConf() {
  return {
    url: pref(DAV.url, 'https://dav.jianguoyun.com/dav/').trim(),
    user: pref(DAV.user, '').trim(),
    pass: pref(DAV.remember, '0') === '1' ? pref(DAV.pass, '') : sessionPass.value,
    path: pref(DAV.path, 'Folio/folio-backup.zip').replace(/^\/+/, ''),
    remember: pref(DAV.remember, '0') === '1',
  };
}

function davHref(conf, extra = '') {
  const base = conf.url.replace(/\/+$/, '') + '/';
  return base + extra.replace(/^\/+/, '');
}

function corsHint(err) {
  const msg = String((err && err.message) || err || '');
  if (/Failed to fetch|NetworkError|CORS|TypeError/i.test(msg)) {
    return t('The browser blocked this request (CORS). Use a WebDAV host that allows this site, or download the backup and upload it yourself.');
  }
  return msg;
}

async function davFetch(conf, url, opt = {}) {
  if (new URL(url).protocol !== 'https:' && new URL(url).hostname !== 'localhost' && new URL(url).hostname !== '127.0.0.1') throw new Error('WebDAV requires HTTPS');
  const headers = new Headers(opt.headers || {});
  headers.set('Authorization', 'Basic ' + btoa(unescape(encodeURIComponent(`${conf.user}:${conf.pass}`))));
  const res = await fetch(url, { ...opt, headers, mode: 'cors' });
  return res;
}

async function ensureDavDir(conf) {
  const parts = conf.path.split('/').slice(0, -1).filter(Boolean);
  let acc = '';
  for (const p of parts) {
    acc += p + '/';
    const res = await davFetch(conf, davHref(conf, acc), { method: 'MKCOL' });
    if (![200, 201, 204, 405, 409].includes(res.status) && res.status !== 301) {
      if (res.status === 401 || res.status === 403) throw new Error(t('WebDAV login failed'));
    }
  }
}

async function davStat(conf) {
  const res = await davFetch(conf, davHref(conf, conf.path), {
    method: 'PROPFIND',
    headers: { Depth: '0', 'Content-Type': 'application/xml' },
    body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getlastmodified/><d:getcontentlength/></d:prop></d:propfind>',
  });
  if (res.status === 404) return null;
  if (!res.ok && res.status !== 207) throw new Error(`${t('WebDAV error')} ${res.status}`);
  const xml = await res.text();
  const time = (/<(?:\w+:)?getlastmodified[^>]*>([^<]+)/i.exec(xml) || [])[1] || '';
  const size = Number((/<(?:\w+:)?getcontentlength[^>]*>([^<]+)/i.exec(xml) || [])[1] || 0);
  return { time, size };
}

async function makeLocalBackup() {
  const app = window.folio;
  app.saveNow();
  return makeBackup(app.metas, (i, n, title) => toast(title || 'Backup', 60000, (i + 0.5) / n));
}

async function restoreFromBlob(blob) {
  const file = new File([blob], 'folio-backup.zip', { type: 'application/zip' });
  await window.folio.bringBack(file);
}

function setStatus(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setBadge(id, state, label) {
  const el = document.getElementById(id);
  if (!el) return;
  el.dataset.state = state;
  el.textContent = label;
}

async function refreshDavStatus() {
  const conf = davConf();
  if (!conf.url || !conf.user || !conf.pass) {
    setBadge('dav-badge', 'idle', t('Not connected'));
    setStatus('dav-status', t('Fill in the WebDAV server, user name and password.'));
    return;
  }
  try {
    const st = await davStat(conf);
    setBadge('dav-badge', 'on', t('Connected'));
    setStatus('dav-status', st ? `${t('Cloud backup')}: ${timeLabel(st.time)} · ${bytesLabel(st.size)}` : t('No cloud backup yet'));
  } catch (err) {
    setBadge('dav-badge', 'warn', t('Not connected'));
    setStatus('dav-status', corsHint(err));
  }
}

async function testDav() {
  const conf = davConf();
  if (!conf.url || !conf.user || !conf.pass) return toast('Fill in the WebDAV server, user name and password.', 3000);
  try {
    const res = await davFetch(conf, davHref(conf), { method: 'PROPFIND', headers: { Depth: '0' } });
    if (res.status === 401 || res.status === 403) throw new Error(t('WebDAV login failed'));
    if (!res.ok && res.status !== 207) throw new Error(`${t('WebDAV error')} ${res.status}`);
    toast('WebDAV connection works', 2000);
    refreshDavStatus();
  } catch (err) {
    toast(corsHint(err), 6000);
  }
}

async function uploadDav() {
  const conf = davConf();
  if (!conf.url || !conf.user || !conf.pass) return toast('Fill in the WebDAV server, user name and password.', 3000);
  try {
    toast('Uploading backup…', 60000, 0.1);
    await ensureDavDir(conf);
    const file = await makeLocalBackup();
    // Preserve a uniquely named historical snapshot before changing the latest pointer.
    const snap = versionedName(conf.path,new Date(),crypto.randomUUID().slice(0,8));
    const history = await davFetch(conf,davHref(conf,snap),{method:'PUT',headers:{'Content-Type':'application/zip','If-None-Match':'*'},body:file});
    if(!history.ok)throw new Error('Could not preserve backup history: '+history.status);
    const res = await davFetch(conf, davHref(conf, conf.path), { method: 'PUT', headers: { 'Content-Type': 'application/zip' }, body: file });
    if (!res.ok) throw new Error(`${t('WebDAV error')} ${res.status}`);
    toast('Backup uploaded', 2200);
    refreshDavStatus();
  } catch (err) {
    toast(corsHint(err), 7000);
  }
}

async function davHistory() {
  const conf=davConf();
  if(!conf.url||!conf.user||!conf.pass)return toast('Fill in the WebDAV server, user name and password.',3000);
  try {
    const dir=conf.path.split('/').slice(0,-1).join('/');
    const base=conf.path.split('/').pop().replace(/\.zip$/i,'');
    const res=await davFetch(conf,davHref(conf,dir?dir+'/':''),{method:'PROPFIND',headers:{Depth:'1','Content-Type':'application/xml'},body:'<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getlastmodified/><d:getcontentlength/></d:prop></d:propfind>'});
    if(!res.ok&&res.status!==207)throw Error('WebDAV '+res.status);
    const xml=new DOMParser().parseFromString(await res.text(),'application/xml');
    const server=new URL(davHref(conf,dir?dir+'/':''));
    const files=[...xml.getElementsByTagNameNS('*','href')].map(x=>{
      try{return new URL(x.textContent,server)}catch{return null}
    }).filter(u=>u&&u.origin===server.origin&&u.pathname.startsWith(server.pathname))
    .filter(u=>{const name=decodeURIComponent(u.pathname.split('/').pop());return name.startsWith(base+'-')&&name.endsWith('.zip')})
    .sort((a,b)=>b.pathname.localeCompare(a.pathname));
    const selected=await chooseSnapshot(files.map(u=>({label:decodeURIComponent(u.pathname.split('/').pop()),value:u.href})));
    if(!selected)return;
    const got=await davFetch(conf,selected,{method:'GET'});if(!got.ok)throw Error('WebDAV '+got.status);
    await restoreFromBlob(await got.blob());
  }catch(e){toast(corsHint(e),6000)}
}
function chooseSnapshot(items) {
  if(!items.length){toast(t('No backup history'),3000);return Promise.resolve(null)}
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');dialog.className='v4-dialog';
    const title=document.createElement('h2');title.textContent=t('Backup history');dialog.append(title);
    const list=document.createElement('div');list.className='v4-history';
    for(const item of items){const b=document.createElement('button');b.className='btn';b.textContent=item.label;b.onclick=()=>{resolve(item.value);dialog.close()};list.append(b)}
    const close=document.createElement('button');close.className='btn';close.textContent=t('Cancel');close.onclick=()=>dialog.close();
    dialog.append(list,close);document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();resolve(null)},{once:true});dialog.showModal();
  });
}

async function downloadDav() {
  const conf = davConf();
  if (!conf.url || !conf.user || !conf.pass) return toast('Fill in the WebDAV server, user name and password.', 3000);
  try {
    toast('Downloading backup…', 60000, 0.2);
    const res = await davFetch(conf, davHref(conf, conf.path), { method: 'GET' });
    if (!res.ok) throw new Error(`${t('WebDAV error')} ${res.status}`);
    await restoreFromBlob(await res.blob());
  } catch (err) {
    toast(corsHint(err), 7000);
  }
}

function loadGis() {
  if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(t('Could not load Google sign-in')));
    document.head.append(s);
  });
}

async function driveAuth() {
  const native = desktopGoogle();
  if (native) {
    const st = await native.status();
    if (!st || !st.configured) throw new Error(t('Google Drive sign-in is not configured on this desktop build'));
    if (!st.signedIn) await native.connect();
    driveToken = await native.accessToken();
    if (!driveToken) throw new Error(t('Connect Google Drive to see the latest backup.'));
    return driveToken;
  }
  const client = webClientId();
  if (!client) throw new Error(t('Enter a Google OAuth Client ID first'));
  await loadGis();
  driveToken = await new Promise((resolve, reject) => {
    const clientToken = window.google.accounts.oauth2.initTokenClient({
      client_id: client,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: (resp) => {
        if (resp.error) reject(new Error(resp.error));
        else resolve(resp.access_token);
      },
    });
    clientToken.requestAccessToken({ prompt: driveToken ? '' : 'consent' });
  });
  return driveToken;
}

async function driveApi(path, opt = {}) {
  if (!driveToken) await driveAuth();
  const headers = new Headers(opt.headers || {});
  headers.set('Authorization', 'Bearer ' + driveToken);
  const res = await fetch('https://www.googleapis.com' + path, { ...opt, headers });
  if (res.status === 401) {
    driveToken = '';
    const native = desktopGoogle();
    if (native) driveToken = await native.accessToken({ refresh: true });
    if (!driveToken) await driveAuth();
    headers.set('Authorization', 'Bearer ' + driveToken);
    return fetch('https://www.googleapis.com' + path, { ...opt, headers });
  }
  return res;
}

async function driveFolder() {
  const q = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${DRIVE_LAYOUT.folder}' and trashed=false`);
  const res = await driveApi(`/drive/v3/files?q=${q}&fields=files(id,name)`);
  const data = await res.json();
  if (data.files && data.files[0]) return data.files[0].id;
  const made = await driveApi('/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: DRIVE_LAYOUT.folder, mimeType: 'application/vnd.google-apps.folder' }),
  });
  const folder = await made.json();
  if (!folder.id) throw new Error(t('Could not create the Folio folder in Google Drive'));
  return folder.id;
}

async function driveFile() {
  const folder = await driveFolder();
  const q = encodeURIComponent(`name='${DRIVE_LAYOUT.latest}' and '${folder}' in parents and trashed=false`);
  const res = await driveApi(`/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,size)`);
  const data = await res.json();
  return { folder, file: data.files && data.files[0] };
}

async function refreshDriveStatus() {
  const native = desktopGoogle();
  if (native) {
    try {
      const st = await native.status();
      const connect = document.getElementById('gd-connect');
      const disconnect = document.getElementById('gd-disconnect');
      if (connect) connect.hidden = !!(st && st.signedIn);
      if (disconnect) disconnect.hidden = !(st && st.signedIn);
      if (!st || !st.configured) {
        setBadge('gd-badge', 'idle', t('Not connected'));
        setStatus('gd-status', t('Google Drive sign-in is not configured on this desktop build'));
        return;
      }
      if (!st.signedIn) {
        setBadge('gd-badge', 'idle', t('Not connected'));
        setStatus('gd-status', t('Connect Google Drive to see the latest backup.'));
        return;
      }
      driveToken = await native.accessToken();
      const who = st.account ? `${t('Signed in as')} ${st.account}. ` : `${t('Google Drive connected')}. `;
      setBadge('gd-badge', 'on', t('Connected'));
      try {
        const { file } = await driveFile();
        setStatus('gd-status', who + (file ? `${t('Cloud backup')}: ${timeLabel(file.modifiedTime)} · ${bytesLabel(Number(file.size || 0))}` : t('No cloud backup yet')));
      } catch (err) {
        setStatus('gd-status', who + String(err.message || err));
      }
    } catch (err) {
      setBadge('gd-badge', 'warn', t('Not connected'));
      setStatus('gd-status', String(err.message || err));
    }
    return;
  }
  if (!webClientId()) {
    setBadge('gd-badge', 'idle', t('Not connected'));
    setStatus('gd-status', t('Enter a Google OAuth Client ID first'));
    return;
  }
  if (!driveToken) {
    setBadge('gd-badge', 'idle', t('Not connected'));
    setStatus('gd-status', t('Connect Google Drive to see the latest backup.'));
    return;
  }
  try {
    const { file } = await driveFile();
    setBadge('gd-badge', 'on', t('Connected'));
    setStatus('gd-status', file ? `${t('Cloud backup')}: ${timeLabel(file.modifiedTime)} · ${bytesLabel(Number(file.size || 0))}` : t('No cloud backup yet'));
  } catch (err) {
    setBadge('gd-badge', 'warn', t('Not connected'));
    setStatus('gd-status', String(err.message || err));
  }
}

async function connectDrive() {
  try {
    const native = desktopGoogle();
    if (native) {
      const id = document.getElementById('gd-desk-client');
      const secret = document.getElementById('gd-desk-secret');
      if (id) await native.setCustomCredentials({ clientId: id.value.trim(), clientSecret: secret ? secret.value.trim() : '' });
      await native.connect();
    } else {
      await driveAuth();
    }
    toast('Google Drive connected', 2000);
    refreshDriveStatus();
  } catch (err) {
    toast(String(err.message || err), 5000);
  }
}

async function disconnectDrive() {
  const native = desktopGoogle();
  if (!native) return;
  await native.disconnect();
  driveToken = '';
  toast('Google Drive disconnected', 2000);
  refreshDriveStatus();
}

async function uploadDrive() {
  try {
    toast('Uploading backup…', 60000, 0.1);
    const file = await makeLocalBackup();
    const { folder, file: existing } = await driveFile();
    const snap=versionedName(DRIVE_LAYOUT.latest,new Date(),crypto.randomUUID().slice(0,8));
    const history=await driveApi('/drive/v3/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:snap,parents:[folder]})});
    if(!history.ok)throw new Error('Could not create backup history');
    const hist=await history.json();if(!hist.id)throw new Error('Missing historical file id');
    const snapshot=await driveApi(`/upload/drive/v3/files/${hist.id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/zip'},body:file});
    if(!snapshot.ok)throw Error('Could not upload backup history');
    let id = existing && existing.id;
    if (!id) {
      const made = await driveApi('/drive/v3/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: DRIVE_LAYOUT.latest, parents: [folder] }),
      });
      const created = await made.json();
      id = created.id;
    }
    if (!id) throw new Error(t('Google Drive error'));
    const res = await driveApi(`/upload/drive/v3/files/${id}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/zip' },
      body: file,
    });
    if (!res.ok) throw new Error(`${t('Google Drive error')} ${res.status}`);
    toast('Backup uploaded', 2200);
    refreshDriveStatus();
  } catch (err) {
    toast(String(err.message || err), 6000);
  }
}

async function driveHistory(){
  try{
    const folder=await driveFolder();
    const q=encodeURIComponent(`name contains '${DRIVE_LAYOUT.history}' and '${folder}' in parents and trashed=false`);
    const found=[];
    let pageToken='';
    do {
      const resp=await driveApi(`/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,size)&pageSize=100&orderBy=createdTime%20desc${pageToken?'&pageToken='+encodeURIComponent(pageToken):''}`);
      if(!resp.ok)throw Error('Google Drive '+resp.status);
      const batch=await resp.json();found.push(...(batch.files||[]).filter(f=>Number(f.size)>0&&f.name.endsWith('.zip')));
      pageToken=batch.nextPageToken||'';
    }while(pageToken);
    const id=await chooseSnapshot(found.map(f=>({label:f.name,value:f.id})));
    if(!id)return;const resp=await driveApi(`/drive/v3/files/${id}?alt=media`);if(!resp.ok)throw Error('Google Drive '+resp.status);
    await restoreFromBlob(await resp.blob());
  }catch(e){toast(String(e.message||e),6000)}
}

async function downloadDrive() {
  try {
    toast('Downloading backup…', 60000, 0.2);
    const { file } = await driveFile();
    if (!file) throw new Error(t('No cloud backup yet'));
    const res = await driveApi(`/drive/v3/files/${file.id}?alt=media`);
    if (!res.ok) throw new Error(`${t('Google Drive error')} ${res.status}`);
    await restoreFromBlob(await res.blob());
  } catch (err) {
    toast(String(err.message || err), 6000);
  }
}

function field(id, label, type, value, placeholder = '') {
  const wrap = document.createElement('label');
  wrap.className = 'fork-field';
  wrap.innerHTML = `<span>${label}</span>`;
  const input = document.createElement('input');
  input.id = id;
  input.type = type;
  input.value = value;
  input.placeholder = placeholder;
  input.autocomplete = type === 'password' ? 'current-password' : 'off';
  wrap.append(input);
  return wrap;
}

function btn(id, label, kind = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = kind ? `btn ${kind}` : 'btn';
  b.id = id;
  b.textContent = label;
  return b;
}

function cloudHead(title, badgeId) {
  const head = document.createElement('div');
  head.className = 'cloud-head';
  const h = document.createElement('h4');
  h.textContent = title;
  const badge = document.createElement('span');
  badge.className = 'cloud-badge';
  badge.id = badgeId;
  badge.dataset.state = 'idle';
  badge.textContent = t('Not connected');
  head.append(h, badge);
  return head;
}

function chosenProvider() {
  const saved = pref('folio.cloud.provider', '');
  if (saved === 'webdav' || saved === 'drive') return saved;
  const conf = davConf();
  return conf.user ? 'webdav' : 'drive';
}

function showProvider(which) {
  const box = document.getElementById('cloud-sync');
  if (!box) return;
  box.dataset.provider = which;
  for (const tab of box.querySelectorAll('[data-cloud]')) {
    const on = tab.dataset.cloud === which;
    tab.setAttribute('aria-selected', String(on));
    tab.setAttribute('aria-checked', String(on));
  }
  for (const pane of box.querySelectorAll('[data-cloud-pane]')) pane.hidden = pane.dataset.cloudPane !== which;
}

function polishLowerSettings(pane) {
  const cloud = document.getElementById('cloud-sync');
  if (!pane || !cloud) return;
  const storage = pane.querySelector('#st-storage')?.closest('section');
  const desktop = pane.querySelector('#st-desktop')?.closest('section');
  const about = pane.querySelector('#v4-about');
  if (storage && !storage.id) storage.id = 'st-local-data';
  if (storage && storage.previousElementSibling !== cloud) cloud.after(storage);
  if (desktop && storage && desktop.previousElementSibling !== storage) storage.after(desktop);
  else if (desktop && !storage && desktop.previousElementSibling !== cloud) cloud.after(desktop);
  const last = desktop || storage || cloud;
  if (about && about.previousElementSibling !== last) last.after(about);
  if (storage && !storage.querySelector('.local-backup-actions')) {
    const save = storage.querySelector('#st-save');
    const back = storage.querySelector('#st-back');
    const row = save && save.closest('.line');
    if (row && save && back) {
      row.classList.add('local-backup-row');
      const label = row.querySelector('span');
      if (label) label.textContent = t('Local backup');
      const actions = document.createElement('div');
      actions.className = 'local-backup-actions';
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn';
      saveBtn.id = 'st-save-label';
      saveBtn.textContent = t('Save backup file');
      saveBtn.disabled = save.disabled;
      saveBtn.addEventListener('click', () => save.click());
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'btn';
      backBtn.id = 'st-back-label';
      backBtn.textContent = t('Restore backup file');
      backBtn.addEventListener('click', () => back.click());
      actions.append(saveBtn, backBtn);
      save.hidden = true;
      back.hidden = true;
      const wrap = save.parentElement;
      if (wrap) wrap.hidden = true;
      row.append(actions);
    }
  }
}

function inject() {
  const pane = document.querySelector('#panel-body [data-pane="app"]');
  if (!pane) return;
  if (document.getElementById('cloud-sync')) {
    polishLowerSettings(pane);
    return;
  }
  const box = document.createElement('section');
  box.id = 'cloud-sync';
  const conf = davConf();
  box.innerHTML = `<h3>${t('Cloud backup')}</h3>
    <p class="quiet">${t('Each upload keeps a dated snapshot as well as the latest ZIP. Credentials are excluded. WebDAV may be blocked by browser CORS rules.')}</p>`;
  const tabs = document.createElement('div');
  tabs.className = 'seg cloud-providers';
  tabs.id = 'cloud-provider';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', t('Cloud backup'));
  tabs.innerHTML = `<button type="button" role="tab" data-cloud="drive">Google Drive</button><button type="button" role="tab" data-cloud="webdav">WebDAV</button>`;
  box.append(tabs);

  const dav = document.createElement('div');
  dav.className = 'cloud-block cloud-card';
  dav.dataset.cloudPane = 'webdav';
  dav.append(cloudHead('WebDAV', 'dav-badge'));
  dav.append(
    field('dav-url', t('Server address'), 'url', conf.url, 'https://dav.jianguoyun.com/dav/'),
    field('dav-user', t('User name'), 'text', conf.user),
    field('dav-pass', t('App password'), 'password', conf.pass),
    field('dav-path', t('Remote path'), 'text', conf.path, 'Folio/folio-backup.zip'),
  );
  const remember = document.createElement('label');
  remember.className = 'line';
  remember.innerHTML = `<span>${t('Remember password on this device')}</span>`;
  const sw = document.createElement('button');
  sw.type = 'button';
  sw.className = 'switch';
  sw.id = 'dav-remember';
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-checked', String(conf.remember));
  remember.append(sw);
  dav.append(remember);
  const davBtns = document.createElement('div');
  davBtns.className = 'cloud-btns cloud-actions';
  const davUp = btn('dav-up', t('Upload backup to the cloud'), 'main');
  const davHistory = btn('dav-history', t('Backup history'));
  davHistory.classList.add('cloud-span');
  davBtns.append(davUp, btn('dav-test', t('Test connection')), btn('dav-down', t('Restore from the cloud')), davHistory);
  const davStatus = document.createElement('p');
  davStatus.className = 'quiet cloud-status';
  davStatus.id = 'dav-status';
  dav.append(davBtns, davStatus);

  const gd = document.createElement('div');
  gd.className = 'cloud-block cloud-card';
  gd.dataset.cloudPane = 'drive';
  const native = desktopGoogle();
  if (native) {
    gd.append(cloudHead('Google Drive', 'gd-badge'));
    gd.insertAdjacentHTML('beforeend', `<p class="quiet" id="gd-desk-lead">${t('Connect Google Drive in your system browser. Folio only asks for drive.file.')}</p>`);
    const gdBtns = document.createElement('div');
    gdBtns.className = 'cloud-btns cloud-actions';
    const connect = btn('gd-connect', t('Connect Google account'), 'main');
    connect.classList.add('cloud-span');
    const disconnect = btn('gd-disconnect', t('Disconnect Google account'));
    disconnect.classList.add('cloud-span');
    const upload = btn('gd-up', t('Upload backup to Google Drive'), 'main');
    const restore = btn('gd-down', t('Restore from Google Drive'));
    restore.classList.add('cloud-span');
    const history = btn('gd-history', t('Backup history'));
    history.classList.add('cloud-span');
    gdBtns.append(connect, disconnect, upload, restore, history);
    const advanced = document.createElement('details');
    advanced.id = 'gd-advanced';
    advanced.className = 'gd-advanced';
    const summary = document.createElement('summary');
    summary.textContent = t('Advanced settings (custom OAuth credentials)');
    advanced.append(summary);
    const hint = document.createElement('p');
    hint.className = 'quiet';
    hint.id = 'gd-desk-hint';
    hint.textContent = t('If this build has no bundled Desktop OAuth client, paste a Desktop Client ID here. Add FOLIO_GOOGLE_CLIENT_ID and FOLIO_GOOGLE_CLIENT_SECRET as GitHub Actions secrets for one-click sign-in.');
    advanced.append(
      hint,
      field('gd-desk-client', t('Desktop OAuth Client ID'), 'text', '', 'xxxxx.apps.googleusercontent.com'),
      field('gd-desk-secret', t('Desktop OAuth Client Secret (optional)'), 'password', '', ''),
    );
    const gdStatus = document.createElement('p');
    gdStatus.className = 'quiet cloud-status';
    gdStatus.id = 'gd-status';
    gd.append(gdBtns, advanced, gdStatus);
    native.status().then((st) => {
      advanced.open = !(st && st.bundled);
      const disc = document.getElementById('gd-disconnect');
      if (disc) disc.hidden = !(st && st.signedIn);
      const conn = document.getElementById('gd-connect');
      if (conn) conn.hidden = !!(st && st.signedIn);
    }).catch(() => {});
    native.customCredentials().then((c) => {
      const id = document.getElementById('gd-desk-client');
      if (id && c && c.clientId) id.value = c.clientId;
    }).catch(() => {});
  } else {
    const bundled = bundledWebClient();
    gd.append(cloudHead('Google Drive', 'gd-badge'));
    gd.insertAdjacentHTML(
      'beforeend',
      `<p class="quiet">${bundled ? t('Connect Google Drive to keep the same Folio/folio-backup.zip on the website and the desktop app.') : t('Connect Google Drive to keep one Folio backup in the cloud. Custom OAuth credentials stay in Advanced settings.')}</p>`,
    );
    const gdBtns = document.createElement('div');
    gdBtns.className = 'cloud-btns cloud-actions';
    const connect = btn('gd-connect', t('Connect Google account'), 'main');
    connect.classList.add('cloud-span');
    const upload = btn('gd-up', t('Upload backup to Google Drive'), 'main');
    const restore = btn('gd-down', t('Restore from Google Drive'));
    restore.classList.add('cloud-span');
    const history = btn('gd-history', t('Backup history'));
    history.classList.add('cloud-span');
    gdBtns.append(connect, upload, restore, history);
    const advanced = document.createElement('details');
    advanced.id = 'gd-advanced';
    advanced.className = 'gd-advanced';
    advanced.open = false;
    const summary = document.createElement('summary');
    summary.textContent = t('Advanced settings (custom OAuth credentials)');
    advanced.append(summary);
    const hint = document.createElement('p');
    hint.className = 'quiet';
    hint.textContent = bundled
      ? t('Optional override. For website and desktop to share Drive backups, create the Web and Desktop OAuth clients in the same Google Cloud project.')
      : t('Create an OAuth client (Web) in Google Cloud, add this site as an authorised JavaScript origin, and paste the Client ID. Folio only asks for drive.file.');
    advanced.append(hint);
    if (!bundled) advanced.insertAdjacentHTML('beforeend', `<p class="quiet">${t('Authorised origin example')}: https://pickman-model.github.io</p>`);
    advanced.append(field('gd-client', t('Google OAuth Client ID'), 'text', pref(GD.client, ''), bundled || 'xxxxx.apps.googleusercontent.com'));
    const gdStatus = document.createElement('p');
    gdStatus.className = 'quiet cloud-status';
    gdStatus.id = 'gd-status';
    gd.append(gdBtns, advanced, gdStatus);
  }
  box.append(dav, gd);
  pane.append(box);
  tabs.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-cloud]');
    if (!tab) return;
    setPref('folio.cloud.provider', tab.dataset.cloud);
    showProvider(tab.dataset.cloud);
    if (tab.dataset.cloud === 'webdav') refreshDavStatus();
    else refreshDriveStatus();
  });
  showProvider(chosenProvider());
  polishLowerSettings(pane);

  const saveDav = () => {
    setPref(DAV.url, document.getElementById('dav-url').value.trim());
    setPref(DAV.user, document.getElementById('dav-user').value.trim());
    setPref(DAV.path, document.getElementById('dav-path').value.trim() || 'Folio/folio-backup.zip');
    const rememberOn = document.getElementById('dav-remember').getAttribute('aria-checked') === 'true';
    setPref(DAV.remember, rememberOn ? '1' : '0');
    const pass = document.getElementById('dav-pass').value;
    sessionPass.value = pass;
    if (rememberOn) setPref(DAV.pass, pass);
    else setPref(DAV.pass, null);
  };
  dav.addEventListener('change', saveDav);
  sw.addEventListener('click', () => {
    sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true'));
    saveDav();
  });
  document.getElementById('dav-test').addEventListener('click', () => {
    saveDav();
    testDav();
  });
  document.getElementById('dav-up').addEventListener('click', () => {
    saveDav();
    uploadDav();
  });
  document.getElementById('dav-down').addEventListener('click', () => {
    saveDav();
    downloadDav();
  });
  document.getElementById('dav-history').addEventListener('click',()=>{saveDav();davHistory()});
  document.getElementById('gd-history').addEventListener('click',driveHistory);
  const webClient = document.getElementById('gd-client');
  if (webClient) webClient.addEventListener('change', () => setPref(GD.client, webClient.value.trim()));
  const deskClient = document.getElementById('gd-desk-client');
  const deskSecret = document.getElementById('gd-desk-secret');
  const saveDesk = () => {
    const nativeApi = desktopGoogle();
    if (nativeApi && deskClient) nativeApi.setCustomCredentials({ clientId: deskClient.value.trim(), clientSecret: deskSecret ? deskSecret.value.trim() : '' });
  };
  if (deskClient) deskClient.addEventListener('change', saveDesk);
  if (deskSecret) deskSecret.addEventListener('change', saveDesk);
  document.getElementById('gd-connect').addEventListener('click', connectDrive);
  const disc = document.getElementById('gd-disconnect');
  if (disc) disc.addEventListener('click', disconnectDrive);
  document.getElementById('gd-up').addEventListener('click', uploadDrive);
  document.getElementById('gd-down').addEventListener('click', downloadDrive);
  refreshDavStatus();
  refreshDriveStatus();
}

export function bootCloudSync() {
  whenApp(() => watchDom(inject));
}
