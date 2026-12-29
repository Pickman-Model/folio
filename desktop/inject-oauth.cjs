// Writes desktop/google-oauth.json from the environment. Empty values are fine: the UI then asks for custom credentials.
'use strict';
const { writeFileSync } = require('node:fs');
const path = require('node:path');

const clientId = String(process.env.FOLIO_GOOGLE_CLIENT_ID || '').trim();
const clientSecret = String(process.env.FOLIO_GOOGLE_CLIENT_SECRET || '').trim();
const file = path.join(__dirname, 'google-oauth.json');
writeFileSync(file, JSON.stringify({ clientId, clientSecret }, null, 2) + '\n');
console.log(clientId ? 'google-oauth.json: client id present' : 'google-oauth.json: no client id (custom credentials only)');
