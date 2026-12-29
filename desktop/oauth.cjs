// Google Drive sign-in for the desktop app: a loopback OAuth 2.0 flow in the system browser.
// Tokens stay in the main process. Nothing here is a real client secret; those come from the build or the user.
'use strict';
const http = require('node:http');
const { createHash, randomBytes } = require('node:crypto');
const { readFileSync, writeFileSync, mkdirSync, unlinkSync } = require('node:fs');
const path = require('node:path');

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = 'https://oauth2.googleapis.com/token';
const TIMEOUT_MS = 5 * 60 * 1000;

function base64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pkce() {
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash('sha256').update(verifier).digest());
  return { verifier, challenge, method: 'S256' };
}

function randomState() {
  return base64url(randomBytes(24));
}

function htmlPage(title, body) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>
  html,body{margin:0;height:100%;background:#e6e3db;color:#1a1917;font:16px/1.45 system-ui,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
  main{min-height:100%;display:grid;place-items:center;padding:24px}
  section{background:#f7f4ee;border-radius:18px;padding:28px 32px;max-width:28rem;box-shadow:0 12px 36px rgba(0,0,0,.12)}
  h1{font-size:20px;margin:0 0 8px}p{margin:0;opacity:.82}
</style></head><body><main><section><h1>${title}</h1><p>${body}</p></section></main></body></html>`;
}

const PAGE_OK = htmlPage('授权成功', '授权成功，可以关闭此标签页并返回 Folio。');
const PAGE_FAIL = htmlPage('授权未完成', '可以关闭此标签页并返回 Folio 重试。');

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function bundledCredentials(roots) {
  for (const root of roots) {
    if (!root) continue;
    const data = readJson(path.join(root, 'google-oauth.json'));
    if (data && (data.clientId || data.client_id)) {
      return {
        clientId: String(data.clientId || data.client_id || '').trim(),
        clientSecret: String(data.clientSecret || data.client_secret || '').trim(),
      };
    }
  }
  const clientId = String(process.env.FOLIO_GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.FOLIO_GOOGLE_CLIENT_SECRET || '').trim();
  return { clientId, clientSecret };
}

function encodeStore(payload, safeStorage) {
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  if (safeStorage && safeStorage.isEncryptionAvailable && safeStorage.isEncryptionAvailable()) {
    return Buffer.concat([Buffer.from('v1:'), safeStorage.encryptString(raw.toString('utf8'))]);
  }
  return Buffer.concat([Buffer.from('v0:'), raw]);
}

function decodeStore(buf, safeStorage) {
  if (!buf || !buf.length) return null;
  const tag = buf.subarray(0, 3).toString('utf8');
  const body = buf.subarray(3);
  try {
    if (tag === 'v1:' && safeStorage && safeStorage.decryptString) {
      return JSON.parse(safeStorage.decryptString(body));
    }
    if (tag === 'v0:') return JSON.parse(body.toString('utf8'));
  } catch {
    return null;
  }
  return null;
}

function createTokenStore({ file, safeStorage }) {
  const load = () => {
    try {
      return decodeStore(readFileSync(file), safeStorage);
    } catch {
      return null;
    }
  };
  const save = (payload) => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, encodeStore(payload, safeStorage), { mode: 0o600 });
  };
  const clear = () => {
    try {
      unlinkSync(file);
    } catch {
      /* already gone */
    }
  };
  return { load, save, clear };
}

function listenLoopback() {
  return new Promise((resolve, reject) => {
    const server = http.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, redirectUri: `http://127.0.0.1:${addr.port}/oauth/google/callback` });
    });
  });
}

function waitForCallback(server, expectedState, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Google sign-in timed out'));
    }, timeoutMs);
    const onReq = (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname !== '/oauth/google/callback') {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const err = url.searchParams.get('error');
      const state = url.searchParams.get('state') || '';
      const code = url.searchParams.get('code') || '';
      const ok = !err && code && state === expectedState;
      res.writeHead(ok ? 200 : 400, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(ok ? PAGE_OK : PAGE_FAIL);
      cleanup();
      if (err) reject(new Error(err === 'access_denied' ? 'Google sign-in was cancelled' : err));
      else if (state !== expectedState) reject(new Error('Google sign-in state mismatch'));
      else if (!code) reject(new Error('Google sign-in returned no code'));
      else resolve({ code });
    };
    const cleanup = () => {
      clearTimeout(timer);
      server.off('request', onReq);
    };
    server.on('request', onReq);
  });
}

async function postForm(url, fields, fetchImpl = fetch) {
  const body = new URLSearchParams(fields);
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error_description || data.error || `Google token error ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

function expiryOf(data, now = Date.now()) {
  const sec = Number(data.expires_in);
  return now + (Number.isFinite(sec) ? Math.max(30, sec - 60) : 3300) * 1000;
}

function createGoogleAuth(opts) {
  const {
    userData,
    safeStorage,
    openExternal,
    focusWindow,
    credentialRoots = [],
    fetchImpl = fetch,
  } = opts;
  const tokens = createTokenStore({ file: path.join(userData, 'google-drive-tokens'), safeStorage });
  const customFile = path.join(userData, 'google-oauth-custom.json');
  let pending = null;

  const custom = () => readJson(customFile) || {};
  const bundled = () => bundledCredentials(credentialRoots);
  const credentials = () => {
    const extra = custom();
    const built = bundled();
    const clientId = String(extra.clientId || built.clientId || '').trim();
    const clientSecret = String(extra.clientSecret || built.clientSecret || '').trim();
    return { clientId, clientSecret, bundled: !!(built.clientId), custom: !!(extra.clientId) };
  };

  const persist = (data, prev = {}) => {
    const next = {
      access_token: data.access_token || prev.access_token || '',
      refresh_token: data.refresh_token || prev.refresh_token || '',
      expiry: expiryOf(data),
      token_type: data.token_type || 'Bearer',
      scope: data.scope || prev.scope || SCOPE,
    };
    tokens.save(next);
    return next;
  };

  async function refresh(force = false) {
    const cur = tokens.load();
    if (!cur || !cur.refresh_token) {
      if (cur && cur.access_token && !force && cur.expiry > Date.now()) return cur;
      return null;
    }
    if (!force && cur.access_token && cur.expiry > Date.now()) return cur;
    const { clientId, clientSecret } = credentials();
    if (!clientId) throw new Error('Google OAuth is not configured');
    const fields = {
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: cur.refresh_token,
    };
    if (clientSecret) fields.client_secret = clientSecret;
    const data = await postForm(TOKEN, fields, fetchImpl);
    return persist(data, cur);
  }

  async function accessToken({ refresh: force } = {}) {
    const cur = await refresh(!!force);
    return cur && cur.access_token ? cur.access_token : '';
  }

  async function status() {
    const creds = credentials();
    let signedIn = false;
    let account = '';
    try {
      const token = await accessToken();
      signedIn = !!token;
      if (token) {
        const res = await fetchImpl('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)', {
          headers: { Authorization: 'Bearer ' + token },
        });
        if (res.ok) {
          const about = await res.json();
          account = (about.user && (about.user.emailAddress || about.user.displayName)) || '';
        }
      }
    } catch {
      signedIn = false;
    }
    return {
      configured: !!creds.clientId,
      bundled: creds.bundled,
      custom: creds.custom,
      signedIn,
      account,
    };
  }

  async function connect() {
    if (pending) return pending;
    pending = (async () => {
      const { clientId, clientSecret } = credentials();
      if (!clientId) throw new Error('Google OAuth is not configured');
      const { verifier, challenge } = pkce();
      const state = randomState();
      const loop = await listenLoopback();
      const wait = waitForCallback(loop.server, state);
      const auth = new URL(AUTH);
      auth.searchParams.set('client_id', clientId);
      auth.searchParams.set('redirect_uri', loop.redirectUri);
      auth.searchParams.set('response_type', 'code');
      auth.searchParams.set('scope', SCOPE);
      auth.searchParams.set('access_type', 'offline');
      auth.searchParams.set('prompt', 'select_account consent');
      auth.searchParams.set('state', state);
      auth.searchParams.set('code_challenge', challenge);
      auth.searchParams.set('code_challenge_method', 'S256');
      try {
        await openExternal(auth.toString());
        const { code } = await wait;
        const fields = {
          client_id: clientId,
          code,
          code_verifier: verifier,
          grant_type: 'authorization_code',
          redirect_uri: loop.redirectUri,
        };
        if (clientSecret) fields.client_secret = clientSecret;
        const data = await postForm(TOKEN, fields, fetchImpl);
        persist(data, tokens.load() || {});
        if (focusWindow) focusWindow();
        return status();
      } finally {
        loop.server.close();
      }
    })().finally(() => {
      pending = null;
    });
    return pending;
  }

  function disconnect() {
    tokens.clear();
    return status();
  }

  function setCustomCredentials({ clientId = '', clientSecret = '' } = {}) {
    const id = String(clientId || '').trim();
    const secret = String(clientSecret || '').trim();
    if (!id) {
      try {
        unlinkSync(customFile);
      } catch {
        /* none */
      }
    } else {
      mkdirSync(path.dirname(customFile), { recursive: true });
      writeFileSync(customFile, JSON.stringify({ clientId: id, clientSecret: secret }), { mode: 0o600 });
    }
    return status();
  }

  function customCredentials() {
    const extra = custom();
    return { clientId: extra.clientId || '', hasSecret: !!extra.clientSecret };
  }

  return { status, connect, disconnect, accessToken, setCustomCredentials, customCredentials, credentials };
}

module.exports = {
  SCOPE,
  pkce,
  randomState,
  listenLoopback,
  waitForCallback,
  bundledCredentials,
  createTokenStore,
  createGoogleAuth,
  htmlPage,
  PAGE_OK,
};
