// Cloud backup: WebDAV and Google Drive. Reuses Folio's ZIP backup; no secrets live in the repo.

import { makeBackup, openBackup } from './backup.js';
import { bytesLabel, pref, setPref, t, timeLabel, toast, whenApp, watchDom } from './fork-kit.js';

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
  const opened = await openBackup(file);
  if (!opened) throw new Error(t('That is not a Folio backup'));
  await window.folio.bringBack(file);
}

function setStatus(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

async function refreshDavStatus() {
  const conf = davConf();
  if (!conf.url || !conf.user || !conf.pass) {
    setStatus('dav-status', t('Fill in the WebDAV server, user name and password.'));
    return;
  }
  try {
    const st = await davStat(conf);
    setStatus('dav-status', st ? `${t('Cloud backup')}: ${timeLabel(st.time)} · ${bytesLabel(st.size)}` : t('No cloud backup yet'));
  } catch (err) {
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
    const res = await davFetch(conf, davHref(conf, conf.path), { method: 'PUT', headers: { 'Content-Type': 'application/zip' }, body: file });
    if (!res.ok) throw new Error(`${t('WebDAV error')} ${res.status}`);
    toast('Backup uploaded', 2200);
    refreshDavStatus();
  } catch (err) {
    toast(corsHint(err), 7000);
  }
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
  const client = pref(GD.client, '').trim();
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
    await driveAuth();
    headers.set('Authorization', 'Bearer ' + driveToken);
    return fetch('https://www.googleapis.com' + path, { ...opt, headers });
  }
  return res;
}

async function driveFolder() {
  const q = encodeURIComponent("mimeType='application/vnd.google-apps.folder' and name='Folio' and trashed=false");
  const res = await driveApi(`/drive/v3/files?q=${q}&fields=files(id,name)`);
  const data = await res.json();
  if (data.files && data.files[0]) return data.files[0].id;
  const made = await driveApi('/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Folio', mimeType: 'application/vnd.google-apps.folder' }),
  });
  const folder = await made.json();
  if (!folder.id) throw new Error(t('Could not create the Folio folder in Google Drive'));
  return folder.id;
}

async function driveFile() {
  const folder = await driveFolder();
  const q = encodeURIComponent(`name='folio-backup.zip' and '${folder}' in parents and trashed=false`);
  const res = await driveApi(`/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,size)`);
  const data = await res.json();
  return { folder, file: data.files && data.files[0] };
}

async function refreshDriveStatus() {
  if (!pref(GD.client, '').trim()) {
    setStatus('gd-status', t('Enter a Google OAuth Client ID first'));
    return;
  }
  if (!driveToken) {
    setStatus('gd-status', t('Connect Google Drive to see the latest backup.'));
    return;
  }
  try {
    const { file } = await driveFile();
    setStatus('gd-status', file ? `${t('Cloud backup')}: ${timeLabel(file.modifiedTime)} · ${bytesLabel(Number(file.size || 0))}` : t('No cloud backup yet'));
  } catch (err) {
    setStatus('gd-status', String(err.message || err));
  }
}

async function connectDrive() {
  try {
    await driveAuth();
    toast('Google Drive connected', 2000);
    refreshDriveStatus();
  } catch (err) {
    toast(String(err.message || err), 5000);
  }
}

async function uploadDrive() {
  try {
    toast('Uploading backup…', 60000, 0.1);
    const file = await makeLocalBackup();
    const { folder, file: existing } = await driveFile();
    let id = existing && existing.id;
    if (!id) {
      const made = await driveApi('/drive/v3/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'folio-backup.zip', parents: [folder] }),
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

function btn(id, label) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.id = id;
  b.textContent = label;
  return b;
}

function inject() {
  const pane = document.querySelector('#panel-body [data-pane="app"]');
  if (!pane || document.getElementById('cloud-sync')) return;
  const box = document.createElement('section');
  box.id = 'cloud-sync';
  const conf = davConf();
  box.innerHTML = `<h3>${t('Cloud backup')}</h3>
    <p class="quiet">${t('WebDAV and Google Drive keep one ZIP of this library. Browser CORS rules may block some WebDAV hosts.')}</p>`;
  const dav = document.createElement('div');
  dav.className = 'cloud-block';
  dav.innerHTML = `<h4>WebDAV</h4>`;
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
  davBtns.className = 'cloud-btns';
  davBtns.append(btn('dav-test', t('Test connection')), btn('dav-up', t('Upload backup to the cloud')), btn('dav-down', t('Restore from the cloud')));
  const davStatus = document.createElement('p');
  davStatus.className = 'quiet';
  davStatus.id = 'dav-status';
  dav.append(davBtns, davStatus);

  const gd = document.createElement('div');
  gd.className = 'cloud-block';
  gd.innerHTML = `<h4>Google Drive</h4>
    <p class="quiet">${t('Create an OAuth client (Web) in Google Cloud, add this site as an authorised JavaScript origin, and paste the Client ID. Folio only asks for drive.file.')}</p>
    <p class="quiet">${t('Authorised origin example')}: https://pickman-model.github.io</p>`;
  gd.append(field('gd-client', t('Google OAuth Client ID'), 'text', pref(GD.client, ''), 'xxxxx.apps.googleusercontent.com'));
  const gdBtns = document.createElement('div');
  gdBtns.className = 'cloud-btns';
  gdBtns.append(btn('gd-connect', t('Connect Google account')), btn('gd-up', t('Upload backup to Google Drive')), btn('gd-down', t('Restore from Google Drive')));
  const gdStatus = document.createElement('p');
  gdStatus.className = 'quiet';
  gdStatus.id = 'gd-status';
  gd.append(gdBtns, gdStatus);
  box.append(dav, gd);
  pane.append(box);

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
  document.getElementById('gd-client').addEventListener('change', () => setPref(GD.client, document.getElementById('gd-client').value.trim()));
  document.getElementById('gd-connect').addEventListener('click', connectDrive);
  document.getElementById('gd-up').addEventListener('click', uploadDrive);
  document.getElementById('gd-down').addEventListener('click', downloadDrive);
  refreshDavStatus();
  refreshDriveStatus();
}

export function bootCloudSync() {
  whenApp(() => watchDom(inject));
}
