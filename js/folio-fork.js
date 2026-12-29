// Fork bootstrap: language, reading extras, then the original app (js/main.js) starts on its own.
// Loaded before main.js so prototype wraps and UI labels are ready when the first modules evaluate.

import { applyPitchFromPref } from './flat-view.js';
import { bootI18n } from './i18n-zh.js';
import { bootZhReading } from './zh-reading.js';
import { bootPageLayout } from './page-layout.js';
import { bootPdfEnhance } from './pdf-enhance.js';
import { bootForkKeys } from './fork-keys.js';
import { bootStickyNotes } from './sticky-notes.js';
import { bootMdExport } from './md-export.js';
import { bootCloudSync } from './cloud-sync.js';
import { bootForkFonts } from './fork-fonts.js';
import { bootForkPapers } from './fork-papers.js';
import { bootForkShelves } from './fork-shelves.js';
import { bootV4Library } from './v4-library.js';
import { bootV4Reader } from './v4-reader.js';
import { bootForkChrome } from './fork-chrome.js';

applyPitchFromPref();
bootI18n();
bootForkPapers();
bootForkFonts();
bootZhReading();
bootPageLayout();
bootPdfEnhance();
bootForkKeys();
bootStickyNotes();
bootMdExport();
bootCloudSync();
bootForkShelves();

bootV4Library();
bootV4Reader();
bootForkChrome();
