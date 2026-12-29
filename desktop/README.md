# Folio for the desktop

An [Electron](https://www.electronjs.org) window round the files the website serves. The app itself lives in the folders
above; nothing there is changed for the desktop.

| File | What it does |
| --- | --- |
| `main.cjs` | Serves the app under `app://folio`, opens files from the file manager, saves before closing, menus, hidden title bar |
| `preload.cjs` | The isolated `folioDesktop` bridge the page uses for Google Drive and the title bar |
| `oauth.cjs` | System-browser Google OAuth (loopback + PKCE) and token storage |
| `inject-oauth.cjs` | Writes `google-oauth.json` from `FOLIO_GOOGLE_CLIENT_ID` / `FOLIO_GOOGLE_CLIENT_SECRET` at build time |
| `updates.cjs` | Looks for new versions among the releases on GitHub |
| `electron-builder.yml` | What goes into the installers |
| `build/installer.nsh` | "Open with" on Windows, without becoming the default for PDFs |
| `test/app.test.cjs` | Starts the real app and goes through all that |
| `test/start.test.cjs` | Only that the packaged app starts, stores a book, and closes |
| `test/update.test.cjs` | Builds two versions and lets the first update itself to the second |

## Working on it

Needs Node 22.12 or later.

```bash
npm ci
npm start        # the app, straight from the folders above
npm test
npm run test:oauth
npm run test:update
npm run dist     # installers for this system, in dist/
```

## Google Drive on the desktop

The website still uses a Web OAuth Client ID and Google Identity Services. The desktop app opens the **system browser**,
listens on `http://127.0.0.1:<port>/oauth/google/callback`, and stores tokens with Electron `safeStorage` when it is available.

Create the **Desktop** OAuth client in the **same Google Cloud project** as the website’s **Web** client. `drive.file`
only shares files across OAuth clients that belong to one project, so a mismatched project cannot see
`Folio/folio-backup.zip` uploaded from the other app. Both apps use that same folder, latest ZIP, and `folio-backup-*`
history names.

Add these once under **Settings ▸ Secrets and variables ▸ Actions**:

- `FOLIO_GOOGLE_CLIENT_ID` (secret)
- `FOLIO_GOOGLE_CLIENT_SECRET` (secret; Google Desktop clients issue a secret; PKCE is still used)
- `FOLIO_GOOGLE_WEB_CLIENT_ID` (secret or variable; used by the Pages workflow for the website)

The Desktop workflow writes the desktop credentials into the installer at build time. They are never committed. A local
`npm start` without those variables still runs: Settings ▸ Google Drive ▸ **高级设置（自定义 OAuth 凭据）** accepts a
Desktop Client ID.

## Making a release

Add the version's notes, `releases/1.2.0.md`, in a pull request. **Merging it releases that version:** GitHub builds and tries
the Windows app and, if all is well, publishes it with these notes and sets the tag. Nothing else holds
a version number. The downloads are written in where the notes say `<!-- download -->`, else at the end. A version like
`1.2.0-beta.1` becomes a pre-release. macOS builds are off for now; `electron-builder.yml` still has the Mac and dmg settings.

If a test fails, nothing is published: once the repair is merged, it is tried again.

To try the installers before anyone sees them: **Actions ▸ Desktop ▸ Run workflow** with a version makes a draft.

## Good to know

- **Not signed yet.** Windows shows a SmartScreen warning ("More info" ▸ "Run anyway"). macOS blocks the first start; it is
  allowed under System Settings ▸ Privacy & Security ▸ "Open Anyway".
- **Updates.** Folio looks among the published releases soon after it starts and once a day. The Windows app
  fetches a new version by itself and puts it in place when Folio is closed. On macOS (until the app is signed),
  Folio says that there is one and opens the download. It can be switched off in the Help menu (Alt shows the menu on
  Windows). A release needs its `latest*.yml` files: the apps read them.
- **The library is the app's own**, apart from the website's. Books are moved with a backup from the one restored in the other.
- **Never change** the `app://folio` address (`main.cjs`), the `appId` or `productName`: libraries are found by them.
