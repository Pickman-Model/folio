// Loopback Google OAuth helpers: PKCE, state, and the local callback. No real Google account.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pkce, randomState, listenLoopback, waitForCallback, PAGE_OK } = require('../oauth.cjs');

test('PKCE challenge is S256 of the verifier', () => {
  const { createHash } = require('node:crypto');
  const a = pkce();
  const b = pkce();
  assert.equal(a.method, 'S256');
  assert.notEqual(a.verifier, b.verifier);
  const expect = createHash('sha256').update(a.verifier).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  assert.equal(a.challenge, expect);
  assert.match(randomState(), /^[A-Za-z0-9_-]+$/);
});

test('loopback callback accepts a matching state and rejects a mismatch', async () => {
  const loop = await listenLoopback();
  try {
    assert.match(loop.redirectUri, /^http:\/\/127\.0\.0\.1:\d+\/oauth\/google\/callback$/);
    const state = randomState();
    const wait = waitForCallback(loop.server, state, 4000);
    const rejected = assert.rejects(wait, /state mismatch/);
    const bad = await fetch(`${loop.redirectUri}?code=abc&state=nope`);
    assert.equal(bad.status, 400);
    await rejected;
  } finally {
    loop.server.close();
  }

  const loop2 = await listenLoopback();
  try {
    const state = randomState();
    const wait = waitForCallback(loop2.server, state, 4000);
    const ok = await fetch(`${loop2.redirectUri}?code=abc&state=${encodeURIComponent(state)}`);
    assert.equal(ok.status, 200);
    const html = await ok.text();
    assert.match(html, /授权成功/);
    assert.match(html, /可以关闭此标签页并返回 Folio/);
    assert.deepEqual(await wait, { code: 'abc' });
    assert.match(PAGE_OK, /授权成功/);
  } finally {
    loop2.server.close();
  }
});
