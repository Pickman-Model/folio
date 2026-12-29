// Writes js/google-web-oauth.js from FOLIO_GOOGLE_WEB_CLIENT_ID. Empty is fine: the UI then asks under Advanced.
import { writeFileSync } from 'node:fs';

const id = String(process.env.FOLIO_GOOGLE_WEB_CLIENT_ID || '').trim();
const src = `// Build-time Web OAuth Client ID for GitHub Pages. Empty until tools/inject-web-oauth.mjs fills it.
// The Client ID is public; never put a client secret here.
export const FOLIO_GOOGLE_WEB_CLIENT_ID = ${JSON.stringify(id)};
`;
writeFileSync('js/google-web-oauth.js', src);
console.log(id ? 'google-web-oauth.js: web client id present' : 'google-web-oauth.js: no web client id (manual Client ID only)');
